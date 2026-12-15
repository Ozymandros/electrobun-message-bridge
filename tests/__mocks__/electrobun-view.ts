/**
 * Vitest mock for `electrobun/view`.
 */

import { vi } from 'vitest';

export type RPCClient = {
  request: Record<string, (params: unknown, opts?: { maxRequestTime?: number }) => Promise<unknown>>;
  send: Record<string, (params: unknown) => void>;
  addMessageListener?: (channel: string, cb: (params: unknown) => void) => () => void;
  _handlers?: {
    requests: Record<string, (params: unknown) => unknown | Promise<unknown>>;
    messages: Record<string, (params: unknown) => void>;
  };
};

const messageListeners = new Map<string, Set<(params: unknown) => void>>();

export function resetElectrobunViewMocks(): void {
  messageListeners.clear();
}

export class Electroview {
  constructor(_options?: { rpc?: RPCClient }) {}

  static defineRPC(options: {
    maxRequestTime?: number;
    handlers: {
      requests: Record<string, (params: unknown) => unknown | Promise<unknown>>;
      messages: Record<string, (params: unknown) => void>;
    };
  }): RPCClient {
    const requestHandlers = options.handlers.requests ?? {};
    const messageHandlers = options.handlers.messages ?? {};

    for (const [key, handler] of Object.entries(messageHandlers)) {
      if (!messageListeners.has(key)) messageListeners.set(key, new Set());
      messageListeners.get(key)!.add(handler);
    }

    const request = Object.fromEntries(
      Object.keys(requestHandlers).map((key) => [
        key,
        vi.fn((params: unknown) => Promise.resolve(requestHandlers[key]!(params))),
      ]),
    );

    const send = Object.fromEntries(
      Object.keys(messageHandlers).map((key) => [
        key,
        vi.fn((params: unknown) => {
          for (const listener of messageListeners.get(key) ?? []) {
            listener(params);
          }
        }),
      ]),
    );

    return {
      request,
      send,
      addMessageListener: (channel: string, cb: (params: unknown) => void) => {
        if (!messageListeners.has(channel)) messageListeners.set(channel, new Set());
        messageListeners.get(channel)!.add(cb);
        return () => messageListeners.get(channel)?.delete(cb);
      },
      _handlers: { requests: requestHandlers, messages: messageHandlers },
    };
  }
}

export type RPCSchema<
  T extends {
    requests: Record<string, { params: unknown; response: unknown }>;
    messages: Record<string, unknown>;
  },
> = T;
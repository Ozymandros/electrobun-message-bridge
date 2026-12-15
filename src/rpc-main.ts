/**
 * @module rpc-main
 *
 * Bun main-process RPC helpers for @ozymandros/electrobun-message-bridge.
 */

import { BrowserView } from 'electrobun/main';
import type { RPCClient } from 'electrobun/view';

export type MainRPCOptions = {
  maxRequestTime?: number;
  handlers: {
    requests: Record<string, (params: unknown) => unknown | Promise<unknown>>;
    messages: Record<string, (params: unknown) => void>;
  };
};

/**
 * Defines typed RPC on the Bun main process (renderer → main requests/messages).
 *
 * Thin wrapper around `BrowserView.defineRPC` with a stable library entry point.
 */
export function defineMainRPC<TSchema>(options: MainRPCOptions): RPCClient {
  const rpc = BrowserView.defineRPC<TSchema>({
    ...(options.maxRequestTime !== undefined ? { maxRequestTime: options.maxRequestTime } : {}),
    handlers: options.handlers,
  });
  return rpc;
}

export type { RPCClient as MainRPCClient };
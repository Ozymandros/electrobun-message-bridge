/**
 * @module view
 *
 * Webview-side RPC helpers for @ozymandros/electrobun-message-bridge.
 */

import { Electroview } from 'electrobun/view';
import type { RPCClient } from 'electrobun/view';

export type ViewRPCOptions = {
  maxRequestTime?: number;
  handlers: {
    requests: Record<string, (params: unknown) => unknown | Promise<unknown>>;
    messages: Record<string, (params: unknown) => void>;
  };
};

/**
 * Defines typed RPC on the webview side (main → webview requests/messages).
 */
export function defineViewRPC<TSchema>(options: ViewRPCOptions): RPCClient {
  return Electroview.defineRPC<TSchema>({
    ...(options.maxRequestTime !== undefined ? { maxRequestTime: options.maxRequestTime } : {}),
    handlers: options.handlers,
  });
}

/**
 * Creates an `Electroview` instance bound to the given RPC client.
 */
export function createElectroview(rpc: RPCClient): Electroview {
  return new Electroview({ rpc });
}

export type { RPCClient as ViewRPCClient };
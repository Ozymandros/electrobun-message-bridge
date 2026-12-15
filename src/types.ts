/**
 * @module types
 *
 * Core type definitions for @ozymandros/electrobun-message-bridge.
 */

import type { RPCSchema } from 'electrobun/view';
import type { RPCClient } from 'electrobun/view';

// ─── Primitives ───────────────────────────────────────────────────────────────

/** Any async function (building block for remote wire handlers). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AsyncFn = (...args: any[]) => Promise<any>;

/** Named map of async handler functions (remote transport / WASM bridges). */
export type ApiHandlers = Record<string, AsyncFn>;

/**
 * Shared Electrobun RPC schema shape (import in both bun and view bundles).
 *
 * @example
 * ```ts
 * export type AppRPC = AppRPCSchema<{
 *   getUser: { params: { id: string }; response: User };
 * }, {
 *   status: { online: boolean };
 * }>;
 * ```
 */
export type AppRPCSchema<
  TBunRequests extends Record<string, { params: unknown; response: unknown }>,
  TWebviewMessages extends Record<string, unknown> = Record<string, never>,
  TWebviewRequests extends Record<string, { params: unknown; response: unknown }> = Record<string, never>,
  TBunMessages extends Record<string, unknown> = Record<string, never>,
> = {
  bun: RPCSchema<{
    requests: TBunRequests;
    messages: TBunMessages;
  }>;
  webview: RPCSchema<{
    requests: TWebviewRequests;
    messages: TWebviewMessages;
  }>;
};

/** Extract bun-side request handler param/response types from a shared schema. */
export type BunRequestParams<
  T,
  K extends keyof T & string,
> = T extends AppRPCSchema<infer R, Record<string, never>, Record<string, never>, Record<string, never>>
  ? K extends keyof R
    ? R[K]['params']
    : never
  : never;

// ─── Remote API handle (transport adapters) ──────────────────────────────────

declare const RemoteApiBrand: unique symbol;

export interface RemoteApiHandle<T extends ApiHandlers> {
  readonly [RemoteApiBrand]: T;
  readonly _channels: ReadonlyArray<keyof T & string>;
  dispose(): void;
}

// ─── RPC push target ─────────────────────────────────────────────────────────

/**
 * Minimal interface for sending webview-directed RPC messages from the main process.
 */
export interface RpcMessageTarget {
  readonly rpc: RPCClient;
}

// ─── Menu Action Descriptors ──────────────────────────────────────────────────

export interface CommandActionDescriptor {
  readonly kind: 'command';
  run: () => void | Promise<void>;
}

export interface ServiceActionDescriptor {
  readonly kind: 'service';
  call: () => void | Promise<void>;
}

/**
 * Sends a typed RPC message to the webview when the menu item is activated.
 *
 * Provide a zero-arg closure that calls `rpc.send.<message>(params)`.
 */
export interface EmitActionDescriptor {
  readonly kind: 'emit';
  emit: () => void;
}

export type ActionDescriptor =
  | CommandActionDescriptor
  | ServiceActionDescriptor
  | EmitActionDescriptor;

export type ActionRegistry = Record<string, ActionDescriptor>;
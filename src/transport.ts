/**
 * @module transport
 *
 * Transport abstraction for out-of-process peers (Named Pipes, gRPC, stdio, …).
 *
 * View ↔ Bun main communication uses Electrobun typed RPC (`defineMainRPC` /
 * `defineViewRPC`), not this module.
 */

import type { BridgePayload } from './boundary.js';

export type TransportHandler = (payload: BridgePayload) => Promise<BridgePayload>;

export interface TransportAdapter {
  readonly name: string;
  handle(channel: string, handler: TransportHandler): void;
  invoke(channel: string, payload: BridgePayload): Promise<BridgePayload>;
  start?(): Promise<void>;
  dispose?(): Promise<void>;
}

/** In-process transport for WASM/local handler registration (e.g. AssemblyScript plugin). */
export class InMemoryTransport implements TransportAdapter {
  readonly name = 'memory' as const;
  private readonly handlers = new Map<string, TransportHandler>();

  handle(channel: string, handler: TransportHandler): void {
    this.handlers.set(channel, handler);
  }

  invoke(channel: string, payload: BridgePayload): Promise<BridgePayload> {
    const handler = this.handlers.get(channel);
    if (!handler) {
      return Promise.reject(new Error(`No in-memory handler for channel "${channel}"`));
    }
    return handler(payload);
  }

  async dispose(): Promise<void> {
    this.handlers.clear();
  }
}
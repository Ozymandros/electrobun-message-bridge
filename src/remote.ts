/**
 * @module remote
 *
 * Registers typed handlers on alternative transports (stdio, named pipe, gRPC, …).
 * View ↔ main traffic uses Electrobun RPC; this module is for out-of-process peers only.
 */

import { InvalidPayloadError } from './errors.js';
import type { TransportAdapter } from './transport.js';
import type { ApiHandlers, RemoteApiHandle } from './types.js';

/**
 * Registers async handlers on a `TransportAdapter` (non-webview wire protocol).
 */
export function defineRemoteApi<T extends ApiHandlers>(
  handlers: T,
  options: { transport: TransportAdapter },
): RemoteApiHandle<T> {
  const transport = options.transport;
  const channels = Object.keys(handlers) as Array<keyof T & string>;

  for (const channel of channels) {
    const handler = handlers[channel];
    if (typeof handler !== 'function') {
      throw new InvalidPayloadError(channel);
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    transport.handle(channel, (payload) => handler(payload) as Promise<any>);
  }

  Object.freeze(channels);

  const startPromise = transport.start?.() ?? Promise.resolve();

  return {
    _channels: channels,
    dispose(): void {
      void startPromise.then(() => transport.dispose?.());
    },
  } as unknown as RemoteApiHandle<T>;
}
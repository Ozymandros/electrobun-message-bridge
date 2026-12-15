import { describe, it, expect, vi } from 'vitest';
import { defineRemoteApi } from '../src/remote.js';
import type { TransportAdapter } from '../src/transport.js';

function createMockTransport(): TransportAdapter & {
  handlers: Map<string, (payload: unknown) => Promise<unknown>>;
} {
  const handlers = new Map<string, (payload: unknown) => Promise<unknown>>();
  return {
    name: 'mock',
    handlers,
    handle(channel, handler) {
      handlers.set(channel, (payload) => handler(payload as never));
    },
    invoke: vi.fn(),
    start: vi.fn(async () => undefined),
    dispose: vi.fn(async () => undefined),
  };
}

describe('defineRemoteApi', () => {
  it('registers handlers on the transport', () => {
    const transport = createMockTransport();
    defineRemoteApi({ echo: async (x: unknown) => x }, { transport });
    expect(transport.handlers.has('echo')).toBe(true);
  });

  it('dispose calls transport.dispose', async () => {
    const transport = createMockTransport();
    const api = defineRemoteApi({ ping: async () => 'pong' }, { transport });
    api.dispose();
    await new Promise((r) => setTimeout(r, 10));
    expect(transport.dispose).toHaveBeenCalled();
  });
});
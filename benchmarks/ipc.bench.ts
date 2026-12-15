/**
 * RPC handler registration and dispatch benchmarks.
 *
 * Measures in-process overhead for {@link defineRemoteApi} with a mock
 * {@link TransportAdapter} — not a full Electrobun webview round-trip.
 *
 * Run with: vitest bench
 */

import { bench, describe, vi } from 'vitest';
import { defineRemoteApi } from '../src/remote.js';
import type { TransportAdapter } from '../src/transport.js';

function createBenchTransport(): TransportAdapter & {
  handlers: Map<string, (payload: unknown) => Promise<unknown>>;
} {
  const handlers = new Map<string, (payload: unknown) => Promise<unknown>>();
  return {
    name: 'bench',
    handlers,
    handle(channel, handler) {
      handlers.set(channel, (payload) => handler(payload as never));
    },
    invoke: vi.fn(),
    start: vi.fn(async () => undefined),
    dispose: vi.fn(async () => undefined),
  };
}

describe('defineRemoteApi registration', () => {
  bench('register 1 handler', () => {
    const transport = createBenchTransport();
    defineRemoteApi({ ping: async () => 'pong' }, { transport });
  });

  bench('register 10 handlers', () => {
    const transport = createBenchTransport();
    defineRemoteApi(
      {
        h1: async () => 1,
        h2: async () => 2,
        h3: async () => 3,
        h4: async () => 4,
        h5: async () => 5,
        h6: async () => 6,
        h7: async () => 7,
        h8: async () => 8,
        h9: async () => 9,
        h10: async () => 10,
      },
      { transport },
    );
  });
});

describe('handler invocation (mock transport)', () => {
  bench('single async handler invocation', async () => {
    const transport = createBenchTransport();
    defineRemoteApi({ compute: async (n: number) => n * 2 }, { transport });
    const handler = transport.handlers.get('compute')!;
    await handler(21);
  });

  bench('10 concurrent handler invocations', async () => {
    const transport = createBenchTransport();
    defineRemoteApi({ echo: async (x: unknown) => x }, { transport });
    const handler = transport.handlers.get('echo')!;
    await Promise.all(Array.from({ length: 10 }, (_, i) => handler(i)));
  });
});

describe('PluginHost lifecycle', () => {
  bench('init+start+stop+dispose for 5 no-op plugins', async () => {
    const { PluginHost } = await import('../src/plugins.js');
    const host = new PluginHost({ logger: { log: () => {}, warn: () => {}, error: () => {} } });

    for (let i = 0; i < 5; i++) {
      host.register({ name: `plugin-${i}` });
    }

    await host.init();
    await host.start();
    await host.stop();
    await host.dispose();
  });
});
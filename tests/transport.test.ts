/**
 * Tests for src/transport.ts and defineRemoteApi.
 */

import { describe, it, expect, vi } from 'vitest';
import type { TransportAdapter, TransportHandler } from '../src/transport.js';
import { InMemoryTransport } from '../src/transport.js';
import { defineRemoteApi } from '../src/remote.js';

describe('InMemoryTransport', () => {
  it('invokes registered handlers and rejects missing channels', async () => {
    const transport = new InMemoryTransport();
    expect(transport.name).toBe('memory');

    transport.handle('echo', async (payload) => payload);
    await expect(transport.invoke('echo', { ok: true })).resolves.toEqual({ ok: true });
    await expect(transport.invoke('missing', null)).rejects.toThrow(/No in-memory handler/);
  });

  it('dispose clears handlers', async () => {
    const transport = new InMemoryTransport();
    transport.handle('ping', async () => 'pong');
    await transport.dispose();
    await expect(transport.invoke('ping', null)).rejects.toThrow(/No in-memory handler/);
  });
});

describe('TransportAdapter — interface contract', () => {
  it('satisfies interface: in-memory stub transport', async () => {
    const handlers = new Map<string, TransportHandler>();

    const stub: TransportAdapter = {
      name: 'stub',
      handle: (ch, fn) => {
        handlers.set(ch, fn);
      },
      invoke: async (ch, payload) => {
        const fn = handlers.get(ch);
        if (!fn) throw new Error(`No handler for ${ch}`);
        return fn(payload);
      },
    };

    stub.handle('echo', async (p) => p);
    const result = await stub.invoke('echo', { hello: 'world' });
    expect(result).toEqual({ hello: 'world' });
  });
});

describe('defineRemoteApi — custom transport integration', () => {
  it('registers handlers via the transport', () => {
    const registrations: string[] = [];
    const transport: TransportAdapter = {
      name: 'test',
      handle: (ch) => {
        registrations.push(ch);
      },
      invoke: async () => null,
    };

    defineRemoteApi(
      { getUser: async (id: string) => ({ id }), ping: async () => 'pong' },
      { transport },
    );

    expect(registrations).toContain('getUser');
    expect(registrations).toContain('ping');
  });

  it('transport handler receives payload and returns handler result', async () => {
    let capturedHandler: TransportHandler | null = null;
    const transport: TransportAdapter = {
      name: 'test',
      handle: (_, fn) => {
        capturedHandler = fn;
      },
      invoke: async () => null,
    };

    defineRemoteApi({ double: async (n: number) => n * 2 }, { transport });

    expect(capturedHandler).not.toBeNull();
    const result = await capturedHandler!(42);
    expect(result).toBe(84);
  });

  it('calls transport.start() after registering handlers', async () => {
    const startOrder: string[] = [];
    const transport: TransportAdapter = {
      name: 'test',
      handle: (ch) => {
        startOrder.push(`handle:${ch}`);
      },
      invoke: async () => null,
      start: async () => {
        startOrder.push('start');
      },
    };

    defineRemoteApi({ a: async () => 1, b: async () => 2 }, { transport });
    await Promise.resolve();

    expect(startOrder).toContain('handle:a');
    expect(startOrder).toContain('handle:b');
    expect(startOrder[startOrder.length - 1]).toBe('start');
  });

  it('dispose() triggers transport.dispose()', async () => {
    const disposed = vi.fn(async () => {});
    const transport: TransportAdapter = {
      name: 'test',
      handle: () => {},
      invoke: async () => null,
      dispose: disposed,
    };

    const api = defineRemoteApi({ noop: async () => null }, { transport });
    api.dispose();

    await new Promise((r) => setTimeout(r, 10));
    expect(disposed).toHaveBeenCalledOnce();
  });
});
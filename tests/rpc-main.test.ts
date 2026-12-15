import { describe, it, expect, beforeEach } from 'vitest';
import { BrowserView, resetElectrobunMainMocks } from './__mocks__/electrobun-main.js';
import { defineMainRPC } from '../src/rpc-main.js';

beforeEach(() => {
  resetElectrobunMainMocks();
});

describe('defineMainRPC', () => {
  it('registers bun request handlers via BrowserView.defineRPC', () => {
    const rpc = defineMainRPC({
      handlers: {
        requests: {
          greet: (params: unknown) => {
            const { name } = params as { name: string };
            return { message: `Hello ${name}` };
          },
        },
        messages: {},
      },
    });

    expect(BrowserView.defineRPC).toHaveBeenCalled();
    return expect(rpc.request.greet!({ name: 'Ada' })).resolves.toEqual({ message: 'Hello Ada' });
  });

  it('forwards webview-bound messages to send', () => {
    const rpc = defineMainRPC({
      handlers: {
        requests: {},
        messages: {
          ready: () => undefined,
        },
      },
    });

    expect(() => rpc.send.ready!({ ok: true })).not.toThrow();
  });

  it('forwards maxRequestTime when provided', () => {
    defineMainRPC({
      maxRequestTime: 1_500,
      handlers: { requests: {}, messages: {} },
    });

    expect(BrowserView.defineRPC).toHaveBeenCalledWith(
      expect.objectContaining({ maxRequestTime: 1_500 }),
    );
  });
});
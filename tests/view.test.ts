import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Electroview } from 'electrobun/view';
import { resetElectrobunViewMocks } from './__mocks__/electrobun-view.js';
import { defineViewRPC, createElectroview } from '../src/view.js';

beforeEach(() => {
  resetElectrobunViewMocks();
  vi.spyOn(Electroview, 'defineRPC');
});

describe('defineViewRPC', () => {
  it('exposes request handlers on the returned client', async () => {
    const rpc = defineViewRPC({
      handlers: {
        requests: {
          getTitle: () => 'title',
        },
        messages: {},
      },
    });

    await expect(rpc.request.getTitle!({})).resolves.toBe('title');
  });

  it('forwards maxRequestTime when provided', () => {
    defineViewRPC({
      maxRequestTime: 2_000,
      handlers: { requests: {}, messages: {} },
    });

    expect(Electroview.defineRPC).toHaveBeenCalledWith(
      expect.objectContaining({ maxRequestTime: 2_000 }),
    );
  });
});

describe('createElectroview', () => {
  it('constructs an Electroview with rpc', () => {
    const rpc = defineViewRPC({ handlers: { requests: {}, messages: {} } });
    const view = createElectroview(rpc);
    expect(view).toBeDefined();
  });
});
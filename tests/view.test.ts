import { describe, it, expect, beforeEach } from 'vitest';
import { resetElectrobunViewMocks } from './__mocks__/electrobun-view.js';
import { defineViewRPC, createElectroview } from '../src/view.js';

beforeEach(() => {
  resetElectrobunViewMocks();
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
});

describe('createElectroview', () => {
  it('constructs an Electroview with rpc', () => {
    const rpc = defineViewRPC({ handlers: { requests: {}, messages: {} } });
    const view = createElectroview(rpc);
    expect(view).toBeDefined();
  });
});
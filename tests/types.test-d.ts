/**
 * Type-level tests for @ozymandros/electrobun-message-bridge.
 */

import { describe, expectTypeOf, it } from 'vitest';
import { defineMainRPC } from '../src/rpc-main.js';
import { defineViewRPC } from '../src/view.js';
import type { AppRPCSchema } from '../src/types.js';

type DemoRPC = AppRPCSchema<
  {
    greet: { params: { name: string }; response: { message: string } };
  },
  {
    status: { online: boolean };
  }
>;

describe('RPC schema inference', () => {
  it('defineMainRPC accepts shared schema handlers', () => {
    defineMainRPC<DemoRPC>({
      handlers: {
        requests: {
          greet: (params) => ({ message: `Hello ${(params as { name: string }).name}` }),
        },
        messages: {},
      },
    });

    const rpc = defineMainRPC<DemoRPC>({
      handlers: {
        requests: {
          greet: (params) => ({ message: `Hi ${(params as { name: string }).name}` }),
        },
        messages: {},
      },
    });

    expectTypeOf(rpc.request.greet!).toBeFunction();
  });

  it('defineViewRPC exposes request client', () => {
    const rpc = defineViewRPC<DemoRPC>({
      handlers: {
        requests: {},
        messages: {
          status: (params) => {
            void (params as { online: boolean }).online;
          },
        },
      },
    });

    expectTypeOf(rpc.request.greet!).toBeFunction();
    expectTypeOf(rpc.send.status!).toBeFunction();
  });
});
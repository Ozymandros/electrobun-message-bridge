import type { AppRPCSchema } from '@ozymandros/electrobun-message-bridge';

export type BasicRPC = AppRPCSchema<
  {
    ping: { params: {}; response: string };
    greet: { params: { name: string }; response: string };
  },
  {
    notification: { message: string };
  }
>;
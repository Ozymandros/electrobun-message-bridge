import { setupViewAppKit } from '@ozymandros/electrobun-message-bridge/appkit';
import type { BasicRPC } from '../../src/common/rpc.js';

const { rpc } = setupViewAppKit<BasicRPC>({
  rpc: {
    handlers: {
      requests: {},
      messages: {
        notification: ({ message }) => console.log(message),
      },
    },
  },
});

void rpc.request.ping({});
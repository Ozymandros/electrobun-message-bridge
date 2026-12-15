import { BrowserWindow } from 'electrobun/main';
import { defineMainRPC } from '@ozymandros/electrobun-message-bridge';
import type { BasicRPC } from '../common/rpc.js';

export const rpc = defineMainRPC<BasicRPC>({
  handlers: {
    requests: {
      ping: async () => 'pong',
      greet: async ({ name }) => `Hello, ${name}!`,
    },
    messages: {},
  },
});

const win = new BrowserWindow({
  title: 'Basic Example',
  url: 'views://main/index.html',
  rpc,
});

void win;
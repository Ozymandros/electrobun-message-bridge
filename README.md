# @ozymandros/electrobun-message-bridge

Typed composition helpers for [Electrobun](https://electrobun.dev) RPC across Bun main and webview bundles.

This is the Electrobun successor to `@ozymandros/electron-message-bridge`. It does not use Electron, preload scripts, or `ipcMain`/`ipcRenderer`.

## Quick start

```ts
// src/common/rpc.ts — types only
import type { AppRPCSchema } from '@ozymandros/electrobun-message-bridge';

export type AppRPC = AppRPCSchema<
  { greet: { params: { name: string }; response: string } },
  { status: { online: boolean } }
>;

// src/bun/index.ts
import { BrowserWindow } from 'electrobun/main';
import { defineMainRPC } from '@ozymandros/electrobun-message-bridge';

const rpc = defineMainRPC<AppRPC>({
  handlers: {
    requests: { greet: ({ name }) => `Hello ${name}` },
    messages: {},
  },
});

new BrowserWindow({ url: 'views://main/index.html', rpc });

// views/main/index.ts
import { setupViewAppKit } from '@ozymandros/electrobun-message-bridge/appkit';

const { rpc } = setupViewAppKit<AppRPC>({
  rpc: {
    handlers: {
      requests: {},
      messages: { status: ({ online }) => console.log(online) },
    },
  },
});

await rpc.request.greet({ name: 'world' });
```

## Entry points

| Import | Use in |
|---|---|
| `@ozymandros/electrobun-message-bridge` | Bun main — `defineMainRPC`, `defineRemoteApi`, plugins, lifecycle |
| `@ozymandros/electrobun-message-bridge/view` | Webview — `defineViewRPC`, `createElectroview` |
| `@ozymandros/electrobun-message-bridge/appkit` | `setupMainAppKit`, `setupViewAppKit` |
| `@ozymandros/electrobun-message-bridge/menus` | Declarative menus → `ApplicationMenu` |
| `@ozymandros/electrobun-message-bridge/integrations` | Dialog/shell `bun.requests` fragments |

## Scaffold

```bash
pnpm dlx create-electrobun-rpc-app my-app
```

## Documentation

See [docs/README.md](docs/README.md) (architecture, patterns, security, migration).

## Note on Electrobun SDK

Runtime imports resolve from the Hutch devkit (`electrobun/main`, `electrobun/view`). The npm `electrobun` package is the CLI bootstrap; use `electrobun dev` / `electrobun build` in real apps.

## Deferred

`packages/plugin-speech-whisper` is not part of the Electrobun 0.1 release (Electron mic capture dependencies).
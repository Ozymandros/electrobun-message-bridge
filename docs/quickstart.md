# Quickstart

**Repository:** [Ozymandros/electrobun-message-bridge](https://github.com/Ozymandros/electrobun-message-bridge)  
**Package:** `@ozymandros/electrobun-message-bridge` (Electrobun only — not Electron)

## Install

```bash
pnpm add @ozymandros/electrobun-message-bridge electrobun
```

Peer dependency: `electrobun` (use the Hutch devkit for `electrobun/main` and `electrobun/view` at build time).

## Shared RPC schema

```ts
// src/common/rpc.ts
import type { AppRPCSchema } from '@ozymandros/electrobun-message-bridge';

export type AppRPC = AppRPCSchema<
  { greet: { params: { name: string }; response: string } },
  { status: { online: boolean } }
>;
```

## Bun main

```ts
import { BrowserWindow } from 'electrobun/main';
import { defineMainRPC } from '@ozymandros/electrobun-message-bridge';

const rpc = defineMainRPC<AppRPC>({
  handlers: {
    requests: { greet: ({ name }) => `Hello, ${name}!` },
    messages: {},
  },
});

new BrowserWindow({ url: 'views://main/index.html', rpc });
```

## Webview

```ts
import { setupViewAppKit } from '@ozymandros/electrobun-message-bridge/appkit';
import type { AppRPC } from '../common/rpc';

const { rpc } = setupViewAppKit<AppRPC>({
  rpc: {
    handlers: {
      requests: {},
      messages: {
        status: ({ online }) => console.log('online:', online),
      },
    },
  },
});

const message = await rpc.request.greet({ name: 'world' });
```

Import view helpers from `@ozymandros/electrobun-message-bridge/view` when you need lower-level `defineViewRPC` / `createElectroview` instead of appkit.

## Scaffold

```bash
pnpm dlx create-electrobun-rpc-app my-app
```

## Out-of-process handlers

Use `defineRemoteApi` with a `TransportAdapter` (stdio, named pipe, gRPC, AssemblyScript). See `examples/basic` and adapter package READMEs.

## Migrating from electron-message-bridge

See [migration.md](./migration.md) and [COMPATIBILITY.md](./COMPATIBILITY.md).
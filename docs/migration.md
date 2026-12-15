# Migrating to @ozymandros/electrobun-message-bridge

This repository is **electrobun-message-bridge**. It supersedes **`@ozymandros/electron-message-bridge`** (Electron IPC + preload). Electrobun apps use **typed RPC** between Bun main and webview bundles instead of `ipcMain` / `ipcRenderer` / `contextBridge`.

---

## Before you start

- Target runtime: **[Electrobun](https://electrobun.dev)** (peer `electrobun>=2.0.0`).
- SDK imports: `electrobun/main`, `electrobun/view` (Hutch devkit at build time).
- Scaffold: `pnpm dlx create-electrobun-rpc-app my-app`.

---

## API mapping

| electron-message-bridge (Electron) | electrobun-message-bridge (Electrobun) |
|---|---|
| `defineIpcApi` + channel map | `defineMainRPC` with `handlers.requests` / `handlers.messages` |
| `exposeApiToRenderer` / `window.api` | `setupViewAppKit` or `defineViewRPC` → `rpc.request.*` |
| `defineIpcEvents` + `webContents.send` | Schema `messages` + `rpc.send.*` / webview `handlers.messages` |
| `registerDialogHandlers` / preload dialogs | `createDialogBunRequests()` or `setupMainAppKit({ dialogs: true })` |
| `registerShellHandlers` | `createShellBunRequests()` or `setupMainAppKit({ shell: true })` |
| `setupPreloadAppKit` | `setupViewAppKit` (webview) + `setupMainAppKit` (bun) |
| Default in-process IPC transport | Electrobun native RPC (not this library) |
| `defineIpcApi({ transport })` | `defineRemoteApi(handlers, { transport })` for **out-of-process** peers only |
| `./preload` entry | **`./view`** entry (removed `./preload`) |

There is **no** drop-in compatibility layer: you redefine contracts as `AppRPCSchema` and wire both sides explicitly.

---

## Minimal migration shape

**1. Shared schema** (types only, both bundles):

```ts
// src/common/rpc.ts
import type { AppRPCSchema } from '@ozymandros/electrobun-message-bridge';

export type AppRPC = AppRPCSchema<
  { ping: { params: {}; response: string } },
  { status: { online: boolean } }
>;
```

**2. Bun main**

```ts
import { BrowserWindow } from 'electrobun/main';
import { defineMainRPC } from '@ozymandros/electrobun-message-bridge';
import type { AppRPC } from '../common/rpc.js';

const rpc = defineMainRPC<AppRPC>({
  handlers: {
    requests: { ping: async () => 'pong' },
    messages: {},
  },
});

new BrowserWindow({ url: 'views://main/index.html', rpc });
```

**3. Webview**

```ts
import { setupViewAppKit } from '@ozymandros/electrobun-message-bridge/appkit';
import type { AppRPC } from '../../src/common/rpc.js';

const { rpc } = setupViewAppKit<AppRPC>({
  rpc: {
    handlers: {
      requests: {},
      messages: { status: ({ online }) => console.log(online) },
    },
  },
});

await rpc.request.ping({});
```

---

## Menus, plugins, adapters

- Menus: still declarative YAML + `ActionRegistry`; see [patterns.md](./patterns.md).
- Plugins: Bun main only; `UpdaterPlugin` uses Electrobun `Updater`.
- Adapters: `defineRemoteApi`; gRPC service **`electrobunbridge.Bridge`** (renamed from `electronbridge`).

---

## Deferred

| Component | Status |
|---|---|
| `packages/plugin-speech-whisper` | Legacy Electron; excluded from Electrobun 0.1 CI |

---

## Further reading

- [COMPATIBILITY.md](./COMPATIBILITY.md)  
- [quickstart.md](./quickstart.md)  
- [architecture.md](./architecture.md)
# Architecture

Technical overview of **electrobun-message-bridge** (`@ozymandros/electrobun-message-bridge`): how Electrobun apps are structured, how RPC data flows, and how this library layers on top of Electrobun's native `RPCSchema`.

For a hands-on setup, see [quickstart.md](./quickstart.md). For module entry-point rules, see [ADR-001](./adr/ADR-001-module-boundaries.md).

---

## Process model

Electrobun applications ship two (or more) bundles:

| Bundle | Runtime | Typical imports |
|---|---|---|
| **Bun main** | Bun (or Cottontail per Electrobun docs) | `electrobun/main` |
| **Webview** | Chromium webview + your UI code | `electrobun/view` |

There is **no preload script** and no `contextBridge` / `ipcMain` layer. Main and webview share a **declared RPC contract** (`AppRPCSchema`) and Electrobun wires `BrowserView.defineRPC` / `Electroview.defineRPC` for you.

```
┌──────────────────────────────────────────────────────────────────┐
│  Bun main (`electrobun/main`)                                    │
│  • BrowserWindow, ApplicationMenu, Utils, Updater, Paths         │
│  • defineMainRPC → bun.requests / bun.messages handlers          │
│  • Optional: defineRemoteApi + TransportAdapter (workers, gRPC)  │
│  • Optional: setupMainAppKit (RPC + dialogs + shell + menu)      │
├──────────────────────────────────────────────────────────────────┤
│  Webview bundle (`electrobun/view` + UI)                         │
│  • setupViewAppKit or defineViewRPC / createElectroview          │
│  • rpc.request.* (invoke bun handlers)                          │
│  • rpc.send.* / message handlers (bidirectional)                 │
└──────────────────────────────────────────────────────────────────┘
```

This library does **not** replace Electrobun's RPC transport between main and webview; it provides **types, composition, menus, plugins, and out-of-process adapters**.

---

## Data flow

### Request / response (webview → bun)

Electrobun types each request on the schema. The webview calls a generated client; the main process runs the matching handler.

```
Webview                         Bun main
────────                        ────────
rpc.request.greet({ name })
  → Electrobun RPC layer
                                  → handlers.requests.greet({ name })
                                  ← "Hello, name!"
← Promise<string>
```

Example (see `examples/basic/`):

```ts
// Bun: defineMainRPC registers greet
// View: rpc.request.ping({}) / rpc.request.greet({ name: 'world' })
```

### Push messages (bun → webview or webview → bun)

Schema `messages` entries are fire-and-forget. On the webview, you handle incoming messages in `handlers.messages`. From bun, use the `RPCClient` attached to the window / view to send.

```
Bun main                        Webview
────────                        ───────
rpc.send.notification({ message })
  → Electrobun RPC layer
                                  → handlers.messages.notification({ message })
```

Define message shapes in `AppRPCSchema` (see `examples/basic/src/common/rpc.ts`).

### Out-of-process RPC (`defineRemoteApi`)

For workers, CLI tools, gRPC clients, or WASM bridges, handlers are registered on a **`TransportAdapter`** (stdio, named pipe, gRPC, AssemblyScript in-memory transport). This path is **separate** from webview RPC.

```
External process  ←→  TransportAdapter  ←→  defineRemoteApi(handlers)
```

---

## Layered model

```
Layer 3 — Scaffolding & plugins
  create-electrobun-rpc-app     PluginHost + window-state / diagnostics / updater

Layer 2 — Composition
  appkit (setupMainAppKit, setupViewAppKit)
  menus, integrations (dialog/shell bun.requests)
  lifecycle (ChildProcessLifecycle)

Layer 1 — Primitives
  defineMainRPC, defineViewRPC, AppRPCSchema (types)
  defineRemoteApi, TransportAdapter, boundary validation
```

**Rule:** Webview bundles should only import `@ozymandros/electrobun-message-bridge/view` or `@ozymandros/electrobun-message-bridge/appkit` (view side). Bun main imports the root package and other main-only entry points. See [ADR-001](./adr/ADR-001-module-boundaries.md).

---

## Type model

Types are carried by a **shared schema**, not by phantom-branded `IpcApi` handles:

```ts
// shared/rpc.ts — import type-only from both bundles
import type { AppRPCSchema } from '@ozymandros/electrobun-message-bridge';

export type AppRPC = AppRPCSchema<
  { greet: { params: { name: string }; response: string } },
  { notification: { message: string } }
>;
```

`defineMainRPC<AppRPC>({ handlers: { requests, messages } })` and `setupViewAppKit<AppRPC>({ rpc: { handlers } })` keep bun and webview handlers aligned with the same `AppRPC` type.

---

## Module entry points

| Import | Bundle | Key exports |
|---|---|---|
| `@ozymandros/electrobun-message-bridge` | Bun main | `defineMainRPC`, `defineRemoteApi`, `AppRPCSchema`, `ChildProcessLifecycle`, boundary helpers |
| `@ozymandros/electrobun-message-bridge/view` | Webview | `defineViewRPC`, `createElectroview` |
| `@ozymandros/electrobun-message-bridge/appkit` | Both | `setupMainAppKit`, `setupViewAppKit` |
| `@ozymandros/electrobun-message-bridge/integrations` | Bun main | `createDialogBunRequests`, `createShellBunRequests` |
| `@ozymandros/electrobun-message-bridge/menus` | Bun main | `buildMenuTemplate`, `applyApplicationMenuFromFile`, `commandAction`, `serviceAction` |
| `@ozymandros/electrobun-message-bridge/lifecycle` | Bun main | `ChildProcessLifecycle` |
| `@ozymandros/electrobun-message-bridge/plugins` | Bun main | `PluginHost`, `Plugin`, `negotiate` |
| `@ozymandros/electrobun-message-bridge/plugins/*` | Bun main | `WindowStatePlugin`, `DiagnosticsPlugin`, `UpdaterPlugin` |
| `@ozymandros/electrobun-message-bridge/transport` | Bun main | `TransportAdapter`, `InMemoryTransport` |
| `@ozymandros/electrobun-message-bridge/boundary` | Bun main | `withValidation`, `isBridgePayload`, … |
| `@ozymandros/electrobun-message-bridge/adapters/*` | Bun main | Re-exports / shims for optional adapter packages |

Separate physical bundles are built per entry point (`tsup` in `package.json` `exports`) so view code does not pull main-only modules into the webview graph.

---

## Plugin system

Plugins are optional, lifecycle-managed units (`init → start → stop → dispose`). Hook them into **your** app shutdown path (Electrobun/Bun lifecycle), for example before exit:

```
App startup
     │
     ▼
PluginHost.init()    (registration order)
     │
     ▼
PluginHost.start()
     │
     ▼
  [running]
     │
App shutting down
     │
     ▼
PluginHost.stop()    (reverse order)
     │
     ▼
PluginHost.dispose()
```

Details: [ADR-003](./adr/ADR-003-plugin-contract.md).

---

## Security model (summary)

- **Separate bundles:** Do not import bun/main helpers from webview code.
- **Declared RPC only:** Only schema-defined `requests` / `messages` are callable.
- **Validate inputs** in bun handlers; treat webview input as untrusted.
- Use `@ozymandros/electrobun-message-bridge/boundary` helpers (`withValidation`, `BridgePayload`) when payloads must be JSON-safe.

Full checklist: [security.md](./security.md).

---

## Adapters (optional packages)

| Package | Transport |
|---|---|
| `@ozymandros/electrobun-message-bridge-adapter-stdio` | NDJSON on stdin/stdout |
| `@ozymandros/electrobun-message-bridge-adapter-named-pipe` | Named pipe / Unix socket |
| `@ozymandros/electrobun-message-bridge-adapter-grpc` | gRPC (`electrobunbridge.Bridge`) |
| `@ozymandros/electrobun-message-bridge-adapter-assemblyscript` | WASM exports via `defineRemoteApi` |

Root shims under `@ozymandros/electrobun-message-bridge/adapters/*` allow optional installs without hard coupling in the core package.
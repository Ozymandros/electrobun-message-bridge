# electrobun-message-bridge Framework Charter

**Version:** 2.0 (Electrobun)  
**Status:** Active  
**Date:** 2026-12-14

---

## 1. Mission

`electrobun-message-bridge` (`@ozymandros/electrobun-message-bridge` on npm) eliminates repetitive, error-prone boilerplate around **Electrobun typed RPC** between the Bun main process and webview bundles. It is a **composition layer** on top of Electrobun's native `RPCSchema` — not a wrapper around Electron IPC.

---

## 2. Scope Boundaries

### Included

| Area | Specifics |
|---|---|
| RPC composition | `defineMainRPC`, `defineViewRPC`, shared `AppRPCSchema` types |
| Remote / adapter IPC | `defineRemoteApi`, `TransportAdapter`, packaged adapters (stdio, pipe, gRPC, WASM) |
| Menus & actions | Declarative JSON/YAML menus → Electrobun `ApplicationMenu` |
| Lifecycle utilities | `ChildProcessLifecycle` for Bun-spawned workers |
| Built-in integrations | Dialog and shell helpers via Electrobun `Utils` |
| App composition | `appkit` — `setupMainAppKit`, `setupViewAppKit` |
| Plugin system | `PluginHost`, window-state, diagnostics, updater facades |
| Scaffolding CLI | `create-electrobun-rpc-app` |

### Excluded

| Area | Reason |
|---|---|
| Electron runtime | Out of scope; see legacy `electron-message-bridge` and [migration.md](./migration.md) |
| Renderer UI framework | Framework-agnostic |
| Electrobun packager internals | Users run `electrobun build` / `electrobun dev` |
| `plugin-speech-whisper` | Deferred; legacy Electron mic stack |

---

## 3. Design Principles

1. **Typed end-to-end.** Types flow from a shared `AppRPCSchema` into main and view RPC handlers.
2. **Electrobun-native.** Use `BrowserView.defineRPC` / `Electroview.defineRPC` patterns; no preload or `contextBridge`.
3. **JSON-safe payloads.** Boundary helpers restrict cross-boundary data to JSON-serialisable values unless an adapter documents otherwise.
4. **Layered architecture.** Core RPC → composition (appkit, menus) → plugins and adapters.
5. **Additive-first.** Deprecations follow the compatibility policy.

---

## 4. Module Ownership

| Module | File | Stability |
|---|---|---|
| Main RPC | `src/rpc-main.ts`, `src/types.ts` | **Beta** |
| View RPC | `src/view.ts`, `src/view-entry.ts` | **Beta** |
| Remote API | `src/remote.ts`, `src/transport.ts` | **Beta** |
| Integrations | `src/integrations.ts` | **Beta** |
| Menus | `src/menus.ts` | **Beta** |
| Appkit | `src/appkit.ts` | **Experimental** |
| Lifecycle | `src/lifecycle.ts` | **Beta** |
| Plugins | `src/plugins.ts` | **Experimental** |
| Scaffold | `packages/create-electrobun-rpc-app` | **Experimental** |

---

## 5. Governance

- RFC process for **Stable** public API changes (once modules graduate from Beta).
- ADRs for cross-cutting design choices under `docs/adr/`.
- Security issues reported privately to maintainers.

---
# ADR-001: Module Boundary Strategy

**Status:** Accepted (Electrobun rewrite)  
**Date:** 2026-12-14 (updated for Electrobun 0.1)

---

## Context

Electrobun apps run code in two primary bundles:

1. **Bun main process** — OS access, `BrowserView.defineRPC`, windows/menus.
2. **Webview** — UI code, `Electroview.defineRPC`, no Node globals by default.

Sharing a single entry point for both contexts would pull main-only helpers into view bundles.

---

## Decision

Expose separate entry points per context:

| Entry point | Context | Key exports |
|---|---|---|
| `@ozymandros/electrobun-message-bridge` | Bun main | `defineMainRPC`, `defineRemoteApi`, `ChildProcessLifecycle` |
| `@ozymandros/electrobun-message-bridge/view` | Webview | `defineViewRPC`, `createElectroview` |
| `@ozymandros/electrobun-message-bridge/integrations` | Bun main | `createDialogBunRequests`, `createShellBunRequests` |
| `@ozymandros/electrobun-message-bridge/menus` | Bun main | `buildMenuTemplate`, `applyApplicationMenuFromFile` |
| `@ozymandros/electrobun-message-bridge/appkit` | Both | `setupMainAppKit`, `setupViewAppKit` |
| `@ozymandros/electrobun-message-bridge/lifecycle` | Bun main | `ChildProcessLifecycle` |

View ↔ main communication uses Electrobun typed RPC, not the `TransportAdapter` module (reserved for out-of-process peers).

---

## Consequences

**Positive:** Clear imports, smaller view bundles, aligns with Electrobun Hutch SDK layout.

**Negative:** Consumers must define shared `AppRPCSchema` types and wire both sides explicitly.

**Removed:** `./preload` entry (Electron `contextBridge` model).
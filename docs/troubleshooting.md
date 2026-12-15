# Troubleshooting

Common issues when building Electrobun apps with `@ozymandros/electrobun-message-bridge`.

---

## `rpc.request.*` fails or hangs

**Causes:**

1. **Schema mismatch** — Request name or params do not match `AppRPCSchema` on the bun side.
2. **Handler missing** — `defineMainRPC` was not passed to `BrowserWindow` / view RPC not linked.
3. **Window not ready** — Call runs before the webview RPC client is connected.

**Checks:**

- Compare `examples/basic` wiring: bun `defineMainRPC`, `BrowserWindow({ rpc })`, webview `setupViewAppKit`.
- Confirm both bundles import the **same** `AppRPC` type from `common/rpc.ts`.
- Log errors from bun handlers; unhandled rejections propagate to the webview caller.

---

## TypeScript: `rpc.request.foo` is not assignable / unknown method

**Cause:** Webview `AppRPC` generic does not include `foo` in `bun.requests`, or you typo'd the method name.

**Fix:** Update the shared schema and both handler maps (`requests` on bun, optional webview-side handlers for webview-initiated requests).

---

## Importing main code in the webview bundle

**Symptom:** Build pulls in Node/Bun-only modules or bundle size explodes.

**Cause:** Import from `@ozymandros/electrobun-message-bridge` (root) instead of `view` / `appkit` in the webview.

**Fix:**

```ts
// Webview — correct
import { setupViewAppKit } from '@ozymandros/electrobun-message-bridge/appkit';
import { defineViewRPC } from '@ozymandros/electrobun-message-bridge/view';
```

---

## `InvalidPayloadError` / handler registration errors (`defineRemoteApi`)

**Cause:** Handler map contains non-functions, or `defineRemoteApi` was called twice on the same transport without `dispose()`.

**Fix (HMR / hot reload):**

```ts
let remote = defineRemoteApi(handlers, { transport });

if (import.meta.hot) {
  import.meta.hot.accept('./handlers.js', (mod) => {
    remote.dispose();
    remote = defineRemoteApi(mod.handlers, { transport });
  });
}
```

---

## `PluginConflictError` on startup

**Cause:** Two plugins registered the same capability key.

**Fix:** Register only one plugin per capability, or implement a single plugin that composes both behaviors. Inspect `PluginHost.getNegotiationResult()` when using adapter negotiation.

---

## `ChildProcessLifecycle` never becomes ready

**Causes:**

- `readyCheck` never succeeds (wrong URL, worker crashed).
- `readyTimeoutMs` exceeded (default 30s).

**Fix:**

```ts
lifecycle.on('crashed', (info) => console.error('Worker crashed', info));
```

Verify `command`, `args`, and `cwd`. Shorten `readyTimeoutMs` during development for faster feedback.

---

## Menu clicks do nothing

**Cause:** `actionId` in YAML/JSON does not exist in `actions` or `commands`.

**Fix:** Watch console for warnings:

```
[@ozymandros/electrobun-message-bridge] No action registered for actionId "file.opn".
```

---

## Electrobun SDK / module not found

**Cause:** `electrobun/main` or `electrobun/view` not resolved in your app build (Hutch devkit).

**Fix:** Follow Electrobun docs for `electrobun dev` / `electrobun build`. This library ships `src/electrobun.d.ts` for typechecking in isolation; real apps use the devkit paths.

---

## pnpm / CI

**`ERR_PNPM_NO_LOCKFILE`:** Run `pnpm install --frozen-lockfile` locally and commit `pnpm-lock.yaml`.

**tsup EPERM on network mounts (WSL):** Clone the repo to a local disk.

---

## Still on Electron / electron-message-bridge?

This repo does not support Electron IPC. See [migration.md](./migration.md).
# Patterns

Electrobun patterns for `@ozymandros/electrobun-message-bridge`. Examples align with `examples/basic/`.

---

## Pattern 1 — Shared schema module

**Problem:** Bun and webview drift apart without a single RPC contract.

**Solution:** One `AppRPCSchema` type imported from both bundles (type-only import).

```ts
// src/common/rpc.ts
import type { AppRPCSchema } from '@ozymandros/electrobun-message-bridge';

export type AppRPC = AppRPCSchema<
  {
    ping: { params: {}; response: string };
    greet: { params: { name: string }; response: string };
  },
  { notification: { message: string } }
>;
```

---

## Pattern 2 — Shared service functions (menu + RPC)

**Problem:** The same business logic must run from a menu click and from a webview RPC call.

**Solution:** Put logic in a service module; call it from `defineMainRPC` handlers and from menu `serviceAction` / `commandAction`.

```ts
// services/fileService.ts
export async function openFolderDialog(): Promise<void> { /* Utils.showOpenDialog … */ }

// bun/index.ts
import { defineMainRPC } from '@ozymandros/electrobun-message-bridge';
import { openFolderDialog } from './services/fileService.js';

defineMainRPC<AppRPC>({
  handlers: {
    requests: {
      openFolder: async () => { await openFolderDialog(); return null; },
    },
    messages: {},
  },
});

// menus — same service
import { serviceAction } from '@ozymandros/electrobun-message-bridge/menus';

actions: { 'file.open': serviceAction(openFolderDialog) }
```

---

## Pattern 3 — `setupMainAppKit` for batteries-included main

**Problem:** You want RPC plus dialogs, shell helpers, and a YAML menu in one setup.

**Solution:**

```ts
import { setupMainAppKit } from '@ozymandros/electrobun-message-bridge/appkit';

const kit = await setupMainAppKit<AppRPC>({
  rpc: { handlers: { requests: { … }, messages: { … } } },
  dialogs: true,
  shell: true,
  menu: {
    filePath: './menu.yaml',
    actions: { /* ActionRegistry */ },
  },
});

// on shutdown:
kit.dispose();
```

Dialog/shell handlers are merged into bun **request** handlers with configurable prefixes (`createDialogBunRequests`, `createShellBunRequests`).

---

## Pattern 4 — Webview appkit

**Problem:** Minimal boilerplate for `Electroview` + typed client.

**Solution:**

```ts
import { setupViewAppKit } from '@ozymandros/electrobun-message-bridge/appkit';
import type { AppRPC } from '../../src/common/rpc.js';

const { rpc, view } = setupViewAppKit<AppRPC>({
  rpc: {
    handlers: {
      requests: {},
      messages: { notification: ({ message }) => showToast(message) },
    },
  },
});

const text = await rpc.request.greet({ name: 'Ada' });
```

Lower-level alternative: `defineViewRPC` + `createElectroview` from `@ozymandros/electrobun-message-bridge/view`.

---

## Pattern 5 — Out-of-process handlers (`defineRemoteApi`)

**Problem:** A Bun-spawned worker or external process must call typed handlers, not the webview.

**Solution:** Implement or use a `TransportAdapter`, then:

```ts
import { defineRemoteApi } from '@ozymandros/electrobun-message-bridge';
import { createStdioServerTransport } from '@ozymandros/electrobun-message-bridge-adapter-stdio';

const transport = createStdioServerTransport();
const remote = defineRemoteApi(
  { echo: async (x: unknown) => x },
  { transport },
);
await transport.start();
// …
remote.dispose();
```

Webview traffic stays on `defineMainRPC`; use `defineRemoteApi` only for **non-webview** peers.

---

## Pattern 6 — Child process readiness

**Problem:** The UI invokes RPC before a worker is ready.

**Solution:** `ChildProcessLifecycle` with `readyCheck`, then create `BrowserWindow` after `start()` resolves.

```ts
import { ChildProcessLifecycle } from '@ozymandros/electrobun-message-bridge/lifecycle';

const worker = new ChildProcessLifecycle({
  command: 'bun',
  args: ['run', 'worker.ts'],
  readyCheck: async () => {
    const res = await fetch('http://127.0.0.1:4010/health');
    if (!res.ok) throw new Error('not ready');
  },
  readyTimeoutMs: 15_000,
});

await worker.start();
// create windows that depend on the worker
```

---

## Pattern 7 — Plugin host

**Problem:** Window state, diagnostics, and updater logic should compose cleanly.

**Solution:**

```ts
import { PluginHost } from '@ozymandros/electrobun-message-bridge/plugins';
import { WindowStatePlugin } from '@ozymandros/electrobun-message-bridge/plugins/window-state';

const host = new PluginHost({ logger: console });
host.register(new WindowStatePlugin({ window: win }));

await host.init();
await host.start();

// on app shutdown:
await host.stop();
await host.dispose();
```

---

## Pattern 8 — Declarative menus (YAML)

**Problem:** Non-engineers edit menu structure; engineers keep typed actions.

**Solution:** `applyApplicationMenuFromFile` with an explicit `actions` registry ([ADR-002](./adr/ADR-002-action-descriptors.md)).

```yaml
# menu.yaml
- label: File
  submenu:
    - label: Open Folder…
      actionId: file.open
      accelerator: CmdOrCtrl+O
    - type: separator
    - label: Quit
      role: quit
```

```ts
import { applyApplicationMenuFromFile, serviceAction } from '@ozymandros/electrobun-message-bridge/menus';

await applyApplicationMenuFromFile('./menu.yaml', {
  actions: { 'file.open': serviceAction(openFolderDialog) },
  onAction: (id) => analytics.track('menu', { id }),
});
```

---

## Pattern 9 — Diagnostics in development

**Problem:** You need per-channel call counts during development.

**Solution:** `DiagnosticsPlugin` and optionally expose a dev-only RPC handler.

```ts
import { DiagnosticsPlugin } from '@ozymandros/electrobun-message-bridge/plugins/diagnostics';

const diagnostics = new DiagnosticsPlugin();

// In a bun request handler:
diagnostics.recordIpc('greet');
```

Pair with a dev-only `getSnapshot` request on your schema if you want the webview to display stats.
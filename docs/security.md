# Security Guide

`@ozymandros/electrobun-message-bridge` assumes **Electrobun**'s split between Bun main (trusted) and webview (untrusted UI). This library adds typing and composition; **your** RPC handlers enforce authorization and validation.

---

## Trust boundaries

| Context | Trust level | Capabilities |
|---|---|---|
| Bun main | Trusted | OS APIs via `electrobun/main`, file system, spawning processes |
| Webview | Untrusted | UI only; may contain XSS if you load untrusted HTML |
| Out-of-process peers | Partially trusted | Only what you expose via `defineRemoteApi` + transport auth |

**Do not** import `@ozymandros/electrobun-message-bridge` (root) or `integrations` / `menus` / `lifecycle` from webview bundles. Use `view` or `appkit` on the webview side only ([ADR-001](./adr/ADR-001-module-boundaries.md)).

---

## RPC surface

1. **Declared schema only** — Webview code can only invoke `requests` and send `messages` defined on your `AppRPCSchema`. You choose what to expose in `defineMainRPC` / `defineViewRPC`.
2. **No generic IPC** — Unlike Electron's channel strings, there is no arbitrary `invoke('any-string')` through this library's Electrobun path.
3. **Validate every argument** — Handlers receive webview-controlled data. Reject malformed input before filesystem, shell, or network operations.

```ts
import { defineMainRPC } from '@ozymandros/electrobun-message-bridge';
import { withValidation } from '@ozymandros/electrobun-message-bridge/boundary';
import { z } from 'zod';

const OpenSchema = z.object({ path: z.string().min(1) });

defineMainRPC<AppRPC>({
  handlers: {
    requests: {
      openFile: withValidation(OpenSchema, async ({ path }) => {
        if (path.includes('..')) throw new Error('Invalid path');
        return readFileSafe(path);
      }),
    },
    messages: {},
  },
});
```

4. **JSON-safe payloads** — For adapters and logging, prefer `BridgePayload` / boundary helpers so data round-trips predictably across transports.

---

## Webview hardening

Electrobun webviews follow normal web security practices:

- Set a **Content Security Policy** in your view HTML to reduce XSS impact.
- Avoid `dangerouslySetInnerHTML` with untrusted content.
- Do not expose secrets (API keys, tokens) to the webview bundle — keep them in Bun main and expose minimal RPC operations.

```html
<meta http-equiv="Content-Security-Policy"
      content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'">
```

If you load remote web content in a window, treat that origin as hostile and **narrow** the RPC schema to what that page needs.

---

## Menus and actions

Menu `actionId` values resolve only through your explicit `ActionRegistry`. Unknown IDs log a warning; they do not fall through to arbitrary RPC channels ([ADR-002](./adr/ADR-002-action-descriptors.md)).

---

## Out-of-process transports

stdio, named pipe, and gRPC adapters can expose handlers to **any local process** that connects. Mitigations:

- Bind to localhost / protected pipes only.
- Use OS permissions and separate user accounts where appropriate.
- Authenticate at the application layer inside handlers if multiple tenants share a machine.

---

## Remote API (`defineRemoteApi`)

Handlers registered on a transport are reachable by anything attached to that transport. Scope handlers narrowly and dispose transports on shutdown:

```ts
remote.dispose(); // tears down transport handlers
```

---

## Dependency and release security

- Run `pnpm audit` regularly; Dependabot is configured in `.github/dependabot.yml`.
- Releases are built in CI; publish uses npm provenance where enabled.
- Report vulnerabilities privately — do not open public issues for security bugs (see [CONTRIBUTING.md](../CONTRIBUTING.md)).
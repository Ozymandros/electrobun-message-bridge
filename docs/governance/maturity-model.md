# Framework Maturity Model

**Version:** 2.0 (Electrobun)

---

## Overview

Stages: **Experimental → Beta → Stable → LTS**

---

## Stage definitions

### Experimental

- API may change without a long deprecation window.
- `@experimental` in JSDoc.

### Beta

- Suitable for production with minor breaking changes possible in minors.
- Coverage ≥ 80%; migration notes in CHANGELOG.
- `@beta` in JSDoc.

### Stable

- Breaking changes only in major releases (deprecation window per policy).
- Full documentation and CI performance/security gates.

### LTS

- Security and critical fixes only for designated majors ([lts-policy.md](./lts-policy.md)).

---

## Current module maturity (0.1.x preview)

| Module | Stage | Since |
|---|---|---|
| `defineMainRPC` / `defineViewRPC` / `AppRPCSchema` | Beta | 0.1.0 |
| `defineRemoteApi` / `TransportAdapter` | Beta | 0.1.0 |
| `createDialogBunRequests` / `createShellBunRequests` | Beta | 0.1.0 |
| `buildMenuTemplate` / `applyApplicationMenuFromFile` | Beta | 0.1.0 |
| `ActionDescriptor` / `ActionRegistry` | Beta | 0.1.0 |
| `ChildProcessLifecycle` | Beta | 0.1.0 |
| `setupMainAppKit` / `setupViewAppKit` | Experimental | 0.1.0 |
| `PluginHost` / reference plugins | Experimental | 0.1.0 |
| `create-electrobun-rpc-app` | Experimental | 0.1.0 |
| Optional adapter packages | Beta | 0.1.0 |

**Removed** (electron-message-bridge): `defineIpcEvents`, `exposeApiToRenderer`, `./preload` — not applicable to this tree.

---

## Promotion criteria

### Experimental → Beta

- JSDoc on public API.
- Coverage ≥ 80%.
- At least one validated real-world use.

### Beta → Stable

- Stable for two minor releases.
- Docs: quickstart, architecture, migration, patterns.
- Security review for boundary/RPC surfaces.

### Stable → LTS

- Major release + maintainer commitment per [lts-policy.md](./lts-policy.md).
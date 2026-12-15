# Compatibility policy

## Current release line (0.1.x preview)

| Requirement | Version |
|---|---|
| **npm package** | `@ozymandros/electrobun-message-bridge` |
| **Electrobun** (peer) | `>= 2.0.0` |
| **TypeScript** | `>= 5.4` |
| **Bun** | Recommended for main bundle (per Electrobun docs) |

Runtime types resolve from the Electrobun Hutch devkit (`electrobun/main`, `electrobun/view`). The npm `electrobun` package is primarily the CLI; apps use `electrobun dev` / `electrobun build`.

---

## Breaking change from electron-message-bridge

`@ozymandros/electron-message-bridge` is **not** continued in this repository.

| | electron-message-bridge | electrobun-message-bridge |
|---|---|---|
| Runtime | Electron | Electrobun |
| Bridge | `ipcMain` / preload / `contextBridge` | Electrobun typed RPC |
| Entry | `./preload` | `./view` |
| Main API | `defineIpcApi`, `defineIpcEvents` | `defineMainRPC`, `defineRemoteApi` (transports) |

Migration guide: [migration.md](./migration.md).

---

## Semantic versioning (target)

While on `0.1.x`:

- **Patch:** bug fixes, docs, internal refactors.
- **Minor:** additive APIs; breaking changes avoided when possible.
- **Major (1.0):** stable API per [CHARTER.md](./CHARTER.md) and [maturity model](./governance/maturity-model.md).

Adapter packages (`*-adapter-*`) version independently but should declare a compatible peer range on the core package.

---

## Optional packages

| Package | Purpose |
|---|---|
| `@ozymandros/electrobun-message-bridge-adapter-stdio` | NDJSON stdio transport |
| `@ozymandros/electrobun-message-bridge-adapter-named-pipe` | Named pipe / socket |
| `@ozymandros/electrobun-message-bridge-adapter-grpc` | gRPC (`electrobunbridge.Bridge`) |
| `@ozymandros/electrobun-message-bridge-adapter-assemblyscript` | WASM / AssemblyScript |
| `@ozymandros/electrobun-message-bridge-plugin-speech-whisper` | **Legacy Electron only** — not supported on Electrobun 0.1 |
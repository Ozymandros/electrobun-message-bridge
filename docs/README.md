# Documentation index

**Repository:** [Ozymandros/electrobun-message-bridge](https://github.com/Ozymandros/electrobun-message-bridge)  
**Package:** `@ozymandros/electrobun-message-bridge` (Electrobun only)

## Getting started

| Doc | Description |
|---|---|
| [quickstart.md](./quickstart.md) | Install, shared schema, bun + webview wiring |
| [migration.md](./migration.md) | From `@ozymandros/electron-message-bridge` / Electron IPC |
| [COMPATIBILITY.md](./COMPATIBILITY.md) | Versions, peers, optional packages |

## Design

| Doc | Description |
|---|---|
| [architecture.md](./architecture.md) | Process model, RPC flow, entry points, layers |
| [CHARTER.md](./CHARTER.md) | Mission, scope, governance summary |
| [patterns.md](./patterns.md) | Recommended Electrobun patterns |
| [adr/](./adr/) | Architecture decision records |

## Operations

| Doc | Description |
|---|---|
| [security.md](./security.md) | Trust boundaries, validation, transports |
| [performance.md](./performance.md) | Benchmarks and app tuning |
| [troubleshooting.md](./troubleshooting.md) | Common failures |
| [docker-integration.md](./docker-integration.md) | Mock backend for integration tests |
| [launch-checklist.md](./launch-checklist.md) | Pre-1.0 release checklist |

## Governance

| Doc | Description |
|---|---|
| [governance/maturity-model.md](./governance/maturity-model.md) | Module stability stages |
| [governance/lts-policy.md](./governance/lts-policy.md) | Long-term support |

## Code references

- Example app: [`../examples/basic/`](../examples/basic/)
- Scaffold: [`../packages/create-electrobun-rpc-app/`](../packages/create-electrobun-rpc-app/)
# Performance Guide

Optimizing `@ozymandros/electrobun-message-bridge` in **Electrobun** production apps. Library overhead is small compared to handler work and Electrobun's own RPC round-trip.

---

## Performance model

| Area | Cost | Notes |
|---|---|---|
| `defineMainRPC` / handler registration | One-time at startup | Maps handlers onto Electrobun RPC |
| `defineRemoteApi` registration | One-time per transport | Mock transport benchmarks in `benchmarks/ipc.bench.ts` |
| Per-request overhead | Small | Dominated by handler + Electrobun/webview IPC |
| Plugin lifecycle | One-time | Scales with plugin count |
| Push `messages` | Per event | Prefer messages over polling for high-frequency updates |

---

## CI budgets

`vitest bench` runs `benchmarks/ipc.bench.ts` (remote API + `PluginHost`). Typical targets:

| Benchmark | Budget (order of magnitude) |
|---|---|
| Register 10 `defineRemoteApi` handlers | < 1 ms |
| Single handler invocation (mock transport) | < 0.01 ms |
| PluginHost init→dispose (5 no-op plugins) | < 5 ms |

Regressions should be investigated before release; exact numbers depend on CI hardware.

---

## Running benchmarks

```bash
pnpm vitest bench
pnpm vitest bench benchmarks/ipc.bench.ts
```

---

## Application optimizations

### Batch work in one request

```ts
// Prefer one request with an array
handlers: {
  requests: {
    getUsers: async ({ ids }: { ids: string[] }) => Promise.all(ids.map(loadUser)),
  },
},
```

### Use schema `messages` for streams

For progress, metrics, or logs, push from bun with `rpc.send.*` instead of polling `rpc.request.getProgress` in a loop.

### Keep payloads JSON-sized

Large nested objects cost serialization. For big binary data, use files on disk, shared paths via safe APIs, or a dedicated transport — not giant RPC payloads.

### Lazy handler bodies

```ts
handlers: {
  requests: {
    heavy: async (params) => {
      const { run } = await import('./heavy.js');
      return run(params);
    },
  },
},
```

Defers parsing heavy modules until first use.

### Child processes

Use `ChildProcessLifecycle.readyCheck` so windows are not created until workers are ready — avoids failed RPC storms at startup.

### Plugins

- Keep `init` / `start` fast; defer I/O inside plugins.
- Set `DiagnosticsPlugin` `logIntervalMs` to `0` in production if you do not need periodic logging.
- Call `PluginHost.stop()` / `dispose()` on shutdown.

---

## Profiling

- **Bun main:** Bun/Node profiling (`--inspect`, CPU profilers) on the main bundle.
- **Webview:** Browser devtools performance tab for UI thread.
- **RPC counts:** `DiagnosticsPlugin.getSnapshot()` during development.

Electrobun-specific tracing evolves with the upstream SDK; refer to [electrobun.dev](https://electrobun.dev) for current guidance.
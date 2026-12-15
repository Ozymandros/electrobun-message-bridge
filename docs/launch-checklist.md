# Launch Checklist — Framework Preview

Complete before promoting from `0.x` preview to stable `1.0`.

---

## Quality gates

- [ ] All CI checks green on `main` for 5 consecutive days.
- [ ] Test coverage ≥ 80% on lines, branches, and functions.
- [ ] Zero open P0 bugs.
- [ ] `pnpm audit --audit-level high` passes (or documented exceptions).
- [ ] Benchmarks in `benchmarks/ipc.bench.ts` within budget.

## API stabilization

- [ ] **Beta** APIs have `@beta` JSDoc and notes in CHANGELOG.
- [ ] **Experimental** APIs have `@experimental` JSDoc.
- [ ] `AppRPCSchema` + `defineMainRPC` / `defineViewRPC` verified in `tests/types.test-d.ts` and `tests/rpc-main.test.ts` / `tests/view.test.ts`.
- [ ] `RemoteApiHandle.dispose()` idempotency tested.
- [ ] `tests/api-surface.test.ts` matches `package.json` exports.

## Documentation

- [ ] `docs/quickstart.md` — tested against `examples/basic` and scaffold.
- [ ] `docs/architecture.md` — process model and entry-point table accurate.
- [ ] `docs/patterns.md` — Electrobun patterns verified.
- [ ] `docs/security.md` — reviewed.
- [ ] `docs/performance.md` — aligned with benchmarks.
- [ ] `docs/migration.md` — electron → Electrobun mapping reviewed.
- [ ] `docs/troubleshooting.md` — matches current errors and exports.
- [ ] `README.md` — install, quickstart, entry points.
- [ ] `CHANGELOG.md` — complete for 0.x.

## Plugin system

- [ ] `PluginHost` conflict detection with multiple reference plugins.
- [ ] `WindowStatePlugin` on macOS, Windows, Linux.
- [ ] `DiagnosticsPlugin` timer `unref()` behavior.
- [ ] `UpdaterPlugin` with injectable `UpdaterEngine` / Electrobun `Updater`.

## Scaffolding CLI

- [ ] `create-electrobun-rpc-app my-app --template minimal` — install, build, test.
- [ ] `create-electrobun-rpc-app my-app --template full` — install, build, test.
- [ ] `--yes` non-interactive mode in CI.

## Release readiness

- [ ] Version bump and CHANGELOG `## [1.0.0]`.
- [ ] Tag `v1.0.0`.
- [ ] `pnpm publish --provenance --dry-run` succeeds.
- [ ] GitHub Release with notes.

## Governance

- [ ] `CONTRIBUTING.md` accurate.
- [ ] `docs/COMPATIBILITY.md` and governance docs updated for 1.0.
- [ ] Issue templates exercised.

## Post-launch

- [ ] Announce in Electrobun community channels and GitHub Discussions.
- [ ] Monitor issues for 2 weeks; schedule patch review at 4 weeks.
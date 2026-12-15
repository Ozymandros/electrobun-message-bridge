/**
 * Unit tests for the scaffold core logic.
 *
 * Tests run in a temporary directory created per-test and cleaned up after.
 */

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { scaffold } from '../src/scaffold.js';
import { TEMPLATES } from '../src/templates.js';

let tmpDir: string;

beforeEach(() => {
  tmpDir = mkdtempSync(join(tmpdir(), 'create-electrobun-rpc-app-test-'));
});

afterEach(() => {
  rmSync(tmpDir, { recursive: true, force: true });
});

// ─── Minimal template ─────────────────────────────────────────────────────────

describe('scaffold: minimal template', () => {
  it('creates output directory with expected files', async () => {
    const outputDir = join(tmpDir, 'my-app');
    const result = await scaffold({
      outputDir,
      template: TEMPLATES.minimal,
      projectName: 'my-app',
    });

    expect(result.outputDir).toBe(outputDir);
    expect(existsSync(outputDir)).toBe(true);

    for (const f of result.files) {
      expect(existsSync(join(outputDir, f)), `${f} should exist`).toBe(true);
    }
  });

  it('generates valid package.json with correct name', async () => {
    const outputDir = join(tmpDir, 'my-minimal');
    await scaffold({
      outputDir,
      template: TEMPLATES.minimal,
      projectName: 'my-minimal',
    });

    const pkg = JSON.parse(readFileSync(join(outputDir, 'package.json'), 'utf-8'));
    expect(pkg.name).toBe('my-minimal');
    expect(pkg.dependencies?.['@ozymandros/electrobun-message-bridge']).toBeDefined();
    expect(pkg.scripts?.test).toBeDefined();
    expect(pkg.scripts?.build).toBeDefined();
  });

  it('generates tsconfig.json with strict mode', async () => {
    const outputDir = join(tmpDir, 'my-strict');
    await scaffold({
      outputDir,
      template: TEMPLATES.minimal,
      projectName: 'my-strict',
    });

    const tsconfig = JSON.parse(readFileSync(join(outputDir, 'tsconfig.json'), 'utf-8'));
    expect(tsconfig.compilerOptions.strict).toBe(true);
  });

  it('generates README.md with project name', async () => {
    const outputDir = join(tmpDir, 'readme-test');
    await scaffold({
      outputDir,
      template: TEMPLATES.minimal,
      projectName: 'readme-test',
    });

    const readme = readFileSync(join(outputDir, 'README.md'), 'utf-8');
    expect(readme).toContain('readme-test');
    expect(readme).toContain('Minimal');
  });

  it('creates shared RPC schema and bun entry', async () => {
    const outputDir = join(tmpDir, 'rpc-test');
    await scaffold({
      outputDir,
      template: TEMPLATES.minimal,
      projectName: 'rpc-test',
    });

    const schema = readFileSync(join(outputDir, 'src', 'common', 'rpc.ts'), 'utf-8');
    const bunEntry = readFileSync(join(outputDir, 'src', 'bun', 'index.ts'), 'utf-8');
    expect(schema).toContain('AppRPCSchema');
    expect(bunEntry).toContain('defineMainRPC');
    expect(bunEntry).toContain('@ozymandros/electrobun-message-bridge');
  });

  it('creates view entry and electrobun config', async () => {
    const outputDir = join(tmpDir, 'view-test');
    await scaffold({
      outputDir,
      template: TEMPLATES.minimal,
      projectName: 'view-test',
    });

    const view = readFileSync(join(outputDir, 'views', 'main', 'index.ts'), 'utf-8');
    const config = readFileSync(join(outputDir, 'electrobun.config.ts'), 'utf-8');
    expect(view).toContain('setupViewAppKit');
    expect(config).toContain('ElectrobunConfig');
  });
});

// ─── Full template ────────────────────────────────────────────────────────────

describe('scaffold: full template', () => {
  it('includes lifecycle, plugins, and menu.yaml sources', async () => {
    const outputDir = join(tmpDir, 'my-full-app');
    const result = await scaffold({
      outputDir,
      template: TEMPLATES.full,
      projectName: 'my-full-app',
    });

    const fileNames = result.files;
    expect(fileNames.some(f => f.includes('lifecycle'))).toBe(true);
    expect(fileNames.some(f => f.includes('plugins'))).toBe(true);
    expect(fileNames.some(f => f.includes('menu.yaml'))).toBe(true);
  });

  it('lifecycle.ts uses ChildProcessLifecycle', async () => {
    const outputDir = join(tmpDir, 'full-lc');
    await scaffold({
      outputDir,
      template: TEMPLATES.full,
      projectName: 'full-lc',
    });

    const lc = readFileSync(join(outputDir, 'src', 'lifecycle.ts'), 'utf-8');
    expect(lc).toContain('ChildProcessLifecycle');
    expect(lc).toContain('@ozymandros/electrobun-message-bridge/lifecycle');
  });

  it('plugins.ts uses PluginHost', async () => {
    const outputDir = join(tmpDir, 'full-plugins');
    await scaffold({
      outputDir,
      template: TEMPLATES.full,
      projectName: 'full-plugins',
    });

    const plugins = readFileSync(join(outputDir, 'src', 'plugins.ts'), 'utf-8');
    expect(plugins).toContain('PluginHost');
    expect(plugins).toContain('DiagnosticsPlugin');
  });
});

// ─── Error handling ───────────────────────────────────────────────────────────

describe('scaffold: error handling', () => {
  it('throws when output directory already exists and is non-empty', async () => {
    const outputDir = join(tmpDir, 'existing');
    // First scaffold creates the dir
    await scaffold({
      outputDir,
      template: TEMPLATES.minimal,
      projectName: 'existing',
    });

    // Second scaffold into the same non-empty dir should throw
    await expect(
      scaffold({ outputDir, template: TEMPLATES.minimal, projectName: 'existing' }),
    ).rejects.toThrow('already exists and is not empty');
  });

  it('allows scaffolding into a pre-existing empty directory', async () => {
    const { mkdirSync } = await import('node:fs');
    const outputDir = join(tmpDir, 'empty-dir');
    mkdirSync(outputDir, { recursive: true });

    // Should succeed: dir exists but is empty
    await expect(
      scaffold({ outputDir, template: TEMPLATES.minimal, projectName: 'empty-dir' }),
    ).resolves.toBeDefined();
  });
});

// ─── Templates catalog ────────────────────────────────────────────────────────

describe('templates catalog', () => {
  it('minimal template does not include lifecycle/plugins', () => {
    expect(TEMPLATES.minimal.modules.lifecycle).toBe(false);
    expect(TEMPLATES.minimal.modules.plugins).toBe(false);
  });

  it('full template includes all modules', () => {
    expect(TEMPLATES.full.modules.menus).toBe(true);
    expect(TEMPLATES.full.modules.lifecycle).toBe(true);
    expect(TEMPLATES.full.modules.plugins).toBe(true);
  });
});

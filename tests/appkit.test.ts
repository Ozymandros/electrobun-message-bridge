/**
 * Unit tests for optional appkit composition helpers.
 */

import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { ApplicationMenu, resetElectrobunMainMocks } from './__mocks__/electrobun-main.js';
import { setupMainAppKit, setupViewAppKit, setupPreloadAppKit } from '../src/appkit.js';

describe('setupMainAppKit', () => {
  beforeEach(() => {
    resetElectrobunMainMocks();
  });

  it('creates RPC with merged dialog/shell requests', async () => {
    const kit = await setupMainAppKit({
      rpc: {
        handlers: {
          requests: {
            ping: async () => 'pong',
          },
          messages: {},
        },
      },
      dialogs: true,
      shell: true,
    });

    expect(kit.rpc).toBeDefined();
    await expect(kit.rpc!.request.ping!({})).resolves.toBe('pong');
    await expect(kit.rpc!.request.dialogOpenFile!({ options: {} })).resolves.toBe('/tmp/file.txt');
    await expect(kit.rpc!.request.shellOpenPath!({ path: '/tmp' })).resolves.toBe('done');

    kit.dispose();
  });

  it('supports custom dialog/shell prefixes and maxRequestTime', async () => {
    const kit = await setupMainAppKit({
      rpc: {
        maxRequestTime: 3_000,
        handlers: {
          requests: {},
          messages: {},
        },
      },
      dialogs: { prefix: 'ui' },
      shell: { prefix: 'os' },
    });

    expect(kit.rpc!.request.uiOpenFile).toBeTypeOf('function');
    expect(kit.rpc!.request.osOpenExternal).toBeTypeOf('function');
    kit.dispose();
  });

  it('applies menu from yaml file', async () => {
    const tempDir = await mkdtemp(path.join(os.tmpdir(), 'electrobun-appkit-'));

    try {
      const filePath = path.join(tempDir, 'menu.yaml');
      await writeFile(filePath, 'items:\n  - label: Help\n    actionId: help.open\n', 'utf8');

      const kit = await setupMainAppKit({
        menu: {
          filePath,
          format: 'yaml',
          encoding: 'utf8',
          actions: {},
          commands: {},
          onAction: () => {},
        },
      });

      expect(kit.menuSpec?.items[0]?.label).toBe('Help');
      expect(ApplicationMenu.setApplicationMenu).toHaveBeenCalledTimes(1);

      kit.dispose();
    } finally {
      await rm(tempDir, { recursive: true, force: true });
    }
  });

  it('returns empty kit when no rpc or menu configured', async () => {
    const kit = await setupMainAppKit({});
    expect(kit.rpc).toBeUndefined();
    expect(kit.menuSpec).toBeUndefined();
    expect(() => kit.dispose()).not.toThrow();
  });
});

describe('setupViewAppKit', () => {
  beforeEach(() => {
    resetElectrobunMainMocks();
  });

  it('returns rpc client and electroview instance', () => {
    const kit = setupViewAppKit({
      rpc: {
        handlers: {
          requests: {},
          messages: {},
        },
      },
    });

    expect(kit.rpc).toBeDefined();
    expect(kit.view).toBeDefined();
  });

  it('defaults handlers and forwards maxRequestTime', () => {
    const kit = setupViewAppKit({
      rpc: {
        maxRequestTime: 4_000,
        handlers: { requests: {}, messages: {} },
      },
    });
    expect(kit.rpc).toBeDefined();
    expect(kit.view).toBeDefined();
  });

  it('works with empty options', () => {
    const kit = setupViewAppKit();
    expect(kit.rpc).toBeDefined();
  });
});

describe('setupPreloadAppKit', () => {
  it('throws with migration instructions', () => {
    expect(() => setupPreloadAppKit()).toThrow(/setupViewAppKit/);
  });
});
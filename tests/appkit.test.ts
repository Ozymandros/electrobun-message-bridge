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

  it('applies menu from yaml file', async () => {
    const tempDir = await mkdtemp(path.join(os.tmpdir(), 'electrobun-appkit-'));

    try {
      const filePath = path.join(tempDir, 'menu.yaml');
      await writeFile(filePath, 'items:\n  - label: Help\n    actionId: help.open\n', 'utf8');

      const kit = await setupMainAppKit({
        menu: {
          filePath,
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
});

describe('setupPreloadAppKit', () => {
  it('throws with migration instructions', () => {
    expect(() => setupPreloadAppKit()).toThrow(/setupViewAppKit/);
  });
});
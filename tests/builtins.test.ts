/**
 * Unit tests for built-in dialog/shell RPC request fragments.
 */

import { beforeEach, describe, expect, it } from 'vitest';
import { Utils, resetElectrobunMainMocks } from './__mocks__/electrobun-main.js';
import { createDialogBunRequests, createShellBunRequests } from '../src/integrations.js';

beforeEach(() => {
  resetElectrobunMainMocks();
});

describe('createDialogBunRequests', () => {
  it('open-file returns first path or null', async () => {
    const requests = createDialogBunRequests('dialog');
    const selected = await requests.dialogOpenFile!({
      options: { title: 'Pick file' },
    } as { options?: Record<string, unknown> });

    expect(Utils.showOpenDialog).toHaveBeenCalledWith({ title: 'Pick file', properties: ['openFile'] });
    expect(selected).toBe('/tmp/file.txt');
  });

  it('message-box validates payload', async () => {
    const requests = createDialogBunRequests('dialog');
    await expect(requests.dialogMessageBox!({ options: { message: 'hi' } as never })).resolves.toBe(0);
    await expect(requests.dialogMessageBox!({ options: {} as never })).rejects.toThrow(/message/);
  });
});

describe('createShellBunRequests', () => {
  it('forwards openExternal and openPath', async () => {
    const requests = createShellBunRequests('shell');
    await requests.shellOpenExternal!({ url: 'https://example.com' });
    await requests.shellOpenPath!({ path: 'C:/tmp' });

    expect(Utils.openExternal).toHaveBeenCalledWith('https://example.com');
    expect(Utils.openPath).toHaveBeenCalledWith('C:/tmp');
  });
});
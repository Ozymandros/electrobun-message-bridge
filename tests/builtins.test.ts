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

  it('open-file returns null when canceled or empty paths', async () => {
    const requests = createDialogBunRequests();
    Utils.showOpenDialog.mockResolvedValueOnce({ canceled: true, filePaths: [] });
    await expect(requests.dialogOpenFile!({ options: {} })).resolves.toBeNull();

    Utils.showOpenDialog.mockResolvedValueOnce({ canceled: false, filePaths: [] });
    await expect(requests.dialogOpenFile!({})).resolves.toBeNull();
  });

  it('open-directory and save-file cover success and cancel paths', async () => {
    const requests = createDialogBunRequests('dlg');

    await expect(requests.dlgOpenDirectory!({ options: { title: 'Dir' } })).resolves.toBe('/tmp/file.txt');
    expect(Utils.showOpenDialog).toHaveBeenCalledWith({ title: 'Dir', properties: ['openDirectory'] });

    Utils.showOpenDialog.mockResolvedValueOnce({ canceled: true, filePaths: ['/x'] });
    await expect(requests.dlgOpenDirectory!({})).resolves.toBeNull();

    await expect(requests.dlgSaveFile!({ options: { title: 'Save' } })).resolves.toBe('/tmp/save.txt');
    expect(Utils.showSaveDialog).toHaveBeenCalledWith({ title: 'Save' });

    Utils.showSaveDialog.mockResolvedValueOnce({ canceled: true });
    await expect(requests.dlgSaveFile!({})).resolves.toBeNull();

    Utils.showSaveDialog.mockResolvedValueOnce({ canceled: false });
    await expect(requests.dlgSaveFile!({ options: undefined })).resolves.toBeNull();
  });

  it('message-box validates payload', async () => {
    const requests = createDialogBunRequests('dialog');
    await expect(requests.dialogMessageBox!({ options: { message: 'hi' } as never })).resolves.toBe(0);
    await expect(requests.dialogMessageBox!({ options: {} as never })).rejects.toThrow(/message/);
    await expect(requests.dialogMessageBox!({} as never)).rejects.toThrow(/message/);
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
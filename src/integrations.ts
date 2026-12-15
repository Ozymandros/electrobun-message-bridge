/**
 * @module integrations
 *
 * Optional Electrobun dialog/shell helpers as composable `bun.requests` fragments.
 */

import { Utils } from 'electrobun/main';

export interface DialogBunRequests {
  openFile: (params: { options?: Record<string, unknown> }) => Promise<string | null>;
  openDirectory: (params: { options?: Record<string, unknown> }) => Promise<string | null>;
  saveFile: (params: { options?: Record<string, unknown> }) => Promise<string | null>;
  messageBox: (params: { options: { message: string } & Record<string, unknown> }) => Promise<number>;
}

export interface ShellBunRequests {
  openExternal: (params: { url: string }) => Promise<void>;
  openPath: (params: { path: string }) => Promise<string>;
}

/**
 * Returns `bun.requests` handlers for standard file/directory/save/message dialogs.
 */
export function createDialogBunRequests(prefix = 'dialog'): Record<
  string,
  (params: unknown) => Promise<unknown>
> {
  return {
    [`${prefix}OpenFile`]: async (params: unknown) => {
      const { options } = params as { options?: Record<string, unknown> };
      const result = await Utils.showOpenDialog({
        ...(options ?? {}),
        properties: ['openFile'],
      });
      return result.canceled ? null : (result.filePaths[0] ?? null);
    },
    [`${prefix}OpenDirectory`]: async (params: unknown) => {
      const { options } = params as { options?: Record<string, unknown> };
      const result = await Utils.showOpenDialog({
        ...(options ?? {}),
        properties: ['openDirectory'],
      });
      return result.canceled ? null : (result.filePaths[0] ?? null);
    },
    [`${prefix}SaveFile`]: async (params: unknown) => {
      const { options } = params as { options?: Record<string, unknown> };
      const result = await Utils.showSaveDialog(options ?? {});
      return result.canceled ? null : (result.filePath ?? null);
    },
    [`${prefix}MessageBox`]: async (params: unknown) => {
      const { options } = params as { options: { message: string } & Record<string, unknown> };
      if (typeof options?.message !== 'string') {
        throw new TypeError(
          '[@ozymandros/electrobun-message-bridge] messageBox requires options.message string.',
        );
      }
      const result = await Utils.showMessageBox(options);
      return result.response;
    },
  };
}

/**
 * Returns `bun.requests` handlers for shell open helpers.
 */
export function createShellBunRequests(prefix = 'shell'): Record<
  string,
  (params: unknown) => Promise<unknown>
> {
  return {
    [`${prefix}OpenExternal`]: async (params: unknown) => {
      const { url } = params as { url: string };
      await Utils.openExternal(url);
    },
    [`${prefix}OpenPath`]: async (params: unknown) => {
      const { path } = params as { path: string };
      return Utils.openPath(path);
    },
  };
}
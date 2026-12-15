/**
 * Vitest mock for `electrobun/main`.
 */

import { vi } from 'vitest';

export type RPCClient = {
  request: Record<string, (params: unknown, opts?: { maxRequestTime?: number }) => Promise<unknown>>;
  send: Record<string, (params: unknown) => void>;
  addMessageListener?: (channel: string, cb: (params: unknown) => void) => () => void;
  _handlers?: {
    requests: Record<string, (params: unknown) => unknown | Promise<unknown>>;
    messages: Record<string, (params: unknown) => void>;
  };
};

const menuClickListeners: Array<(event: { data: { action: string } }) => void> = [];
let lastMenu: unknown[] = [];

export function resetElectrobunMainMocks(): void {
  menuClickListeners.length = 0;
  lastMenu = [];
}

export const ApplicationMenu = {
  setApplicationMenu: vi.fn((items: unknown[]) => {
    lastMenu = items;
  }),
  on: vi.fn((event: string, handler: (event: { data: { action: string } }) => void) => {
    if (event === 'menu-clicked') menuClickListeners.push(handler);
  }),
  __getLastMenu: () => lastMenu,
  __emitMenuAction: (action: string) => {
    for (const listener of menuClickListeners) {
      listener({ data: { action } });
    }
  },
};

export const Utils = {
  showOpenDialog: vi.fn(async () => ({ canceled: false, filePaths: ['/tmp/file.txt'] })),
  showSaveDialog: vi.fn(
    async (): Promise<{ canceled: boolean; filePath?: string }> => ({
      canceled: false,
      filePath: '/tmp/save.txt',
    }),
  ),
  showMessageBox: vi.fn(async () => ({ response: 0 })),
  openExternal: vi.fn(async () => undefined),
  openPath: vi.fn(async () => 'done'),
};

export const Paths = {
  get: vi.fn((name: string) => `/mock/${name}`),
};

export const Updater = {
  getLocalInfo: vi.fn(async () => ({ version: '1.0.0', channel: 'stable' })),
  checkForUpdate: vi.fn(async () => ({ updateAvailable: false })),
  downloadUpdate: vi.fn(async () => undefined),
  updateInfo: vi.fn(() => ({ updateReady: false })),
  applyUpdate: vi.fn(async () => undefined),
  on: vi.fn(),
  removeListener: vi.fn(),
};

export const defineRPCImpl = (options: {
  handlers: {
    requests: Record<string, (params: unknown) => unknown | Promise<unknown>>;
    messages: Record<string, (params: unknown) => void>;
  };
}): RPCClient => {
  const requestHandlers = options.handlers.requests ?? {};
  const messageHandlers = options.handlers.messages ?? {};

    const request = Object.fromEntries(
      Object.keys(requestHandlers).map((key) => [
        key,
        (params: unknown) => Promise.resolve(requestHandlers[key]!(params)),
      ]),
    );

    const send = Object.fromEntries(
      Object.keys(messageHandlers).map((key) => [
        key,
        (params: unknown) => {
          messageHandlers[key]!(params);
        },
      ]),
    );

    const rpc: RPCClient = {
      request,
      send,
      _handlers: { requests: requestHandlers, messages: messageHandlers },
    };

  return rpc;
};

export class BrowserView {
  static defineRPC = vi.fn(defineRPCImpl);
}

export class BrowserWindow {
  private listeners = new Map<string, Set<() => void>>();
  bounds = { x: 0, y: 0, width: 800, height: 600 };
  maximized = false;

  getBounds() {
    return { ...this.bounds };
  }

  isMaximized() {
    return this.maximized;
  }

  on(event: string, listener: () => void): void {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event)!.add(listener);
  }

  removeListener(event: string, listener: () => void): void {
    this.listeners.get(event)?.delete(listener);
  }

  __emit(event: string): void {
    for (const listener of this.listeners.get(event) ?? []) {
      listener();
    }
  }
}
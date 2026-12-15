/**
 * Minimal Electrobun SDK surface for typechecking this library.
 * At runtime, consumers resolve `electrobun/main` and `electrobun/view` from the Hutch devkit.
 */

declare module 'electrobun/view' {
  export type RPCSchema<
    T extends {
      requests: Record<string, { params: unknown; response: unknown }>;
      messages: Record<string, unknown>;
    },
  > = T;

  export interface ElectroviewRPCOptions {
    maxRequestTime?: number;
    handlers: {
      requests: Record<string, (params: unknown) => unknown | Promise<unknown>>;
      messages: Record<string, (params: unknown) => void>;
    };
  }

  export interface RPCClient {
    request: Record<string, (params: unknown, opts?: { maxRequestTime?: number }) => Promise<unknown>>;
    send: Record<string, (params: unknown) => void>;
    addMessageListener?: (channel: string, cb: (params: unknown) => void) => () => void;
  }

  export class Electroview {
    constructor(options?: { rpc?: RPCClient });
    static defineRPC<TSchema>(options: ElectroviewRPCOptions<TSchema>): RPCClient;
  }

  export type { RPCSchema as ViewRPCSchema };
}

declare module 'electrobun/main' {
  import type { RPCClient } from 'electrobun/view';

  export type RPCSchema<
    T extends {
      requests: Record<string, { params: unknown; response: unknown }>;
      messages: Record<string, unknown>;
    },
  > = T;

  export interface BrowserViewRPCOptions {
    maxRequestTime?: number;
    handlers: {
      requests: Record<string, (params: unknown) => unknown | Promise<unknown>>;
      messages: Record<string, (params: unknown) => void>;
    };
  }

  export class BrowserView {
    static defineRPC<TSchema>(options: BrowserViewRPCOptions<TSchema>): RPCClient;
  }

  export interface ApplicationMenuItem {
    type?: 'normal' | 'separator' | 'submenu';
    label?: string;
    role?: string;
    action?: string;
    enabled?: boolean;
    checked?: boolean;
    hidden?: boolean;
    accelerator?: string;
    submenu?: ApplicationMenuItem[];
  }

  export class ApplicationMenu {
    static setApplicationMenu(items: ApplicationMenuItem[]): void;
    static on?(event: 'menu-clicked', handler: (event: { data: { action: string } }) => void): void;
  }

  export interface OpenDialogResult {
    canceled: boolean;
    filePaths: string[];
  }

  export interface SaveDialogResult {
    canceled: boolean;
    filePath?: string;
  }

  export interface MessageBoxResult {
    response: number;
  }

  export class Utils {
    static showOpenDialog(options?: Record<string, unknown>): Promise<OpenDialogResult>;
    static showSaveDialog(options?: Record<string, unknown>): Promise<SaveDialogResult>;
    static showMessageBox(options: Record<string, unknown>): Promise<MessageBoxResult>;
    static openExternal(url: string): Promise<void>;
    static openPath(path: string): Promise<string>;
  }

  export class Paths {
    static get(name: string): string;
  }

  export interface UpdateCheckResult {
    updateAvailable: boolean;
    version?: string;
  }

  export interface UpdateInfoSnapshot {
    updateReady: boolean;
    version?: string;
    error?: string;
  }

  export class Updater {
    static getLocalInfo(): Promise<{ version: string; channel: string }>;
    static checkForUpdate(): Promise<UpdateCheckResult>;
    static downloadUpdate(): Promise<void>;
    static updateInfo(): UpdateInfoSnapshot;
    static applyUpdate(): Promise<void>;
    static on?(event: string, listener: (...args: unknown[]) => void): void;
    static removeListener?(event: string, listener: (...args: unknown[]) => void): void;
  }

  export interface BrowserWindowFrame {
    x?: number;
    y?: number;
    width: number;
    height: number;
  }

  export interface BrowserWindowLike {
    getBounds(): { x: number; y: number; width: number; height: number };
    isMaximized(): boolean;
    on(event: string, listener: () => void): void;
    removeListener(event: string, listener: () => void): void;
  }

  export class BrowserWindow implements BrowserWindowLike {
    constructor(options?: {
      title?: string;
      url?: string;
      frame?: BrowserWindowFrame;
      rpc?: RPCClient;
    });
    getBounds(): { x: number; y: number; width: number; height: number };
    isMaximized(): boolean;
    on(event: string, listener: () => void): void;
    removeListener(event: string, listener: () => void): void;
    readonly webview?: { rpc: RPCClient };
  }
}
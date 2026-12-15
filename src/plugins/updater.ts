/**
 * @module plugins/updater
 *
 * Reference plugin: Electrobun `Updater` integration.
 */

import { Updater } from 'electrobun/main';
import type { Plugin, PluginContext } from '../plugins.js';
import type { RPCClient } from 'electrobun/view';

export interface UpdateInfo {
  version: string;
  releaseNotes?: string | null;
  releaseName?: string | null;
  releaseDate?: string;
  [key: string]: unknown;
}

export interface DownloadProgressInfo {
  bytesPerSecond: number;
  percent: number;
  transferred: number;
  total: number;
}

export interface UpdaterEngine {
  checkForUpdates?(): Promise<{ updateAvailable: boolean; version?: string }>;
  downloadUpdate?(): Promise<void>;
  updateInfo?(): { updateReady: boolean; version?: string; error?: string };
  applyUpdate?(): Promise<void>;
  on?(event: string, listener: (...args: unknown[]) => void): void;
  removeListener?(event: string, listener: (...args: unknown[]) => void): void;
}

export function createElectrobunUpdaterEngine(): UpdaterEngine {
  return Updater as unknown as UpdaterEngine;
}

export interface UpdaterPluginOptions {
  engine?: UpdaterEngine;
  checkIntervalMs?: number;
  onUpdateAvailable?: (info: UpdateInfo) => void;
  onUpdateDownloaded?: (info: UpdateInfo) => void;
  onDownloadProgress?: (progress: DownloadProgressInfo) => void;
  onUpdateNotAvailable?: () => void;
  onError?: (error: Error) => void;
  /** Optional RPC client for `webview.messages.updateAvailable` notifications. */
  notifyRpc?: RPCClient;
  notifyMessage?: string;
}

export interface UpdaterCapabilities {
  updater: true;
}

export class UpdaterPlugin implements Plugin<UpdaterCapabilities> {
  readonly name = 'updater';
  readonly capabilities: UpdaterCapabilities = { updater: true };

  private readonly engine: UpdaterEngine;
  private readonly opts: UpdaterPluginOptions;
  private checkTimer: ReturnType<typeof setInterval> | null = null;
  private ctx: PluginContext | null = null;

  constructor(options: UpdaterPluginOptions = {}) {
    this.opts = options;
    this.engine = options.engine ?? createElectrobunUpdaterEngine();
  }

  init(ctx: PluginContext): void {
    this.ctx = ctx;
    ctx.logger.log('Electrobun updater plugin initialized');
  }

  start(ctx: PluginContext): void {
    if (this.opts.checkIntervalMs && this.opts.checkIntervalMs > 0) {
      this.checkTimer = setInterval(() => {
        void this.check();
      }, this.opts.checkIntervalMs);
      this.checkTimer.unref?.();
    }
    ctx.logger.log('Updater started');
  }

  async stop(ctx: PluginContext): Promise<void> {
    if (this.checkTimer !== null) {
      clearInterval(this.checkTimer);
      this.checkTimer = null;
    }
    ctx.logger.log('Updater stopped');
  }

  dispose(_ctx: PluginContext): void {
    this.ctx = null;
  }

  async check(): Promise<void> {
    try {
      if (typeof this.engine.checkForUpdates !== 'function') {
        this.ctx?.logger.warn('Update engine has no checkForUpdates method');
        return;
      }

      const result = await this.engine.checkForUpdates();
      if (result.updateAvailable) {
        const info: UpdateInfo = { version: result.version ?? 'unknown' };
        this.ctx?.logger.log('Update available:', info.version);
        this.opts.onUpdateAvailable?.(info);

        const message = this.opts.notifyMessage ?? 'updateAvailable';
        if (this.opts.notifyRpc?.send[message]) {
          this.opts.notifyRpc.send[message](info);
        }

        if (typeof this.engine.downloadUpdate === 'function') {
          await this.engine.downloadUpdate();
          const ready = this.engine.updateInfo?.().updateReady;
          if (ready) {
            this.opts.onUpdateDownloaded?.(info);
          }
        }
      } else {
        this.opts.onUpdateNotAvailable?.();
      }
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      this.ctx?.logger.error('Update check failed:', error.message);
      this.opts.onError?.(error);
    }
  }
}
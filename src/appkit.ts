/**
 * @module appkit
 *
 * Optional composition helpers for Electrobun RPC, integrations, and menus.
 */

import { defineMainRPC, type MainRPCOptions } from './rpc-main.js';
import {
  createDialogBunRequests,
  createShellBunRequests,
} from './integrations.js';
import { defineViewRPC, createElectroview, type ViewRPCOptions } from './view.js';
import {
  applyApplicationMenuFromFile,
  type ActionRegistry,
  type DeclarativeMenuSpec,
  type MenuSpecFormat,
  type MenuCommandRegistry,
} from './menus.js';
import type { RPCClient } from 'electrobun/view';

export interface MainAppKitOptions {
  rpc?: MainRPCOptions;
  dialogs?: boolean | { prefix?: string };
  shell?: boolean | { prefix?: string };
  menu?: {
    filePath: string;
    format?: MenuSpecFormat;
    encoding?: BufferEncoding;
    actions?: ActionRegistry;
    commands?: MenuCommandRegistry;
    onAction?: (actionId: string) => void;
  };
}

export interface MainAppKitResult {
  rpc?: RPCClient;
  menuSpec?: DeclarativeMenuSpec;
  dispose(): void;
}

export interface ViewAppKitOptions {
  rpc?: ViewRPCOptions;
}

export interface ViewAppKitResult {
  rpc: RPCClient;
  view: ReturnType<typeof createElectroview>;
}

function isEnabled(option: boolean | object | undefined): boolean {
  return option === true || typeof option === 'object';
}

function mergeRequestHandlers(
  base: Record<string, (params: unknown) => unknown | Promise<unknown>>,
  extra: Record<string, (params: unknown) => unknown | Promise<unknown>>,
): Record<string, (params: unknown) => unknown | Promise<unknown>> {
  return { ...base, ...extra };
}

/**
 * Sets up optional application components in the Bun main process.
 */
export async function setupMainAppKit<TSchema = unknown>(
  options: MainAppKitOptions = {},
): Promise<MainAppKitResult> {
  let requestHandlers = options.rpc?.handlers.requests ?? {};
  const messageHandlers = options.rpc?.handlers.messages ?? {};

  if (isEnabled(options.dialogs)) {
    const prefix = typeof options.dialogs === 'object' ? (options.dialogs.prefix ?? 'dialog') : 'dialog';
    requestHandlers = mergeRequestHandlers(
      requestHandlers,
      createDialogBunRequests(prefix) as Record<string, (params: unknown) => unknown | Promise<unknown>>,
    );
  }

  if (isEnabled(options.shell)) {
    const prefix = typeof options.shell === 'object' ? (options.shell.prefix ?? 'shell') : 'shell';
    requestHandlers = mergeRequestHandlers(
      requestHandlers,
      createShellBunRequests(prefix) as Record<string, (params: unknown) => unknown | Promise<unknown>>,
    );
  }

  const rpc =
    options.rpc !== undefined
      ? defineMainRPC<TSchema>({
          ...(options.rpc.maxRequestTime !== undefined
            ? { maxRequestTime: options.rpc.maxRequestTime }
            : {}),
          handlers: { requests: requestHandlers, messages: messageHandlers },
        })
      : undefined;

  let menuSpec: DeclarativeMenuSpec | undefined;
  if (options.menu) {
    const menuOptions: {
      format?: MenuSpecFormat;
      encoding?: BufferEncoding;
      actions?: ActionRegistry;
      commands?: MenuCommandRegistry;
      onAction?: (actionId: string) => void;
    } = {};

    if (options.menu.format !== undefined) menuOptions.format = options.menu.format;
    if (options.menu.encoding !== undefined) menuOptions.encoding = options.menu.encoding;
    if (options.menu.actions !== undefined) menuOptions.actions = options.menu.actions;
    if (options.menu.commands !== undefined) menuOptions.commands = options.menu.commands;
    if (options.menu.onAction !== undefined) menuOptions.onAction = options.menu.onAction;

    menuSpec = await applyApplicationMenuFromFile(options.menu.filePath, menuOptions);
  }

  const result: MainAppKitResult = {
    dispose(): void {
      /* RPC teardown is owned by Electrobun window lifecycle */
    },
  };

  if (rpc) result.rpc = rpc;
  if (menuSpec) result.menuSpec = menuSpec;

  return result;
}

/**
 * Sets up the webview `Electroview` + RPC client.
 */
export function setupViewAppKit<TSchema = unknown>(
  options: ViewAppKitOptions = {},
): ViewAppKitResult {
  const rpc = defineViewRPC<TSchema>({
    ...(options.rpc?.maxRequestTime !== undefined ? { maxRequestTime: options.rpc.maxRequestTime } : {}),
    handlers: options.rpc?.handlers ?? { requests: {}, messages: {} },
  });
  const view = createElectroview(rpc);
  return { rpc, view };
}

/** @deprecated Use `setupViewAppKit` instead of preload setup. */
export function setupPreloadAppKit(): void {
  throw new Error(
    '[@ozymandros/electrobun-message-bridge] setupPreloadAppKit was removed. Use setupViewAppKit from @ozymandros/electrobun-message-bridge/appkit in your view entry.',
  );
}
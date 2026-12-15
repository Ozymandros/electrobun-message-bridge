/**
 * Lazy-loader shim for `@ozymandros/electrobun-message-bridge-adapter-named-pipe`.
 *
 * Importing this file from the main package does **not** load the adapter
 * package eagerly. Call `loadNamedPipeAdapter()` at runtime to import it.
 * If the package is not installed, an `AdapterMissingError` is thrown.
 *
 * @example
 * ```ts
 * import { loadNamedPipeAdapter } from '@ozymandros/electrobun-message-bridge/adapters/named-pipe';
 *
 * const adapter = await loadNamedPipeAdapter();
 * const transport = adapter.createNamedPipeServerTransport('/tmp/my-app.sock');
 * ```
 */

import { requireAdapter } from './loader.js';
import type * as NamedPipeAdapterModule from '@ozymandros/electrobun-message-bridge-adapter-named-pipe';

// Static type-only re-exports (erased at runtime — no side effects).
export type {
  NamedPipeServerTransport,
  NamedPipeClientTransport,
  NamedPipePlugin,
  NamedPipeServerTransportOptions,
  NamedPipeClientTransportOptions,
  NamedPipeCapabilities,
} from '@ozymandros/electrobun-message-bridge-adapter-named-pipe';

// ─── Lazy loader ──────────────────────────────────────────────────────────────

/**
 * Dynamically import the Named Pipe adapter package.
 *
 * Throws `AdapterMissingError` if `@ozymandros/electrobun-message-bridge-adapter-named-pipe`
 * is not installed in the consuming project.
 *
 * @returns All named exports of the adapter package.
 */
export function loadNamedPipeAdapter(): Promise<typeof NamedPipeAdapterModule> {
  return requireAdapter(
    '@ozymandros/electrobun-message-bridge-adapter-named-pipe',
    () => import('@ozymandros/electrobun-message-bridge-adapter-named-pipe'),
  );
}

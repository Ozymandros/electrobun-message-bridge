/**
 * @ozymandros/electrobun-message-bridge — Bun main process entry point
 *
 * Typed composition helpers for Electrobun RPC (`BrowserView.defineRPC`).
 */

export { defineMainRPC } from './rpc-main.js';
export type { MainRPCOptions, MainRPCClient } from './rpc-main.js';

export { defineRemoteApi } from './remote.js';

export {
  IpcHelperError,
  InvalidPayloadError,
  InvalidBridgePayloadError,
  BridgeTimeoutError,
  MaxRestartsError,
  PluginConflictError,
  ExportMissingError,
  RuntimeMissingError,
  AdapterMissingError,
  TransportError,
  ERR_INVALID_PAYLOAD,
  ERR_INVALID_BRIDGE_PAYLOAD,
  ERR_BRIDGE_TIMEOUT,
  ERR_MAX_RESTARTS,
  ERR_PLUGIN_CONFLICT,
  ERR_EXPORT_MISSING,
  ERR_RUNTIME_MISSING,
  ERR_ADAPTER_MISSING,
  ERR_TRANSPORT_FAILURE,
} from './errors.js';

export type { IpcHelperErrorCode } from './errors.js';

export { negotiate, isNegotiablePlugin, PROTOCOL_VERSION } from './negotiation.js';

export type {
  AdapterManifest,
  CapabilityRequirements,
  NegotiationResult,
  NegotiablePlugin,
} from './negotiation.js';

export {
  isBridgePayload,
  assertBridgePayload,
  withValidation,
  withOutputValidation,
  withBoundary,
} from './boundary.js';

export type {
  JsonPrimitive,
  JsonArray,
  JsonObject,
  JsonValue,
  BridgePayload,
  BridgeSchema,
} from './boundary.js';

export { ChildProcessLifecycle } from './lifecycle.js';

export type {
  ChildProcessLifecycleEvents,
  ChildProcessLifecycleOptions,
  ProcessExitInfo,
} from './lifecycle.js';

export type { TransportAdapter, TransportHandler } from './transport.js';

export type {
  ActionDescriptor,
  ActionRegistry,
  ApiHandlers,
  AsyncFn,
  AppRPCSchema,
  BunRequestParams,
  CommandActionDescriptor,
  EmitActionDescriptor,
  RemoteApiHandle,
  RpcMessageTarget,
  ServiceActionDescriptor,
} from './types.js';
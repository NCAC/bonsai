/**
 * @bonsai/host — the adapters of the host (theory annex B, ADR-36).
 *
 * Each source of the host outside the body of the document is admitted by one
 * adapter (D7). An adapter describes; the base executes what annex B.4
 * reserves to Bonsai.
 *
 * @packageDocumentation
 */

export type {
  TAdapterChannel,
  TAdapterChannelDefinition,
  TAdapterFailure,
  TOperationName,
  TOwnEventName
} from "./adapter/adapter.channel.types";
export { Adapter, AdapterBase, ScopedAdapter } from "./adapter/adapter.class";
export type {
  TAdapterChannelOf,
  TAdapterClass,
  TAdapterDescribeOptions,
  TAdapterHost,
  TAdapterInstance,
  TAdapterParams,
  TAdapterParamsOf,
  TAdapterPartOf,
  TAdapterReference
} from "./adapter/adapter.class";
export type {
  TAdapterDependencies,
  TDependencyToken,
  TNoAdapterDependencies,
  TValidAdapterDependencies
} from "./adapter/adapter.dependencies.types";
export { notification, operation } from "./adapter/adapter.description";
export type {
  TAdapterDescription,
  TAdapterHolds,
  TAdapterReaction,
  TNotificationClassification,
  TNotificationDescription,
  TOperationDescription
} from "./adapter/adapter.description.types";
export { claimHost, type THostClaim } from "./adapter/engine/adapter.host-claims";

// ── Catalogue V1 (annex B.3) ─────────────────────────────────────────────────
export type { TProjectionDependencies, TProjections } from "./adapter/engine/adapter.projections";
export {
  ConnectivityAdapter,
  type TConnectivityChannel,
  type TConnectivityObservation,
  type TConnectivityReading
} from "./connectivity/connectivity.adapter.class";
export { DocumentAdapter, documentProjections } from "./document/document.adapter.class";
export type {
  TDocumentChannel,
  TDocumentObservation,
  TDocumentOperation,
  TDocumentParams,
  TDocumentReading,
  TShortcutDeclaration
} from "./document/document.channel.types";
export type {
  TDocumentProjectionDependencies,
  TDocumentProjections,
  TDocumentProjector,
  TDocumentRelay
} from "./document/document.projections.types";
export {
  EnvironmentAdapter,
  type TEnvironmentChannel,
  type TEnvironmentReading
} from "./environment/environment.adapter.class";
export { HistoryAdapter } from "./history/history.adapter.class";
export type {
  THistoryChannel,
  THistoryObservation,
  THistoryOperation,
  THistoryParams
} from "./history/history.channel.types";
export { LifecycleAdapter } from "./lifecycle/lifecycle.adapter.class";
export type {
  TLifecycleChannel,
  TLifecycleObservation,
  TLifecycleReading,
  TLifecycleSignal
} from "./lifecycle/lifecycle.channel.types";
export { ScrollAdapter, scrollProjections } from "./scroll/scroll.adapter.class";
export type {
  TScrollChannel,
  TScrollPosition,
  TScrollProjections,
  TScrollProjector,
  TScrollReading,
  TScrollRequestResult,
  TScrollRestoration
} from "./scroll/scroll.channel.types";
export { StorageAdapter } from "./storage/storage.adapter.class";
export { LocalStorageAdapter, SessionStorageAdapter } from "./storage/storage.categories";
export type {
  TStorageChannel,
  TStorageEntries,
  TStorageEntryState,
  TStorageObservation,
  TStorageOperation,
  TStorageParams,
  TStorageRead,
  TStorageValue
} from "./storage/storage.channel.types";
export { ViewportAdapter } from "./viewport/viewport.adapter.class";
export type {
  TViewportChannel,
  TViewportParams,
  TViewportPreference,
  TViewportReading,
  TViewportSize
} from "./viewport/viewport.channel.types";

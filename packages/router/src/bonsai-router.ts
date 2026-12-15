/**
 * @bonsai/router — navigation provided by the framework (D15) and the history
 * adapter that projects it onto the host address (D7, annex B).
 *
 * @packageDocumentation
 */

export { RouterFeature } from "./router.feature.class";
export { RouteEntity } from "./router.route-entity.class";
export type { TRouterChannel } from "./router.channel.types";
export { HistoryAdapter } from "./history/router.history-adapter.class";
export type { THistoryAdapterOptions, THistoryObservation } from "./history/router.history-adapter.types";
export { parseLocation, serializeRoute, canonicalLocation } from "./router.location";
export type { TRoute, TNavigationMode } from "./router.location.types";

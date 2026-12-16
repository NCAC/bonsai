/**
 * @bonsai/router — navigation provided by the framework (D15) and the history
 * adapter that projects it onto the host address (D7, annex B).
 *
 * @packageDocumentation
 */

export { HistoryAdapter } from "./history/router.history-adapter.class";
export type {
  THistoryAdapterOptions,
  THistoryObservation
} from "./history/router.history-adapter.types";
export type { TRouterChannel } from "./router.channel.types";
export { RouterFeature } from "./router.feature.class";
export { canonicalLocation, parseLocation, serializeRoute } from "./router.location";
export type { TNavigationMode, TRoute } from "./router.location.types";
export { RouteEntity } from "./router.route-entity.class";

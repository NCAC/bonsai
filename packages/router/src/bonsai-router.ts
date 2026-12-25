/**
 * @bonsai/router — navigation provided by the framework (D15). The history
 * adapter that projects it onto the host address lives in `@bonsai/host`
 * (D7, ADR-36): the interface depends on the domain, never the reverse (A4).
 *
 * @packageDocumentation
 */

export type { TRouterChannel } from "./router.channel.types";
export { RouterFeature } from "./router.feature.class";
export { canonicalLocation, parseLocation, serializeRoute } from "./router.location";
export type { TNavigationMode, TRoute } from "./router.location.types";
export { RouteEntity } from "./router.route-entity.class";

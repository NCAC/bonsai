import {
  Feature,
  type TFeatureCallbacks,
  type TFeatureContext,
  type TFeatureDependencies,
  type TFeatureQueryContext
} from "@bonsai/feature";
import type { TChannelToken } from "@bonsai/kernel";
import type { TRouterChannel } from "./router.channel.types";
import { parseLocation } from "./router.location";
import type { TNavigationMode, TRoute } from "./router.location.types";
import { RouteEntity } from "./router.route-entity.class";

/**
 * RouterFeature — the Feature of navigation provided by the framework (D15).
 *
 * Namespace `router`, reserved (I71): the Application instantiates it when
 * its Manifest activates navigation; it is not declared among the application
 * Features. It owns the navigation state only. The address belongs to the
 * history adapter (D7): this Feature never touches the host.
 *
 * Contract (the one the history adapter projects, B.5):
 *   - Command `router:navigate { location, mode }`
 *   - Event   `router:routeChanged { route, mode }`
 *   - Query   `router:currentRoute`
 *
 * A return or an advance is requested from the history adapter by a View
 * (`history:back`, `history:forward`, A4.b); the adapter then relays the
 * traversal here as `navigate` with the mode `"pop"`, when it is established
 * independent (C.4).
 */
const routerFeatureDependencies = {} as const satisfies TFeatureDependencies;

type TRouterFeatureDependencies = typeof routerFeatureDependencies;

export class RouterFeature
  extends Feature<RouteEntity, TRouterChannel, "router", TRouterFeatureDependencies>
  implements TFeatureCallbacks<TRouterChannel, RouteEntity, TRouterFeatureDependencies>
{
  /** Framework class: may take the reserved namespace `router` (I71). */
  static readonly framework = true;

  static readonly channel: TChannelToken<TRouterChannel, "router"> = {
    namespace: "router",
    events: ["routeChanged"]
  };

  get dependencies() {
    return routerFeatureDependencies;
  }
  protected get Entity() {
    return RouteEntity;
  }

  /**
   * Updates the navigation state, then announces it with the mode of the
   * navigation. The Event goes out even when the route is unchanged: a push
   * to the current address is a request for a new entry (B.5).
   */
  onNavigateCommand(
    payload: { location: string; mode: TNavigationMode },
    context: TFeatureContext<TRouterChannel, RouteEntity, TRouterFeatureDependencies>
  ): void {
    const route = parseLocation(payload.location);
    context.mutate("router:setRoute", (draft) => {
      draft.path = route.path;
      draft.query = route.query;
      draft.hash = route.hash;
    });
    context.emit("routeChanged", { route, mode: payload.mode });
  }

  onCurrentRouteQuery(
    _params: null,
    _context: TFeatureQueryContext<TRouterFeatureDependencies>
  ): TRoute {
    return this.entity.state;
  }
}

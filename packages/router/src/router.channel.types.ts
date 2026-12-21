import type { TNavigationMode, TRoute } from "./router.location.types";

/** Contract of the Channel of the Feature of navigation (B.5). */
export type TRouterChannel = {
  commands: { navigate: { location: string; mode: TNavigationMode } };
  events: { routeChanged: { route: TRoute; mode: TNavigationMode } };
  queries: { currentRoute: { params: null; result: TRoute } };
};

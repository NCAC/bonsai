import { Entity } from "@bonsai/entity";
import type { TRoute } from "./router.location.types";

/** The navigation state: the parsed address (D15). */
export class RouteEntity extends Entity<TRoute, "router:setRoute"> {
  protected defineInitialState(): TRoute {
    return { path: "/", query: {}, hash: "" };
  }
}

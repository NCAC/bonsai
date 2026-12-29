/**
 * @bonsai/router - Version 1.0.0-rc.1
 * Bundled by Bonsai Build System
 * Date: 2026-12-25T19:21:44.784Z
 */
import { Feature } from '@bonsai/feature';
import { BonsaiError } from '@bonsai/error';
import { Entity } from '@bonsai/entity';

/**
 * Locations and routes of the navigation (D15).
 *
 * A location is the address inside the application, written as the host
 * writes it: path, query and fragment (`/products/42?tab=2#top`). A route is
 * its parsed form, kept by the Feature of navigation.
 */
const BASE = "http://bonsai.invalid";
/**
 * Parses a location of the application.
 *
 * @throws when it is not a path of the application (`/…`, not `//host`).
 */
function parseLocation(location) {
    if (typeof location !== "string" || !location.startsWith("/") || location.startsWith("//")) {
        throw new BonsaiError("INVALID_LOCATION", `"${String(location)}" is not a location of the application (expected "/path?query#hash")`);
    }
    const url = new URL(location, BASE);
    const query = {};
    url.searchParams.forEach((value, key) => {
        query[key] = value;
    });
    return { path: url.pathname, query, hash: url.hash };
}
/** Writes a route as a location, in the one canonical form. */
function serializeRoute(route) {
    const search = new URLSearchParams(route.query).toString();
    return `${route.path}${search === "" ? "" : `?${search}`}${route.hash === "" || route.hash === "#" ? "" : route.hash}`;
}
/** Canonical form of a location: parse, then write. Two equal addresses have one form. */
function canonicalLocation(location) {
    return serializeRoute(parseLocation(location));
}

/** The navigation state: the parsed address (D15). */
class RouteEntity extends Entity {
    defineInitialState() {
        return { path: "/", query: {}, hash: "" };
    }
}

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
const routerFeatureDependencies = {};
class RouterFeature extends Feature {
    get dependencies() {
        return routerFeatureDependencies;
    }
    get Entity() {
        return RouteEntity;
    }
    /**
     * Updates the navigation state, then announces it with the mode of the
     * navigation. The Event goes out even when the route is unchanged: a push
     * to the current address is a request for a new entry (B.5).
     */
    onNavigateCommand(payload, context) {
        const route = parseLocation(payload.location);
        context.mutate("router:setRoute", (draft) => {
            draft.path = route.path;
            draft.query = route.query;
            draft.hash = route.hash;
        });
        context.emit("routeChanged", { route, mode: payload.mode });
    }
    onCurrentRouteQuery(_params, _context) {
        return this.entity.state;
    }
}
/** Framework class: may take the reserved namespace `router` (I71). */
RouterFeature.framework = true;
RouterFeature.channel = {
    namespace: "router",
    events: ["routeChanged"]
};

export { RouteEntity, RouterFeature, canonicalLocation, parseLocation, serializeRoute };

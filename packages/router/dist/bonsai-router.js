/**
 * @bonsai/router - Version 0.2.0
 * Bundled by Bonsai Build System
 * Date: 2026-12-22T10:06:38.600Z
 */
import { BonsaiError } from '@bonsai/error';
import { DESCRIBE } from '@bonsai/kernel';
import { Feature } from '@bonsai/feature';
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

class HistoryAdapter {
    /**
     * The only extension point: puts a location, already detached from the
     * host, in the form the application wants (B.4). Applied to every location
     * that is observed or written; it must be a pure function of its argument.
     */
    normalize(location) {
        return location;
    }
    /** @internal Description given to the kernel by the Application. */
    [DESCRIBE](options) {
        const { root, document: hostDocument, signal } = options;
        const timeout = options.traversalTimeoutMs ?? 2000;
        const view = hostDocument.defaultView;
        if (view === null) {
            throw new BonsaiError("HOST_UNAVAILABLE", "the document has no window: the history is not reachable");
        }
        const host = view;
        const canonical = (location) => this.normalize(canonicalLocation(location));
        const readHost = () => canonical(host.location.pathname + host.location.search + host.location.hash);
        let handle = null;
        let observation = Object.freeze({
            location: "/",
            mode: "initial",
            sequence: 0
        });
        const traversals = [];
        const admit = (admitted) => {
            if (handle !== null) {
                root.admit(handle, admitted);
            }
        };
        const observe = (context, location, mode) => {
            const previous = observation;
            observation = Object.freeze({ location, mode, sequence: previous.sequence + 1 });
            context.journal(() => {
                observation = previous;
            });
        };
        // ── Writing an entry: an effect engaged after validation (C.3), its result a continuation (G8) ──
        const write = (context, operation, location) => {
            const target = canonical(location);
            const token = context.correlate();
            context.prepareEffect(`history.${operation}`, () => {
                try {
                    if (operation === "push") {
                        host.history.pushState(null, "", target);
                    }
                    else {
                        host.history.replaceState(null, "", target);
                    }
                }
                catch (error) {
                    admit({
                        local: "result",
                        payload: { operation, ok: false, reason: String(error.message) },
                        admission: { kind: "correlated", token }
                    });
                    return;
                }
                admit({
                    local: "result",
                    payload: { operation, ok: true, location: readHost() },
                    admission: { kind: "correlated", token }
                });
            });
        };
        // ── A traversal is engaged until the host notifies it or the window closes ──
        const traverse = (context, operation) => {
            const token = context.correlate();
            context.prepareEffect(`history.${operation}`, () => {
                const entry = { token, operation, tainted: false, timer: null };
                traversals.forEach((other) => {
                    other.tainted = true; // several engaged at once: nothing tells them apart (C.4)
                    entry.tainted = true;
                });
                traversals.push(entry);
                entry.timer = host.setTimeout(() => {
                    const index = traversals.indexOf(entry);
                    if (index < 0)
                        return;
                    traversals.splice(index, 1);
                    admit({
                        local: "result",
                        payload: { operation, ok: false, reason: "no traversal was notified by the host" },
                        admission: { kind: "correlated", token }
                    });
                }, timeout);
                try {
                    if (operation === "back")
                        host.history.back();
                    else
                        host.history.forward();
                }
                catch (error) {
                    host.clearTimeout(entry.timer);
                    traversals.splice(traversals.indexOf(entry), 1);
                    admit({
                        local: "result",
                        payload: { operation, ok: false, reason: String(error.message) },
                        admission: { kind: "correlated", token }
                    });
                }
            });
        };
        // ── The host notifies a traversal: classify it by the closed world (C.4) ──
        const onPopState = () => {
            const location = readHost();
            const entry = traversals.shift();
            if (entry === undefined) {
                admit({
                    local: "popped",
                    payload: { location, classification: "independent" },
                    admission: { kind: "independent" }
                });
                return;
            }
            if (entry.timer !== null)
                host.clearTimeout(entry.timer);
            if (entry.tainted) {
                admit({
                    local: "popped",
                    payload: { location, classification: "unknown" },
                    admission: { kind: "unknown" }
                });
                return;
            }
            admit({
                local: "popped",
                payload: { location, classification: "correlated" },
                admission: { kind: "correlated", token: entry.token }
            });
        };
        return {
            name: this.constructor.name,
            ui: true,
            channel: {
                namespace: "history",
                events: ["navigated", "requestResult", "refreshed", "failed"],
                commands: {
                    push: (payload, context) => write(context, "push", payload.location),
                    replace: (payload, context) => write(context, "replace", payload.location),
                    back: (_payload, context) => traverse(context, "back"),
                    forward: (_payload, context) => traverse(context, "forward"),
                    refresh: (_payload, context) => {
                        const token = context.correlate();
                        context.prepareEffect("history.refresh", () => {
                            admit({
                                local: "result",
                                payload: { operation: "refresh", ok: true, location: readHost() },
                                admission: { kind: "correlated", token }
                            });
                        });
                    }
                },
                queries: {
                    location: () => observation
                }
            },
            // Projection of the domain onto the address (A4.d, B.5). An Event grants no right to command (D18).
            listens: [
                {
                    namespace: "router",
                    event: "routeChanged",
                    handler: (payload, context) => {
                        const { route, mode } = payload;
                        const desired = canonical(serializeRoute(route));
                        const satisfied = desired === observation.location;
                        if (mode === "push") {
                            write(context, "push", desired); // a new entry may be the requested effect, even at the same address
                        }
                        else if (!satisfied) {
                            write(context, "replace", desired); // replace, or a redirection after a traversal
                        }
                    }
                }
            ],
            locals: {
                // The address found at startup enters the model as an independent fact (A5.c).
                initial: (payload, context) => {
                    const { location } = payload;
                    context.emit("navigated", { location, mode: "initial", classification: "independent" });
                    context.trigger("router", "navigate", { location, mode: "replace" });
                },
                // A traversal notified by the host.
                popped: (payload, context) => {
                    const { location, classification } = payload;
                    observe(context, location, "pop");
                    context.emit("navigated", { location, mode: "pop", classification });
                    // Relayed to the domain only if the right to command exists (D18, C.4): an independent traversal
                    // has it, the result of a traversal requested by a reaction that had it continues it, and a
                    // notification with an unknown antecedent never has it.
                    if (context.mayCommand()) {
                        context.trigger("router", "navigate", { location, mode: "pop" });
                    }
                },
                // The result of an operation the adapter performed.
                result: (payload, context) => {
                    const result = payload;
                    if (!result.ok) {
                        context.emit("failed", {
                            operation: result.operation,
                            reason: result.reason ?? "unknown"
                        });
                        return;
                    }
                    if (result.operation === "push" || result.operation === "replace") {
                        observe(context, result.location, result.operation);
                    }
                    else if (result.operation === "refresh") {
                        observe(context, result.location, observation.mode);
                    }
                    context.emit("requestResult", {
                        operation: result.operation,
                        location: result.location ?? observation.location
                    });
                    if (result.operation === "refresh") {
                        context.emit("refreshed", { location: result.location });
                    }
                }
            },
            init: (context) => {
                handle = context.self;
                // The address is resolved at creation (9.10); the observation is published only if startup validates.
                observe(context, readHost(), "initial");
                context.prepareEffect("history.observe", () => {
                    host.addEventListener("popstate", onPopState, signal === undefined ? undefined : { signal });
                    signal?.addEventListener("abort", () => {
                        traversals.splice(0).forEach((entry) => entry.timer !== null && host.clearTimeout(entry.timer));
                    });
                    admit({
                        local: "initial",
                        payload: { location: observation.location },
                        admission: { kind: "independent" }
                    });
                });
            }
        };
    }
}
/** Category of the catalogue (B.3): one adapter per category and per root. */
HistoryAdapter.category = "history";
/** Namespaces of Features that must be active for this adapter. */
HistoryAdapter.requires = ["router"];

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
const routerListens = [];
class RouterFeature extends Feature {
    get listens() {
        return routerListens;
    }
    get queries() {
        return [];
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

export { HistoryAdapter, RouteEntity, RouterFeature, canonicalLocation, parseLocation, serializeRoute };

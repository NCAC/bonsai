/**
 * @bonsai/host - Version 0.2.0
 * Bundled by Bonsai Build System
 * Date: 2026-12-25T19:21:48.217Z
 */
import { BonsaiError } from '@bonsai/error';
import { DESCRIBE } from '@bonsai/kernel';
import { RouterFeature, serializeRoute, canonicalLocation } from '@bonsai/router';

/**
 * The adapters of the catalogue are written by Bonsai (B.1); an application
 * may only specialize them through their extension points (B.4). TypeScript
 * has no `final`: this registry lets the base refuse, at startup, a subclass
 * that redefines a reserved member (ADR-36).
 *
 * @internal Not exported by `@bonsai/host`: only the modules of the catalogue
 * (and the tests of the base) register a class.
 */
const builtins = new WeakSet();
/** Members that only a class of the catalogue may define. */
const RESERVED = ["describe", "dependencies"];
/** @internal Registers a class of the catalogue. */
function builtin(adapter) {
    builtins.add(adapter);
    return adapter;
}
/**
 * @internal Refuses an instance whose class, below the last class of the
 * catalogue, redefines a reserved member.
 *
 * @throws BonsaiError `RESERVED_OPERATION`
 */
function assertReservedMembers(instance, base) {
    for (let prototype = Object.getPrototypeOf(instance); prototype !== null && prototype !== base; prototype = Object.getPrototypeOf(prototype)) {
        const owner = prototype.constructor;
        if (builtins.has(owner))
            return;
        for (const member of RESERVED) {
            if (Object.prototype.hasOwnProperty.call(prototype, member)) {
                throw new BonsaiError("RESERVED_OPERATION", `${owner.name} redefines "${member}", reserved to the adapters of the catalogue (B.4): ` +
                    "a specialization only overrides its extension points");
            }
        }
    }
}

/******************************************************************************
Copyright (c) Microsoft Corporation.

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY
AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM
LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR
OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR
PERFORMANCE OF THIS SOFTWARE.
***************************************************************************** */
/* global Reflect, Promise, SuppressedError, Symbol, Iterator */


function __classPrivateFieldGet(receiver, state, kind, f) {
    if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a getter");
    if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot read private member from an object whose class did not declare it");
    return kind === "m" ? f : kind === "a" ? f.call(receiver) : f ? f.value : state.get(receiver);
}

function __classPrivateFieldSet(receiver, state, value, kind, f) {
    if (kind === "m") throw new TypeError("Private method is not writable");
    if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a setter");
    if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot write private member to an object whose class did not declare it");
    return (kind === "a" ? f.call(receiver, value) : f ? f.value = value : state.set(receiver, value)), value;
}

typeof SuppressedError === "function" ? SuppressedError : function (error, suppressed, message) {
    var e = new Error(message);
    return e.name = "SuppressedError", e.error = error, e.suppressed = suppressed, e;
};

var _ClosedWorld_engaged, _ClosedWorld_host;
/**
 * The closed world of one adapter (C.4, B.7): the operations engaged that may
 * produce a notification of the host, by notification. An occurrence that no
 * engaged operation could have produced is independent; with exactly one
 * engaged, it is its result; with several, nothing tells them apart and its
 * antecedent is unknown. No equality of value and no temporal proximity
 * proves a parent.
 */
class ClosedWorld {
    constructor(host) {
        _ClosedWorld_engaged.set(this, new Map());
        _ClosedWorld_host.set(this, void 0);
        __classPrivateFieldSet(this, _ClosedWorld_host, host, "f");
    }
    /**
     * Records an operation engaged that may produce `notification`. After
     * `within` milliseconds without it, the operation is given up and `onTimeout` runs.
     * Returns how to withdraw it when its effect fails synchronously.
     */
    engage(notification, token, within, onTimeout) {
        const waiting = __classPrivateFieldGet(this, _ClosedWorld_engaged, "f").get(notification) ?? [];
        __classPrivateFieldGet(this, _ClosedWorld_engaged, "f").set(notification, waiting);
        const entry = { token, tainted: false, timer: null };
        waiting.forEach((other) => {
            other.tainted = true; // several engaged at once: nothing tells them apart
            entry.tainted = true;
        });
        waiting.push(entry);
        const withdraw = () => {
            const index = waiting.indexOf(entry);
            if (index < 0)
                return false;
            waiting.splice(index, 1);
            if (entry.timer !== null)
                __classPrivateFieldGet(this, _ClosedWorld_host, "f").clearTimeout(entry.timer);
            return true;
        };
        entry.timer = __classPrivateFieldGet(this, _ClosedWorld_host, "f").setTimeout(() => {
            entry.timer = null;
            if (withdraw())
                onTimeout();
        }, within);
        return () => void withdraw();
    }
    /** Qualifies an occurrence of `notification`, closing the operation it is the result of. */
    qualify(notification) {
        const entry = __classPrivateFieldGet(this, _ClosedWorld_engaged, "f").get(notification)?.shift();
        if (entry === undefined) {
            return { classification: "independent", admission: { kind: "independent" } };
        }
        if (entry.timer !== null)
            __classPrivateFieldGet(this, _ClosedWorld_host, "f").clearTimeout(entry.timer);
        if (entry.tainted)
            return { classification: "unknown", admission: { kind: "unknown" } };
        return { classification: "correlated", admission: { kind: "correlated", token: entry.token } };
    }
    /** Gives up every engaged operation, without result: the root ends (B.2). */
    close() {
        for (const waiting of __classPrivateFieldGet(this, _ClosedWorld_engaged, "f").values()) {
            waiting.splice(0).forEach((entry) => entry.timer !== null && __classPrivateFieldGet(this, _ClosedWorld_host, "f").clearTimeout(entry.timer));
        }
    }
}
_ClosedWorld_engaged = new WeakMap(), _ClosedWorld_host = new WeakMap();

const TRUNK_EVENTS = ["refreshed", "failed"];
const reasonOf = (error) => error instanceof Error ? error.message : String(error);
function declareAdapter(runtime) {
    const { description, dependencies, namespace, part, root, signal } = runtime;
    const host = runtime.window;
    const operations = description.operations;
    const notifications = (description.notifications ?? {});
    let handle = null;
    let observation = undefined;
    const closedWorld = new ClosedWorld(host);
    const holds = new Map();
    const admit = (local, payload, admission) => {
        if (handle !== null)
            root.admit(handle, { local, payload, admission });
    };
    const fail = (operation, reason, token) => admit("result", { operation, ok: false, reason }, { kind: "correlated", token });
    const heldResources = {
        hold: (key, dispose) => {
            holds.get(key)?.();
            holds.set(key, dispose);
        },
        release: (key) => {
            const dispose = holds.get(key);
            holds.delete(key);
            dispose?.();
        }
    };
    // ── What a treatment of the adapter may do (B.4: nothing reserved) ──
    const reactionOf = (context) => {
        const reaction = {
            get observation() {
                return observation;
            },
            cause: context.cause,
            observe: (next) => {
                const previous = observation;
                observation = next;
                context.journal(() => {
                    observation = previous;
                });
            },
            emit: (event, payload) => context.emit(event, payload),
            perform: (operation, payload) => perform(context, operation, payload),
            query: (token, name, params) => context.query(token.namespace, name, params),
            mayCommand: () => context.mayCommand()
        };
        // D17 extended: an adapter of the domain never commands.
        if (part === "interface") {
            reaction["trigger"] = (token, command, payload) => context.trigger(token.namespace, command, payload);
        }
        return reaction;
    };
    // ── An operation: an effect engaged after validation, its result a continuation (C.3, G8) ──
    const perform = (context, name, requested) => {
        const operation = operations[name];
        // Inside the unit: an invalid request fails it before anything is engaged (G7).
        const payload = operation.prepare === undefined ? requested : operation.prepare(requested);
        const token = context.correlate();
        context.prepareEffect(`${namespace}.${name}`, () => {
            const produces = operation.produces;
            if (produces === undefined) {
                let value;
                try {
                    value = operation.effect(payload, heldResources);
                }
                catch (error) {
                    fail(name, reasonOf(error), token);
                    return;
                }
                admit("result", { operation: name, ok: true, value }, { kind: "correlated", token });
                return;
            }
            // Closed world (C.4): engaged until the host notifies it or the window closes.
            const withdraw = closedWorld.engage(produces.notification, token, produces.within, () => fail(name, produces.unnotified, token));
            try {
                operation.effect(payload, heldResources);
            }
            catch (error) {
                withdraw();
                fail(name, reasonOf(error), token);
            }
        });
    };
    // ── A notification of the host: captured, then qualified (C.4) ──
    const listenerOf = (name, notification) => (event) => {
        const captured = notification.capture(event);
        const local = `notification.${name}`;
        const admitAs = (classification, admission) => admit(local, { captured, classification }, admission);
        if (notification.origin === "unknown") {
            admitAs("unknown", { kind: "unknown" });
            return;
        }
        const { classification, admission } = closedWorld.qualify(name);
        admitAs(classification, admission);
    };
    const locals = {
        result: (payload, context) => {
            const result = payload;
            if (result.ok === false) {
                context.emit("failed", { operation: result.operation, reason: result.reason });
                return;
            }
            if (result.operation === "refresh") {
                description.refresh.react(result.value, reactionOf(context));
                context.emit("refreshed", description.refresh.refreshed(result.value, observation));
                return;
            }
            operations[result.operation].react?.(result.value, reactionOf(context));
        }
    };
    for (const [name, notification] of Object.entries(notifications)) {
        locals[`notification.${name}`] = (payload, context) => {
            const { captured, classification } = payload;
            notification.react(captured, reactionOf(context), classification);
        };
    }
    if (description.started !== undefined) {
        const started = description.started;
        locals["started"] = (_payload, context) => started(reactionOf(context));
    }
    const commands = {
        // Common trunk: the host is read after validation, the reading integrated by the result.
        refresh: (_payload, context) => {
            const token = context.correlate();
            context.prepareEffect(`${namespace}.refresh`, () => {
                let value;
                try {
                    value = description.read();
                }
                catch (error) {
                    fail("refresh", reasonOf(error), token);
                    return;
                }
                admit("result", { operation: "refresh", ok: true, value }, {
                    kind: "correlated",
                    token
                });
            });
        }
    };
    for (const name of Object.keys(operations)) {
        commands[name] = (payload, context) => perform(context, name, payload);
    }
    const queries = {};
    for (const [name, answer] of Object.entries(description.queries)) {
        queries[name] = (params) => answer(observation, params);
    }
    const listens = [];
    for (const [listened, handlers] of Object.entries(description.listen ?? {})) {
        for (const [event, handler] of Object.entries((handlers ?? {}))) {
            if (handler === undefined)
                continue;
            listens.push({
                namespace: listened,
                event,
                handler: (payload, context) => handler(payload, reactionOf(context))
            });
        }
    }
    return {
        name: runtime.name,
        ui: part === "interface",
        channel: {
            namespace,
            events: [...Object.keys(description.events), ...TRUNK_EVENTS],
            commands,
            queries
        },
        queriedNamespaces: (dependencies.queries ?? []).map((token) => token.namespace),
        listens,
        locals,
        init: (context) => {
            handle = context.self;
            // The host is read at creation (9.10); the observation is published only if startup validates.
            observation = description.initial(description.read());
            context.journal(() => {
                observation = undefined;
            });
            context.prepareEffect(`${namespace}.observe`, () => {
                const options = { signal };
                for (const [name, notification] of Object.entries(notifications)) {
                    const target = notification.target === "window" ? host : runtime.document;
                    target.addEventListener(notification.type, listenerOf(name, notification), options);
                }
                signal.addEventListener("abort", () => {
                    closedWorld.close();
                    for (const key of [...holds.keys()])
                        heldResources.release(key);
                });
                if (description.started !== undefined) {
                    admit("started", null, { kind: "independent" });
                }
            });
        }
    };
}

/**
 * AdapterBase — what every adapter of the host shares (ADR-36, annex B).
 *
 * An adapter describes; the base executes. The subclass written by Bonsai
 * gives `describe` (what it reads, observes, does on the host and answers) and
 * `dependencies`; the engine (`declareAdapter`) realises everything that B.4
 * reserves. A specialization written by an application only overrides the
 * extension points its class exposes (pure functions on detached values,
 * declared projections): redefining a reserved member is refused at startup.
 *
 * Type parameters:
 *   - `TPart`         : `"interface"` or `"domain"` (11.1, B.3);
 *   - `TChannel`      : the Channel, with the common trunk (`TAdapterChannel`);
 *   - `TObservation`  : what the adapter has integrated about its source (C.5);
 *   - `TReading`      : what one reading of the host captures;
 *   - `TDependencies` : the Channels it listens to, queries or commands (P2);
 *   - `TParams`       : its creation parameters.
 */
class AdapterBase {
    /** @internal Description given to the kernel by the Application. */
    [DESCRIBE](options) {
        assertReservedMembers(this, AdapterBase.prototype);
        const constructor = this.constructor;
        const window = options.document.defaultView;
        if (window === null) {
            throw new BonsaiError("HOST_UNAVAILABLE", `the document has no window: the adapter "${constructor.category}" cannot reach its source`);
        }
        const description = this.describe({
            window,
            document: options.document,
            params: options.params
        });
        return declareAdapter({
            name: constructor.name,
            part: constructor.part,
            namespace: options.namespace,
            description: description,
            dependencies: this.dependencies,
            root: options.root,
            window,
            document: options.document,
            signal: options.signal
        });
    }
}
/**
 * Adapter — a category of single instance per root (the history, the
 * document, the viewport…). Its namespace is its category; its token is its
 * `static readonly channel`. `with(params)` gives it creation parameters.
 */
class Adapter extends AdapterBase {
    /** The instance of this category, with creation parameters. */
    static with(params) {
        return Object.freeze({
            adapter: this,
            namespace: this.channel.namespace,
            params,
            channel: this.channel
        });
    }
}
/**
 * ScopedAdapter — a category of several instances per root, with disjoint
 * perimeters (local and session storage…). Each instance is declared once by
 * the application with `scope(namespace, params)`; no prefix of one perimeter
 * may extend another (checked at startup).
 */
class ScopedAdapter extends AdapterBase {
    /** The perimeter of an instance, from its parameters (a key prefix for a storage). */
    static perimeter(_params) {
        throw new BonsaiError("MISSING_PERIMETER", `${this.name} does not declare the perimeter of its instances`);
    }
    /** Declares one instance: its namespace, its parameters, hence its perimeter. */
    static scope(namespace, params) {
        return Object.freeze({
            adapter: this,
            namespace,
            params,
            channel: Object.freeze({ namespace, part: this.part })
        });
    }
}

/**
 * Types a notification so that its capture and its treatment agree, inside a
 * description (the record of notifications cannot infer each one alone).
 */
function notification(description) {
    return description;
}
/** Same as `notification`, for an operation and its result. */
function operation(description) {
    return description;
}

/**
 * HistoryAdapter — the adapter of the address and of the session history
 * (theory annex A.4, B.3; sheet `docs/adaptateurs/historique.md`; ADR-36).
 *
 * A built-in component of the user interface, child of the root, namespace
 * `history`. It is the only component that reads or writes the address. The
 * application reaches it in three ways:
 *
 *   - Commands `history:push|replace|back|forward|refresh`, addressed by
 *     components of the user interface only (A4.b, enforced by the kernel);
 *   - Query `history:location`: the observation integrated at initialisation
 *     or by an admission, never a fresh read of the host (C.5);
 *   - Events `history:navigated|requestResult|refreshed|failed`.
 *
 * It also projects the domain: on `router:routeChanged` it writes the entry
 * the mode asks for, unless the projection is already satisfied (B.5).
 *
 * Closed world (C.4): `back` and `forward` declare that they produce
 * `popstate`, so the base qualifies each `popstate` — independent when no
 * traversal is engaged (it grants the right to command, D18, and is relayed to
 * the router as `router:navigate { mode: "pop" }`), the result of the single
 * engaged traversal (a continuation, which keeps the right of the reaction
 * that requested it), or of unknown antecedent when several are engaged (no
 * right, no relay).
 *
 * The only extension point (B.4): `normalize`, a pure function on a location
 * already detached from the host.
 *
 * Known limits: `popstate` is the only notification listened to (`hashchange`
 * follows it for a change of fragment); a traversal is closed by the host
 * notification or after `traversalTimeoutMs` (open point of the sheet, rubric 30).
 */
const historyDependencies = {
    listens: [RouterFeature.channel],
    triggers: [RouterFeature.channel]
};
/** The next observation: a new location reached by `mode`. */
const advance = (previous, location, mode) => Object.freeze({ location, mode, sequence: previous.sequence + 1 });
class HistoryAdapter extends Adapter {
    get dependencies() {
        return historyDependencies;
    }
    /**
     * The only extension point: puts a location, already detached from the
     * host, in the form the application wants (B.4). Applied to every location
     * observed or written; it must be a pure function of its argument.
     */
    normalize(location) {
        return location;
    }
    describe(host) {
        const { window } = host;
        const within = host.params.traversalTimeoutMs ?? 2000;
        const canonical = (location) => this.normalize(canonicalLocation(location));
        const readHost = () => canonical(window.location.pathname + window.location.search + window.location.hash);
        const write = (method) => operation({
            prepare: ({ location }) => ({ location: canonical(location) }),
            effect: ({ location }) => {
                window.history[method](null, "", location);
                return readHost();
            },
            react: (location, reaction) => {
                const mode = method === "pushState" ? "push" : "replace";
                reaction.observe(advance(reaction.observation, location, mode));
                reaction.emit("requestResult", { operation: mode, location });
            }
        });
        const traverse = (direction) => operation({
            effect: () => window.history[direction](),
            produces: {
                notification: "popstate",
                within,
                unnotified: "no traversal was notified by the host"
            }
        });
        return {
            read: readHost,
            initial: (location) => Object.freeze({ location, mode: "initial", sequence: 1 }),
            // The address found at startup enters the model as an independent fact (A5.c).
            started: (reaction) => {
                const { location } = reaction.observation;
                reaction.emit("navigated", { location, mode: "initial", classification: "independent" });
                reaction.trigger(RouterFeature.channel, "navigate", { location, mode: "replace" });
            },
            refresh: {
                react: (location, reaction) => {
                    reaction.observe(advance(reaction.observation, location, reaction.observation.mode));
                    reaction.emit("requestResult", { operation: "refresh", location });
                },
                refreshed: (location) => ({ location })
            },
            events: { navigated: true, requestResult: true },
            notifications: {
                popstate: notification({
                    target: "window",
                    type: "popstate",
                    origin: "closed-world",
                    capture: () => readHost(),
                    react: (location, reaction, classification) => {
                        reaction.observe(advance(reaction.observation, location, "pop"));
                        reaction.emit("navigated", { location, mode: "pop", classification });
                        // Relayed to the domain only if the right to command exists (D18, C.4).
                        if (reaction.mayCommand()) {
                            reaction.trigger(RouterFeature.channel, "navigate", { location, mode: "pop" });
                        }
                    }
                })
            },
            operations: {
                push: write("pushState"),
                replace: write("replaceState"),
                back: traverse("back"),
                forward: traverse("forward")
            },
            queries: { location: (observation) => observation },
            // Projection of the domain onto the address (A4.d, B.5). An Event grants no right to command (D18).
            listen: {
                router: {
                    routeChanged: ({ route, mode }, reaction) => {
                        const desired = canonical(serializeRoute(route));
                        if (mode === "push") {
                            reaction.perform("push", { location: desired }); // a new entry may be the requested effect
                        }
                        else if (desired !== reaction.observation.location) {
                            reaction.perform("replace", { location: desired }); // replace, or a redirection after a traversal
                        }
                    }
                }
            }
        };
    }
}
HistoryAdapter.category = "history";
HistoryAdapter.part = "interface";
HistoryAdapter.channel = Object
    .freeze({
    namespace: "history",
    part: "interface"
});
builtin(HistoryAdapter);

export { Adapter, AdapterBase, HistoryAdapter, ScopedAdapter, notification, operation };

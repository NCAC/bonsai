/**
 * @bonsai/host - Version 1.0.0-rc.1
 * Bundled by Bonsai Build System
 * Date: 2027-01-01T20:45:14.714Z
 */
import { BonsaiError, reasonOf } from '@bonsai/error';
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

/**
 * The listeners of the notifications of an adapter (C.4, D19, ADR-38): each
 * occurrence admitted by the source is captured, qualified at the moment of its
 * admission, and admitted — at once, or, with `coalesce: "frame"`, the last one
 * of each frame of display, the others abandoned and counted.
 *
 * @internal
 */
function notificationListeners(host, closedWorld, admit) {
    /** Admits one captured occurrence, qualified at the moment of its admission (C.4). */
    const admitNotification = (name, notification, captured, coalesced) => {
        const local = `notification.${name}`;
        if (notification.origin === "unknown") {
            admit(local, { captured, classification: "unknown", coalesced }, { kind: "unknown" });
            return;
        }
        const { classification, admission } = closedWorld.qualify(name);
        admit(local, { captured, classification, coalesced }, admission);
    };
    /** Frames requested and not yet run, cancelled when the root stops. */
    const frames = new Set();
    const listenerOf = (name, notification) => {
        let pending = null;
        return (event) => {
            if (notification.admits !== undefined && !notification.admits(event))
                return;
            const captured = notification.capture(event);
            if (notification.coalesce !== "frame") {
                admitNotification(name, notification, captured, 0);
                return;
            }
            // D19: the last occurrence of the frame is kept; those before it are abandoned.
            if (pending !== null) {
                pending = { captured, coalesced: pending.coalesced + 1 };
                return;
            }
            pending = { captured, coalesced: 0 };
            const frame = host.requestAnimationFrame(() => {
                frames.delete(frame);
                const last = pending;
                pending = null;
                admitNotification(name, notification, last.captured, last.coalesced);
            });
            frames.add(frame);
        };
    };
    const cancelFrames = () => {
        for (const frame of frames)
            host.cancelAnimationFrame(frame);
        frames.clear();
    };
    return { listenerOf, cancelFrames };
}

const TRUNK_EVENTS = ["refreshed", "failed"];
/**
 * The declaration of an adapter to the kernel: its Channel, its operations as
 * Commands whose results come back as correlated facts, and its notifications.
 *
 * @internal
 */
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
    const { listenerOf, cancelFrames } = notificationListeners(host, closedWorld, admit);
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
            const { captured, classification, coalesced } = payload;
            notification.react(captured, reactionOf(context), classification, coalesced);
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
                    const target = notification.target === "window"
                        ? host
                        : notification.target === "document"
                            ? runtime.document
                            : typeof host.matchMedia === "function"
                                ? host.matchMedia(notification.target.media)
                                : null;
                    if (target === null)
                        continue;
                    target.addEventListener(notification.type, listenerOf(name, notification), options);
                }
                signal.addEventListener("abort", () => {
                    cancelFrames();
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
            description,
            dependencies: this.dependencies,
            root: options.root,
            window,
            document: options.document,
            signal: options.signal
        });
    }
}
/** One instance per host, whatever the number of roots (B.2): the document, the history. */
AdapterBase.perHost = false;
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
            // The instance carries the Channel, namespace and part TypeScript reads from
            // the class: the record is built from the same values, the type restates them.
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
            // The instance carries the Channel, namespace and part TypeScript reads from
            // the class: the record is built from the same values, the type restates them.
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

const registry = new WeakMap();
/**
 * Reserves the claims of a root on a host, all or none.
 *
 * @returns the release of these claims, to call when the root stops.
 * @throws BonsaiError `HOST_ALREADY_CLAIMED` — a category of one instance per
 *   host is already active in another root; `OVERLAPPING_PERIMETERS` — a
 *   perimeter extends one of another root.
 * @internal
 */
function claimHost(host, owner, claims) {
    const existing = (registry.get(host) ?? []).filter((claim) => claim.owner !== owner);
    for (const claim of claims) {
        for (const other of existing) {
            if (other.category !== claim.category)
                continue;
            if (claim.perHost) {
                throw new BonsaiError("HOST_ALREADY_CLAIMED", `the adapter of the category "${claim.category}" is already active in another root of this host: ` +
                    `one instance per host (B.2)`);
            }
            if (claim.perimeter !== null && other.perimeter !== null &&
                (other.perimeter.startsWith(claim.perimeter) || claim.perimeter.startsWith(other.perimeter))) {
                throw new BonsaiError("OVERLAPPING_PERIMETERS", `the perimeter "${claim.perimeter}" (${claim.namespace}) overlaps "${other.perimeter}" (${other.namespace}), ` +
                    `declared by another root of this host: no prefix may extend another (B.3)`);
            }
        }
    }
    registry.set(host, [
        ...(registry.get(host) ?? []),
        ...claims.map((claim) => ({ ...claim, owner }))
    ]);
    return () => {
        const remaining = registry.get(host).filter((claim) => claim.owner !== owner);
        registry.set(host, remaining);
    };
}

/**
 * ConnectivityAdapter — the network connection as the host reports it (sheet
 * `docs/adaptateurs/connectivite.md`, ADR-38). An adapter of the domain, one per root.
 *
 * No operation of the model takes the host online or offline: by the closed
 * world (C.4), each `online` / `offline` notification is an independent fact,
 * which a Feature may treat as such.
 */
class ConnectivityAdapter extends Adapter {
    get dependencies() {
        return {};
    }
    describe(host) {
        const { navigator } = host.window;
        const change = (online) => notification({
            target: "window",
            type: online ? "online" : "offline",
            origin: "closed-world",
            capture: () => online,
            react: (now, reaction, classification) => {
                reaction.observe(Object.freeze({ online: now, sequence: reaction.observation.sequence + 1 }));
                reaction.emit(now ? "online" : "offline", { classification });
            }
        });
        return {
            read: () => Object.freeze({ online: typeof navigator.onLine === "boolean" ? navigator.onLine : null }),
            initial: (reading) => Object.freeze({ ...reading, sequence: 0 }),
            refresh: {
                react: (reading, reaction) => reaction.observe(Object.freeze({ ...reaction.observation, ...reading })),
                refreshed: (reading) => reading
            },
            events: { online: true, offline: true },
            notifications: { online: change(true), offline: change(false) },
            operations: {},
            queries: { online: (observation) => observation.online }
        };
    }
}
ConnectivityAdapter.category = "connectivity";
ConnectivityAdapter.part = "domain";
ConnectivityAdapter.channel = Object.freeze({
    namespace: "connectivity",
    part: "domain"
});
builtin(ConnectivityAdapter);

/**
 * The `listen` and `started` of a description, from declared projections.
 *
 * @throws BonsaiError `UNDECLARED_DEPENDENCY` — an Event projected from a
 *   Channel not listened to (D16).
 * @internal
 */
function projectionTreatments(adapter, projections, projectorOf) {
    const { dependencies, on, started } = projections;
    const listened = new Set((dependencies.listens ?? []).map((token) => token.namespace));
    const listen = {};
    for (const [namespace, events] of Object.entries(on)) {
        if (!listened.has(namespace)) {
            throw new BonsaiError("UNDECLARED_DEPENDENCY", `${adapter} projects Events of "${namespace}" without listening to it (D16)`, {
                component: adapter,
                suggestion: `Add the token of "${namespace}" to projections.dependencies.listens.`
            });
        }
        const treatments = {};
        for (const [event, project] of Object.entries(events)) {
            const treatment = project;
            treatments[event] = (payload, reaction) => treatment(payload, projectorOf(reaction));
        }
        listen[namespace] = treatments;
    }
    return {
        listen,
        ...(started === undefined
            ? {}
            : { started: (reaction) => started(projectorOf(reaction)) })
    };
}

const MODIFIERS = new Set(["mod", "ctrl", "meta", "alt", "shift"]);
/** Single characters compare without case: `K` and `k` are the same key. */
const keyOf = (key) => key.length === 1 ? key.toLowerCase() : key;
/**
 * Parses the declared shortcuts. `Mod` becomes Cmd on macOS, Ctrl elsewhere.
 *
 * @throws BonsaiError `INVALID_SHORTCUT` — no key, an unknown modifier, or two
 *   names for the same keys.
 */
function parseShortcuts(declared, mac) {
    const shortcuts = [];
    const seen = new Map();
    for (const [name, declaration] of Object.entries(declared)) {
        const { keys, cancelDefault = false } = typeof declaration === "string"
            ? { keys: declaration }
            : declaration;
        const parts = keys.split("+").map((part) => part.trim());
        const key = parts.pop(); // a split always gives at least one part
        const modifiers = parts.map((part) => part.toLowerCase());
        const unknown = modifiers.find((modifier) => !MODIFIERS.has(modifier));
        if (key === "" || unknown !== undefined) {
            throw new BonsaiError("INVALID_SHORTCUT", `The shortcut "${name}" ("${keys}") is invalid: ` +
                (key === ""
                    ? "it has no key"
                    : `"${unknown}" is not a modifier (Mod, Ctrl, Meta, Alt, Shift)`));
        }
        const shortcut = Object.freeze({
            name,
            key: keyOf(key),
            ctrl: modifiers.includes("ctrl") || (modifiers.includes("mod") && !mac),
            meta: modifiers.includes("meta") || (modifiers.includes("mod") && mac),
            alt: modifiers.includes("alt"),
            shift: modifiers.includes("shift"),
            cancelDefault
        });
        const signature = JSON.stringify([
            shortcut.key,
            shortcut.ctrl,
            shortcut.meta,
            shortcut.alt,
            shortcut.shift
        ]);
        const other = seen.get(signature);
        if (other !== undefined) {
            throw new BonsaiError("INVALID_SHORTCUT", `The shortcuts "${other}" and "${name}" declare the same keys ("${keys}")`);
        }
        seen.set(signature, name);
        shortcuts.push(shortcut);
    }
    return Object.freeze(shortcuts);
}
/** The declared shortcut a key press is, if any. */
function matchShortcut(shortcuts, event) {
    const press = event;
    if (typeof press.key !== "string")
        return undefined;
    const key = keyOf(press.key);
    return shortcuts.find((shortcut) => shortcut.key === key &&
        shortcut.ctrl === press.ctrlKey &&
        shortcut.meta === press.metaKey &&
        shortcut.alt === press.altKey &&
        shortcut.shift === press.shiftKey);
}

const frozenRecord = (entries) => Object.freeze(Object.fromEntries(entries));
/** A name of meta or attribute: refused empty, so that nothing is written by mistake. */
const named = (payload) => {
    if (typeof payload.name !== "string" || payload.name.trim() === "") {
        throw new Error("a metadata or an attribute of the document needs a name");
    }
    return payload;
};
/**
 * DocumentAdapter — the adapter of the document outside the body (sheet
 * `docs/adaptateurs/document.md`, ADR-37): title, metadata of the head, attributes of the root
 * element (`lang`, `dir`…), and the global shortcuts of D10.
 *
 * An adapter of the user interface, one per host (B.2): only components of
 * the user interface address it or receive its Events (A4.b). It receives the
 * Events of the domain to project them (A4.d): a subclass declares them by
 * the extension point `projections`.
 *
 *   - Commands `document:setTitle|setMeta|setRootAttribute|refresh`, engaged after validation.
 *   - Queries `document:title|meta|rootAttribute`, on the integrated observation only.
 *   - Events `document:shortcut|projectionResult|refreshed|failed`.
 *
 * A declared shortcut pressed anywhere in the document is admitted here as an
 * independent fact; any other key press stays a fact of the part where it
 * occurs. Fullscreen is out of strate 3b (ADR-37).
 */
class DocumentAdapter extends Adapter {
    /** Derived from the projections: a subclass declares them there, never here (B.4). */
    get dependencies() {
        return this.projections.dependencies;
    }
    /**
     * The only extension point (A4.d, B.5): the Events of the domain the
     * document projects, with the Channels they need. None by default.
     *
     * ```ts
     * class ShopDocument extends DocumentAdapter {
     *   protected override get projections() {
     *     return documentProjections({
     *       dependencies: { listens: [CartFeature.channel], queries: [CartFeature.channel] },
     *       on: {
     *         cart: {
     *           itemAdded: (_item, document) =>
     *             document.setTitle(`(${document.query(CartFeature.channel, "count", null)}) Mon panier`)
     *         }
     *       }
     *     });
     *   }
     * }
     * ```
     */
    get projections() {
        return { dependencies: {}, on: {} };
    }
    describe(host) {
        const { window, document } = host;
        const shortcuts = parseShortcuts(host.params.shortcuts ?? {}, /Mac|iPhone|iPad/.test(window.navigator.platform));
        const read = () => Object.freeze({
            title: document.title,
            metas: frozenRecord(Array.from(document.head.querySelectorAll("meta[name]")).map((meta) => [meta.name, meta.content])),
            rootAttributes: frozenRecord(Array.from(document.documentElement.attributes).map((attribute) => [attribute.name, attribute.value]))
        });
        const projected = (reaction, operation, name, value, observation) => {
            reaction.observe(observation);
            reaction.emit("projectionResult", { operation, name, value });
        };
        const withEntry = (record, name, value) => {
            const next = { ...record };
            if (value === null)
                delete next[name];
            else
                next[name] = value;
            return Object.freeze(next);
        };
        // The projections declared by the application, as treatments of the Events listened to.
        const projections = this.projections;
        const relays = projections.shortcuts ?? {};
        for (const name of Object.keys(relays)) {
            if (!shortcuts.some((shortcut) => shortcut.name === name)) {
                throw new BonsaiError("UNDECLARED_SHORTCUT", `${this.constructor.name} relays the shortcut "${name}", which its parameters do not declare`);
            }
        }
        const projectorOf = (reaction) => ({
            get observation() {
                return reaction.observation;
            },
            setTitle: (title) => reaction.perform("setTitle", { title }),
            setMeta: (name, content) => reaction.perform("setMeta", { name, content }),
            setRootAttribute: (name, value) => reaction.perform("setRootAttribute", { name, value }),
            query: reaction.query
        });
        const { listen, started } = projectionTreatments(this.constructor.name, projections, projectorOf);
        return {
            read,
            initial: (reading) => Object.freeze({ ...reading, shortcut: null }),
            ...(started === undefined ? {} : { started }),
            refresh: {
                react: (reading, reaction) => reaction.observe(Object.freeze({ ...reaction.observation, ...reading })),
                refreshed: (reading) => reading
            },
            events: { shortcut: true, projectionResult: true },
            notifications: {
                // A declared shortcut: no operation produces it, so it is an independent fact (C.4, D10).
                keydown: notification({
                    target: "document",
                    type: "keydown",
                    origin: "closed-world",
                    admits: (event) => matchShortcut(shortcuts, event) !== undefined,
                    capture: (event) => {
                        const shortcut = matchShortcut(shortcuts, event);
                        if (shortcut.cancelDefault)
                            event.preventDefault(); // declared, as for a View (D20)
                        return shortcut.name;
                    },
                    react: (name, reaction, classification) => {
                        const sequence = (reaction.observation.shortcut?.sequence ?? 0) + 1;
                        reaction.observe(Object.freeze({
                            ...reaction.observation,
                            shortcut: Object.freeze({ name, sequence })
                        }));
                        reaction.emit("shortcut", { name, sequence, classification });
                        // Relayed to the domain only if the press grants the right to command (D10, D18).
                        const relay = relays[name];
                        if (relay !== undefined && reaction.mayCommand()) {
                            relay({ ...projectorOf(reaction), trigger: reaction.trigger });
                        }
                    }
                })
            },
            operations: {
                setTitle: operation({
                    prepare: ({ title }) => ({ title: String(title) }),
                    effect: ({ title }) => {
                        document.title = title;
                        return document.title;
                    },
                    react: (title, reaction) => projected(reaction, "setTitle", null, title, Object.freeze({ ...reaction.observation, title }))
                }),
                setMeta: operation({
                    prepare: named,
                    effect: ({ name, content }) => {
                        let meta = Array.from(document.head.querySelectorAll("meta[name]"))
                            .find((candidate) => candidate.name === name);
                        if (content === null) {
                            meta?.remove();
                        }
                        else {
                            if (meta === undefined) {
                                meta = document.createElement("meta");
                                meta.name = name;
                                document.head.append(meta);
                            }
                            meta.content = content;
                        }
                        return { name, content };
                    },
                    react: ({ name, content }, reaction) => projected(reaction, "setMeta", name, content, Object.freeze({
                        ...reaction.observation,
                        metas: withEntry(reaction.observation.metas, name, content)
                    }))
                }),
                setRootAttribute: operation({
                    prepare: named,
                    effect: ({ name, value }) => {
                        if (value === null)
                            document.documentElement.removeAttribute(name);
                        else
                            document.documentElement.setAttribute(name, value);
                        return { name, value };
                    },
                    react: ({ name, value }, reaction) => projected(reaction, "setRootAttribute", name, value, Object.freeze({
                        ...reaction.observation,
                        rootAttributes: withEntry(reaction.observation.rootAttributes, name, value)
                    }))
                })
            },
            queries: {
                title: (observation) => observation.title,
                meta: (observation, { name }) => observation.metas[name] ?? null,
                rootAttribute: (observation, { name }) => observation.rootAttributes[name] ?? null
            },
            listen
        };
    }
}
DocumentAdapter.category = "document";
DocumentAdapter.part = "interface";
DocumentAdapter.perHost = true;
DocumentAdapter.channel = Object
    .freeze({
    namespace: "document",
    part: "interface"
});
/** Declares the projections of a document, with their types inferred (ADR-37). */
function documentProjections(projections) {
    return projections;
}
builtin(DocumentAdapter);

/**
 * EnvironmentAdapter — languages, time zone and regional format of the user
 * (sheet `docs/adaptateurs/environnement.md`, ADR-38). An adapter of the domain, one per root.
 *
 * No operation of the model changes them: by the closed world (C.4), a
 * `languagechange` notification is an independent fact. Its only extension
 * point normalizes the language tags (rubric 19).
 */
class EnvironmentAdapter extends Adapter {
    get dependencies() {
        return {};
    }
    /**
     * Extension point: a language tag of the host, normalized — `null` drops it.
     * By default, the canonical form of BCP 47 (`en-us` → `en-US`); an invalid
     * tag is dropped.
     */
    normalizeLanguage(tag) {
        try {
            return Intl.getCanonicalLocales(tag)[0]; // one valid tag gives one canonical tag
        }
        catch {
            return null;
        }
    }
    describe(host) {
        const { navigator } = host.window;
        const languages = () => {
            const declared = navigator.languages.length > 0 ? navigator.languages : [navigator.language];
            const normalized = [];
            for (const tag of declared) {
                const language = this.normalizeLanguage(tag);
                if (language !== null && !normalized.includes(language))
                    normalized.push(language);
            }
            return Object.freeze(normalized);
        };
        const read = () => {
            const options = Intl.DateTimeFormat().resolvedOptions();
            return Object.freeze({
                languages: languages(),
                timeZone: options.timeZone ?? null,
                locale: options.locale ?? null
            });
        };
        return {
            read,
            initial: (reading) => reading,
            refresh: {
                react: (reading, reaction) => reaction.observe(reading),
                refreshed: (reading) => reading
            },
            events: { languagesChanged: true },
            notifications: {
                languagechange: notification({
                    target: "window",
                    type: "languagechange",
                    origin: "closed-world",
                    capture: languages,
                    react: (now, reaction, classification) => {
                        reaction.observe(Object.freeze({ ...reaction.observation, languages: now }));
                        reaction.emit("languagesChanged", { languages: now, classification });
                    }
                })
            },
            operations: {},
            queries: {
                languages: (observation) => observation.languages,
                timeZone: (observation) => observation.timeZone,
                locale: (observation) => observation.locale
            }
        };
    }
}
EnvironmentAdapter.category = "environment";
EnvironmentAdapter.part = "domain";
EnvironmentAdapter.channel = Object.freeze({
    namespace: "environment",
    part: "domain"
});
builtin(EnvironmentAdapter);

const historyDependencies = {
    listens: [RouterFeature.channel],
    triggers: [RouterFeature.channel]
};
/** The next observation: a new location reached by `mode`. */
const advance = (previous, location, mode) => Object.freeze({ location, mode, sequence: previous.sequence + 1 });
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
HistoryAdapter.perHost = true;
HistoryAdapter.channel = Object
    .freeze({
    namespace: "history",
    part: "interface"
});
builtin(HistoryAdapter);

/** Exit guard of the host: asks the browser to confirm leaving the page. */
const confirmExit = (event) => {
    event.preventDefault();
    event.returnValue = "";
};
/**
 * LifecycleAdapter — the adapter of the life of the page (sheet
 * `docs/adaptateurs/cycle-de-vie.md`, ADR-37): visibility, focus of the window, freezing, restoration from
 * the back-forward cache, closing, and the exit guard.
 *
 * An adapter of the domain, one per root. Its signals are always of unknown
 * antecedent (C.4): nothing tells whether the user, the system or a script
 * hid the page. They are integrated, then announced; they grant no right to
 * command (D18), and a Feature reacts to them by its own Events.
 *
 *   - Commands `lifecycle:guardExit|releaseExit|refresh`, engaged after validation.
 *   - Queries `lifecycle:visibility|hasFocus`, on the integrated observation only.
 *   - Events `lifecycle:hidden|visible|focused|blurred|frozen|resumed|restored|closing`,
 *     `guardResult`, `refreshed`, `failed`.
 *
 * Known limits (sheet, rubric 30): a closing may end the page before any final
 * delivery; the guard must be set beforehand, and `closing` guarantees neither
 * a veto nor a last save. The focus of an element outside a View is not the
 * focus of the window (18.30).
 */
class LifecycleAdapter extends Adapter {
    get dependencies() {
        return {};
    }
    describe(host) {
        const { window, document } = host;
        const read = () => Object.freeze({
            visibility: document.visibilityState === "hidden" ? "hidden" : "visible",
            hasFocus: document.hasFocus()
        });
        /** A signal of the host: integrated with what it changes, then announced. */
        const signal = (target, type, named, admits) => notification({
            target,
            type,
            origin: "unknown",
            ...(admits === undefined ? {} : { admits }),
            capture: named,
            react: (name, reaction, classification) => {
                const previous = reaction.observation;
                reaction.observe(Object.freeze({
                    ...previous,
                    ...(name === "hidden" || name === "visible" ? { visibility: name } : {}),
                    ...(name === "focused" || name === "blurred" ? { hasFocus: name === "focused" } : {}),
                    ...(name === "frozen" || name === "resumed" ? { frozen: name === "frozen" } : {}),
                    lastSignal: name,
                    sequence: previous.sequence + 1
                }));
                reaction.emit(name, { classification });
            }
        });
        // The focus events of elements do not bubble: only those of the window itself.
        const ofWindow = (event) => event.target === window;
        const guard = (exitGuarded) => (_result, reaction) => {
            reaction.observe(Object.freeze({ ...reaction.observation, exitGuarded }));
            reaction.emit("guardResult", { exitGuarded });
        };
        return {
            read,
            initial: (reading) => Object.freeze({
                ...reading,
                frozen: false,
                exitGuarded: false,
                lastSignal: null,
                sequence: 0
            }),
            refresh: {
                react: (reading, reaction) => reaction.observe(Object.freeze({ ...reaction.observation, ...reading })),
                refreshed: (reading) => reading
            },
            events: {
                hidden: true,
                visible: true,
                focused: true,
                blurred: true,
                frozen: true,
                resumed: true,
                restored: true,
                closing: true,
                guardResult: true
            },
            notifications: {
                visibilitychange: signal("document", "visibilitychange", () => document.visibilityState === "hidden" ? "hidden" : "visible"),
                focus: signal("window", "focus", () => "focused", ofWindow),
                blur: signal("window", "blur", () => "blurred", ofWindow),
                freeze: signal("document", "freeze", () => "frozen"),
                resume: signal("document", "resume", () => "resumed"),
                // Only a page shown again from the back-forward cache is restored.
                pageshow: signal("window", "pageshow", () => "restored", (event) => event.persisted),
                pagehide: signal("window", "pagehide", () => "closing")
            },
            operations: {
                guardExit: operation({
                    effect: (_payload, holds) => {
                        window.addEventListener("beforeunload", confirmExit);
                        holds.hold("exitGuard", () => window.removeEventListener("beforeunload", confirmExit));
                        return null;
                    },
                    react: guard(true)
                }),
                releaseExit: operation({
                    effect: (_payload, holds) => {
                        holds.release("exitGuard");
                        return null;
                    },
                    react: guard(false)
                })
            },
            queries: {
                visibility: (observation) => observation.visibility,
                hasFocus: (observation) => observation.hasFocus
            }
        };
    }
}
LifecycleAdapter.category = "lifecycle";
LifecycleAdapter.part = "domain";
LifecycleAdapter.channel = Object
    .freeze({
    namespace: "lifecycle",
    part: "domain"
});
builtin(LifecycleAdapter);

const finite = (value, fallback) => typeof value === "number" && Number.isFinite(value) ? value : fallback;
/**
 * ScrollAdapter — the scrolling of the window and its restoration (sheet
 * `docs/adaptateurs/defilement.md`, ADR-38).
 *
 * An adapter of the user interface, one per host (B.2): the scrolling of a
 * container inside a part belongs to its View (D10). A `scroll` of the host
 * carries no identifier of operation: it is of unknown antecedent, even right
 * after a `scroll:to`, and it is coalesced to one per frame (D19).
 *
 * Its extension point is `projections`, as for the document (ADR-37):
 *
 * ```ts
 * class ShopScroll extends ScrollAdapter {
 *   protected override get projections() {
 *     return scrollProjections({
 *       dependencies: { listens: [RouterFeature.channel] },
 *       on: { router: { routeChanged: ({ mode }, scroll) => mode === "push" && scroll.toTop() } }
 *     });
 *   }
 * }
 * ```
 *
 * The restoration on a traversal of the history stays the browser's
 * (`scroll:restore` sets its mode); remembering a position by entry of the
 * history is out of strate 3c (ADR-38).
 */
class ScrollAdapter extends Adapter {
    /** Derived from the projections: a subclass declares them there, never here (B.4). */
    get dependencies() {
        return this.projections.dependencies;
    }
    /** The only extension point (A4.d, ADR-38): the Events of the domain the scrolling projects. */
    get projections() {
        return { dependencies: {}, on: {} };
    }
    describe(host) {
        const { window } = host;
        const position = () => Object.freeze({ x: window.scrollX, y: window.scrollY });
        const restoration = () => {
            const mode = window.history?.scrollRestoration;
            return mode === "auto" || mode === "manual" ? mode : null;
        };
        const read = () => Object.freeze({ ...position(), restoration: restoration() });
        const scrollTo = (requested, behavior, operationName) => {
            window.scrollTo({ left: requested.x, top: requested.y, behavior });
            return { operation: operationName, requested, observed: position() };
        };
        const requested = (reaction, result) => {
            reaction.observe(Object.freeze({ ...reaction.observation, ...result.observed }));
            reaction.emit("requestResult", result);
        };
        const projectorOf = (reaction) => ({
            get observation() {
                return reaction.observation;
            },
            to: (target, behavior) => reaction.perform("to", { ...target, ...(behavior === undefined ? {} : { behavior }) }),
            toTop: () => reaction.perform("toTop", null),
            query: reaction.query
        });
        const { listen, started } = projectionTreatments(this.constructor.name, this.projections, projectorOf);
        return {
            read,
            initial: (reading) => reading,
            ...(started === undefined ? {} : { started }),
            refresh: {
                react: (reading, reaction) => reaction.observe(reading),
                refreshed: (reading) => reading
            },
            events: { scrolled: true, requestResult: true },
            notifications: {
                scroll: notification({
                    target: "window",
                    type: "scroll",
                    origin: "unknown",
                    coalesce: "frame",
                    capture: position,
                    react: (now, reaction, classification, coalesced) => {
                        reaction.observe(Object.freeze({ ...reaction.observation, ...now }));
                        reaction.emit("scrolled", { ...now, coalesced, classification });
                    }
                })
            },
            operations: {
                to: operation({
                    // An absent coordinate keeps the observed one; a non-finite one is refused here (G7).
                    prepare: (payload) => {
                        for (const axis of ["x", "y"]) {
                            if (payload[axis] !== undefined && !Number.isFinite(payload[axis])) {
                                throw new Error(`the ${axis} of a scrolling must be a finite number`);
                            }
                        }
                        return payload;
                    },
                    effect: ({ x, y, behavior = "auto" }) => {
                        const current = position();
                        return scrollTo({ x: finite(x, current.x), y: finite(y, current.y) }, behavior, "to");
                    },
                    react: (result, reaction) => requested(reaction, result)
                }),
                toTop: operation({
                    effect: () => scrollTo({ x: 0, y: 0 }, "auto", "toTop"),
                    react: (result, reaction) => requested(reaction, result)
                }),
                restore: operation({
                    prepare: (payload) => {
                        if (payload.restoration !== "auto" && payload.restoration !== "manual") {
                            throw new Error(`the restoration of the scrolling is "auto" or "manual"`);
                        }
                        return payload;
                    },
                    effect: ({ restoration: mode }) => {
                        window.history.scrollRestoration = mode;
                        return mode;
                    },
                    react: (mode, reaction) => {
                        reaction.observe(Object.freeze({ ...reaction.observation, restoration: mode }));
                        reaction.emit("requestResult", { operation: "restore", restoration: mode });
                    }
                })
            },
            queries: {
                position: ({ x, y }) => Object.freeze({ x, y }),
                restoration: (observation) => observation.restoration
            },
            listen
        };
    }
}
ScrollAdapter.category = "scroll";
ScrollAdapter.part = "interface";
ScrollAdapter.perHost = true;
ScrollAdapter.channel = Object
    .freeze({
    namespace: "scroll",
    part: "interface"
});
/** Declares the projections of the scrolling, with their types inferred (ADR-38). */
function scrollProjections(projections) {
    return projections;
}
builtin(ScrollAdapter);

/** What is known of a raw value of the host. */
const parse = (raw) => {
    try {
        return Object.freeze({ state: "present", value: JSON.parse(raw) });
    }
    catch {
        return Object.freeze({ state: "unavailable", reason: "the stored value is not JSON" });
    }
};
/** The observation with some entries replaced or removed (`undefined`). */
const withEntries = (observation, changes) => {
    const entries = { ...observation.entries };
    for (const [key, state] of Object.entries(changes)) {
        if (state === undefined)
            delete entries[key];
        else
            entries[key] = state;
    }
    return Object.freeze({ entries: Object.freeze(entries), unavailable: observation.unavailable });
};
/**
 * StorageAdapter — the common base of the local and session storage adapters
 * (sheets `docs/adaptateurs/stockage-local.md` and `docs/adaptateurs/stockage-session.md`, ADR-37).
 *
 * An adapter of the domain with several instances, one per key prefix, whose
 * perimeters never extend one another (B.3). It exchanges JSON values: it
 * serializes on writing, parses on reading, and keeps what it knows of each
 * entry — present, known to be absent, or unavailable.
 *
 *   - Commands `<ns>:set|remove|clear|refresh`, engaged after validation (C.3).
 *   - Queries `<ns>:get|keys`, on the integrated observation only (C.5).
 *   - Events `<ns>:changed|changedElsewhere|refreshed|failed`.
 *
 * A change made by another document reaches it as a `storage` notification of
 * unknown antecedent: it is integrated and announced, and grants no right to
 * command (D18). The source is fixed by the class (`area`), never by the
 * application (B.4).
 *
 * Known limits: a `clear` interrupted by the host has removed some entries and
 * is announced by `failed`, the observation unchanged (a `refresh` reads the
 * host again); `get` returns the union of the value types of the entries.
 */
class StorageAdapter extends ScopedAdapter {
    /** The perimeter of an instance is its key prefix (B.3). */
    static perimeter(params) {
        return params.prefix;
    }
    /**
     * Types the entries of the instances declared next (ADR-37):
     * `LocalStorageAdapter.entries<TCartEntries>().scope("cartStorage", { prefix: "cart:" })`.
     * Types only: nothing is checked at runtime.
     */
    static entries() {
        // eslint-disable-next-line @typescript-eslint/no-this-alias
        const category = this;
        return Object.freeze({
            scope: (namespace, params) => category.scope.call(category, namespace, params
            // The scope of the erased base is retyped with the entries of this category.
            )
        });
    }
    get dependencies() {
        return {};
    }
    describe(host) {
        const { window } = host;
        const { prefix } = host.params;
        const area = this.constructor.area;
        const storage = () => window[area];
        const ownKeys = () => {
            const keys = [];
            const source = storage();
            for (let index = 0; index < source.length; index++) {
                const key = source.key(index);
                if (key !== null && key.startsWith(prefix))
                    keys.push(key);
            }
            return keys;
        };
        const read = () => {
            try {
                const entries = {};
                for (const key of ownKeys()) {
                    // Listed just above, in the same synchronous read: the entry is present.
                    entries[key.slice(prefix.length)] = parse(storage().getItem(key));
                }
                return Object.freeze({ entries: Object.freeze(entries), unavailable: null });
            }
            catch (error) {
                return Object.freeze({ entries: Object.freeze({}), unavailable: reasonOf(error) });
            }
        };
        const announce = (reaction, operation, keys) => reaction.emit("changed", { operation, keys: Object.freeze(keys) });
        return {
            read,
            initial: (observation) => observation,
            refresh: {
                react: (observation, reaction) => reaction.observe(observation),
                refreshed: (observation) => ({ count: Object.keys(observation.entries).length })
            },
            events: { changed: true, changedElsewhere: true },
            notifications: {
                // Only another document changes a storage behind this one: never correlatable (C.4).
                storage: notification({
                    target: "window",
                    type: "storage",
                    origin: "unknown",
                    admits: (event) => {
                        const { key, storageArea } = event;
                        try {
                            return storageArea === storage() && (key === null || key.startsWith(prefix));
                        }
                        catch {
                            return false;
                        }
                    },
                    capture: (event) => {
                        const { key, newValue } = event;
                        return { key: key === null ? null : key.slice(prefix.length), raw: newValue };
                    },
                    react: ({ key, raw }, reaction, classification) => {
                        const previous = reaction.observation;
                        // A key of null: the whole storage was cleared elsewhere.
                        const keys = key === null ? Object.keys(previous.entries) : [key];
                        const changes = {};
                        for (const own of keys) {
                            changes[own] = key === null || raw === null
                                ? undefined
                                : parse(raw);
                        }
                        reaction.observe(withEntries(previous, changes));
                        reaction.emit("changedElsewhere", { keys: Object.freeze(keys), classification });
                    }
                })
            },
            operations: {
                set: operation({
                    prepare: ({ key, value }) => {
                        if (typeof key !== "string" || key === "") {
                            throw new Error("a storage entry needs a key");
                        }
                        const json = JSON.stringify(value);
                        if (json === undefined)
                            throw new Error(`the value of "${key}" is not JSON`);
                        return { key, value: JSON.parse(json) };
                    },
                    effect: ({ key, value }) => {
                        storage().setItem(prefix + key, JSON.stringify(value));
                        return { key, value };
                    },
                    react: ({ key, value }, reaction) => {
                        reaction.observe(withEntries(reaction.observation, {
                            [key]: Object.freeze({ state: "present", value })
                        }));
                        announce(reaction, "set", [key]);
                    }
                }),
                remove: operation({
                    prepare: ({ key }) => {
                        if (typeof key !== "string" || key === "") {
                            throw new Error("a storage entry needs a key");
                        }
                        return { key };
                    },
                    effect: ({ key }) => {
                        storage().removeItem(prefix + key);
                        return key;
                    },
                    react: (key, reaction) => {
                        reaction.observe(withEntries(reaction.observation, { [key]: undefined }));
                        announce(reaction, "remove", [key]);
                    }
                }),
                clear: operation({
                    effect: () => {
                        const removed = ownKeys();
                        for (const key of removed)
                            storage().removeItem(key);
                        return removed.map((key) => key.slice(prefix.length));
                    },
                    react: (keys, reaction) => {
                        reaction.observe(Object.freeze({
                            entries: Object.freeze({}),
                            unavailable: reaction.observation.unavailable
                        }));
                        announce(reaction, "clear", keys);
                    }
                })
            },
            queries: {
                get: (observation, { key }) => {
                    if (observation.unavailable !== null) {
                        return { state: "unavailable", reason: observation.unavailable };
                    }
                    return observation.entries[key] ?? { state: "absent" };
                },
                keys: (observation) => Object.freeze(Object.keys(observation.entries).sort())
            }
        };
    }
}
StorageAdapter.part = "domain";

/**
 * LocalStorageAdapter — the local storage of the host, one instance per key
 * prefix (sheet `docs/adaptateurs/stockage-local.md`, ADR-37). Shared by the documents of the
 * same origin, kept after the window is closed.
 *
 * ```ts
 * export const cartStorage = LocalStorageAdapter.entries<TCartEntries>()
 *   .scope("cartStorage", { prefix: "cart:" });
 * ```
 */
class LocalStorageAdapter extends StorageAdapter {
}
LocalStorageAdapter.category = "localStorage";
LocalStorageAdapter.area = "localStorage";
/**
 * SessionStorageAdapter — the session storage of the host, one instance per
 * key prefix (sheet `docs/adaptateurs/stockage-session.md`, ADR-37). Kept for the session of
 * the window only.
 */
class SessionStorageAdapter extends StorageAdapter {
}
SessionStorageAdapter.category = "sessionStorage";
SessionStorageAdapter.area = "sessionStorage";
builtin(LocalStorageAdapter);
builtin(SessionStorageAdapter);

const PREFERENCES = {
    dark: "(prefers-color-scheme: dark)",
    reducedMotion: "(prefers-reduced-motion: reduce)"
};
/**
 * The breakpoints, ordered by minimal width.
 *
 * @throws BonsaiError `INVALID_BREAKPOINTS` — a width that is not a finite
 *   number at least 0, or two breakpoints at the same width.
 */
const orderBreakpoints = (declared) => {
    const ordered = Object.entries(declared).sort(([, a], [, b]) => a - b);
    for (const [index, [name, width]] of ordered.entries()) {
        if (!Number.isFinite(width) || width < 0) {
            throw new BonsaiError("INVALID_BREAKPOINTS", `The breakpoint "${name}" needs a minimal width of at least 0`);
        }
        const previous = ordered[index - 1];
        if (previous !== undefined && previous[1] === width) {
            throw new BonsaiError("INVALID_BREAKPOINTS", `The breakpoints "${previous[0]}" and "${name}" have the same minimal width (${width})`);
        }
    }
    return ordered;
};
/**
 * ViewportAdapter — dimensions, breakpoints, orientation, preferences of the
 * user and declared media queries (sheet `docs/adaptateurs/viewport.md`, ADR-38).
 *
 * An adapter of the domain, one per root, which changes nothing of the host.
 * Its notifications are of unknown antecedent (C.4): a Feature may integrate
 * them, never treat them as a decision of the user. `resized` is coalesced to
 * one per frame of display (D19).
 */
class ViewportAdapter extends Adapter {
    get dependencies() {
        return {};
    }
    describe(host) {
        const { window } = host;
        const breakpoints = orderBreakpoints(host.params.breakpoints ?? {});
        const declaredMedia = host.params.media ?? {};
        const matches = (query) => typeof window.matchMedia === "function" ? window.matchMedia(query).matches : null;
        const sizeOf = () => Object.freeze({
            width: window.innerWidth,
            height: window.innerHeight,
            devicePixelRatio: window.devicePixelRatio
        });
        const breakpointOf = (width) => {
            let current = null;
            for (const [name, minimal] of breakpoints)
                if (width >= minimal)
                    current = name;
            return current;
        };
        const orientationOf = ({ width, height }) => height >= width ? "portrait" : "landscape";
        const read = () => {
            const size = sizeOf();
            return Object.freeze({
                ...size,
                orientation: orientationOf(size),
                breakpoint: breakpointOf(size.width),
                prefersDark: matches(PREFERENCES.dark),
                prefersReducedMotion: matches(PREFERENCES.reducedMotion),
                media: Object.freeze(Object.fromEntries(Object.entries(declaredMedia).map(([name, query]) => [name, matches(query)])))
            });
        };
        /** A change of a media query: its new state, captured from the event of its list. */
        const mediaNotification = (query, react) => notification({
            target: { media: query },
            type: "change",
            origin: "unknown",
            capture: (event) => event.matches,
            react
        });
        const preference = (name) => mediaNotification(PREFERENCES[name], (now, reaction, classification) => {
            const key = name === "dark" ? "prefersDark" : "prefersReducedMotion";
            reaction.observe(Object.freeze({ ...reaction.observation, [key]: now }));
            reaction.emit("preferenceChanged", { preference: name, matches: now, classification });
        });
        // Each notification is typed by its own capture; the record holds them
        // side by side, hence `as never` on each entry (the engine reads them erased).
        const notifications = {
            resize: notification({
                target: "window",
                type: "resize",
                origin: "unknown",
                coalesce: "frame",
                capture: sizeOf,
                react: (size, reaction, classification, coalesced) => {
                    const previous = reaction.observation;
                    const orientation = orientationOf(size);
                    const breakpoint = breakpointOf(size.width);
                    reaction.observe(Object.freeze({ ...previous, ...size, orientation, breakpoint }));
                    reaction.emit("resized", { ...size, coalesced, classification });
                    if (breakpoint !== previous.breakpoint) {
                        reaction.emit("breakpointChanged", {
                            breakpoint,
                            previous: previous.breakpoint,
                            classification
                        });
                    }
                    if (orientation !== previous.orientation) {
                        reaction.emit("orientationChanged", { orientation, classification });
                    }
                }
            }),
            "preference.dark": preference("dark"),
            "preference.reducedMotion": preference("reducedMotion")
        };
        for (const [name, query] of Object.entries(declaredMedia)) {
            notifications[`media.${name}`] = mediaNotification(query, (now, reaction, classification) => {
                reaction.observe(Object.freeze({
                    ...reaction.observation,
                    media: Object.freeze({ ...reaction.observation.media, [name]: now })
                }));
                reaction.emit("mediaChanged", { name, matches: now, classification });
            });
        }
        return {
            read,
            initial: (reading) => reading,
            refresh: {
                react: (reading, reaction) => reaction.observe(reading),
                refreshed: (reading) => reading
            },
            events: {
                resized: true,
                breakpointChanged: true,
                orientationChanged: true,
                preferenceChanged: true,
                mediaChanged: true
            },
            notifications,
            operations: {},
            queries: {
                size: ({ width, height, devicePixelRatio }) => Object.freeze({ width, height, devicePixelRatio }),
                orientation: (observation) => observation.orientation,
                breakpoint: (observation) => observation.breakpoint,
                prefersDark: (observation) => observation.prefersDark,
                prefersReducedMotion: (observation) => observation.prefersReducedMotion,
                media: (observation, { name }) => observation.media[name] ?? null
            }
        };
    }
}
ViewportAdapter.category = "viewport";
ViewportAdapter.part = "domain";
ViewportAdapter.channel = Object
    .freeze({
    namespace: "viewport",
    part: "domain"
});
builtin(ViewportAdapter);

export { Adapter, AdapterBase, ConnectivityAdapter, DocumentAdapter, EnvironmentAdapter, HistoryAdapter, LifecycleAdapter, LocalStorageAdapter, ScopedAdapter, ScrollAdapter, SessionStorageAdapter, StorageAdapter, ViewportAdapter, claimHost, documentProjections, notification, operation, scrollProjections };

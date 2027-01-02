/**
 * @bonsai/feature - Version 1.0.0-rc.1
 * Bundled by Bonsai Build System
 * Date: 2027-01-01T20:45:09.418Z
 */
import { BonsaiError, hardInvariant } from '@bonsai/error';
import { describeEntity, bindEntityState } from '@bonsai/entity';

/**
 * Joins the `features` and the `adapters` a View, a Behavior or a Composer
 * declares (ADR-36): both reach a Channel the same way (A3), so the rest of
 * the description reads them as one table.
 *
 * Refuses a namespace declared in both: the flat keys (`"history:back"`)
 * would no longer say which Channel they name.
 *
 * @internal
 */
function mergeConsumedChannels(features, adapters, component) {
    for (const [key, entry] of [...Object.entries(features), ...Object.entries(adapters)]) {
        checkEntry(key, entry, component);
    }
    const merged = { ...features };
    for (const [namespace, entry] of Object.entries(adapters)) {
        if (Object.prototype.hasOwnProperty.call(features, namespace)) {
            throw new BonsaiError("DUPLICATE_CHANNEL", `${component} declares "${namespace}" both in \`features\` and in \`adapters\`. ` +
                `A namespace names one Channel: keep a single declaration.`);
        }
        merged[namespace] = entry;
    }
    return merged;
}
/**
 * I87 — the key of an entry is the namespace of the Channel it references,
 * which the types check only where a message is used; and D16 — every listened
 * Event is one the owner declares, so that a typo does not silently listen to
 * nothing.
 */
function checkEntry(key, entry, component) {
    // Every entry references a Feature or an adapter, whose class carries its token (I73, ADR-36).
    const token = (entry.feature ?? entry.adapter).channel;
    if (token.namespace !== key) {
        throw new BonsaiError("CONTRACT_KEY_MISMATCH", `${component} declares under "${key}" the Channel "${token.namespace}" (I87)`, { component, suggestion: `Rename the key "${key}" to "${token.namespace}".` });
    }
    const declared = token.events;
    if (declared === undefined)
        return;
    for (const event of entry.listens) {
        if (!declared.includes(event)) {
            throw new BonsaiError("UNDECLARED_MESSAGE", `${component} listens to "${key}:${event}", which "${key}" does not emit (D16)`, {
                component,
                suggestion: `Listen to one of the Events of "${key}": ${declared.join(", ")}.`
            });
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

/** Key of the method through which a Feature describes itself to the kernel. */
const DESCRIBE = Symbol("bonsai.feature.describe");
/**
 * @internal Framework use only (`Application`).
 *
 * Builds the description the kernel needs to create the Feature as a child of
 * the root: its Channel, subscriptions, local message, Entity and initial
 * Query dependencies (D16, C.1). Creates the Entity (I22).
 */
function describeFeature(feature, serverState) {
    return feature[DESCRIBE](serverState);
}

/**
 * `context.mutate` of a Feature (ADR-10): the recipe is applied by the kernel
 * to the Entity it owns; a change is described as a `TEntityEvent` and
 * notified by a deferred local message (G5, D8). A recipe that changes nothing
 * notifies nothing.
 *
 * @internal
 */
function entityMutation(context, notification) {
    return (intent, paramsOrRecipe, maybeRecipe) => {
        const params = typeof paramsOrRecipe === "function" ? null : paramsOrRecipe;
        const recipe = typeof paramsOrRecipe === "function" ? paramsOrRecipe : maybeRecipe;
        const change = context.mutate(recipe);
        if (change === null)
            return null; // no-op: no notification
        const event = {
            intent,
            payload: params?.payload,
            context: context.cause,
            // Keys derived from the first path segment of each patch (I97)
            changedKeys: [...new Set(change.patches.map((patch) => String(patch.path[0])))],
            patches: [...change.patches],
            inversePatches: [...change.inversePatches],
            previousState: change.previous,
            nextState: change.next,
            timestamp: Date.now()
        };
        context.local(notification, event);
        return event;
    };
}
/**
 * The local message by which the DevTools restore the state of an Entity
 * (ADR-40). Reserved: no component declares it.
 *
 * @internal
 */
const RESTORE_ENTITY = "bonsai.restoreEntity";
/**
 * Restores the state of an Entity as a mutation (I96): rewritten key by key,
 * only the keys that differ, so that `changedKeys` stays exact (I97) and the
 * handlers by key run as after any change. The intent is `devtools:restore`;
 * the schema and the invariants check the result at the end of the unit (A4.a).
 *
 * @internal
 */
function restoreEntity(context, notification, state) {
    const next = state;
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    entityMutation(context, notification)("devtools:restore", (draft) => {
        for (const key of Object.keys(draft)) {
            if (!Object.prototype.hasOwnProperty.call(next, key))
                delete draft[key];
        }
        for (const [key, value] of Object.entries(next)) {
            if (!same(draft[key], value))
                draft[key] = JSON.parse(JSON.stringify(value));
        }
    });
}

/**
 * Manifest violation detected at runtime (phases 0a–0c, ADR-08).
 *
 * A `BonsaiError` (ADR-05): codes are stable and meant to be matched by consumers.
 */
class BonsaiNamespaceError extends BonsaiError {
    constructor(code, message, options = {}) {
        super(code, message, options);
        this.name = "BonsaiNamespaceError";
    }
}

/**
 * Namespaces reserved by the framework — forbidden to application Features.
 *
 *   - `local`  : localState key in namespaced data (I57, ADR-17)
 *   - `router` : framework navigation Feature, instantiated by Application (I28, ADR-13)
 *
 * Non-configurable framework constant. Any future extension changes this
 * constant and propagates through the derived types (I71).
 */
const RESERVED_NAMESPACES = ["local", "router"];

const CAMEL_CASE_PATTERN = /^[a-z][a-zA-Z]*$/;
/** Runtime camelCase format check. */
function isCamelCaseNamespace(namespace) {
    return CAMEL_CASE_PATTERN.test(namespace);
}
/** Runtime reserved-name check. */
function isReservedNamespace(namespace) {
    return RESERVED_NAMESPACES.includes(namespace);
}
/**
 * Safety net — checks format + reservation at runtime.
 *
 * Called by the `Feature` constructor (immutable from construction) and by
 * `Application.start()` (whole-manifest validation). Throws
 * `BonsaiNamespaceError` with a stable code.
 */
function assertValidNamespace(namespace, options) {
    if (typeof namespace !== "string" || namespace.length === 0) {
        throw new BonsaiNamespaceError("NAMESPACE_INVALID_FORMAT", `Namespace must be a non-empty string, received: ${String(namespace)}`);
    }
    if (!isCamelCaseNamespace(namespace)) {
        throw new BonsaiNamespaceError("NAMESPACE_INVALID_FORMAT", `Namespace "${namespace}" must be camelCase (lowercase first letter, letters only)`);
    }
    if (isReservedNamespace(namespace) && options?.framework !== true) {
        throw new BonsaiNamespaceError("NAMESPACE_RESERVED", `Namespace "${namespace}" is reserved by the framework`);
    }
}

var _Feature_instances, _a, _Feature_namespace, _Feature_entity, _Feature_methodNames, _Feature_run, _Feature_queryContext, _Feature_featureContext, _Feature_checkEntityHandlers, _Feature_dispatchEntityEvent;
/** Name of the local message a Feature sends itself after a mutation (I96). */
const ENTITY_UPDATED = "entityUpdated";
const lowerFirst = (text) => text[0].toLowerCase() + text.slice(1);
// ─── Feature abstract class ──────────────────────────────────────────────────
/**
 * Feature — business unit parameterised by its Entity class, its Channel
 * contract and its namespace.
 *
 * Type parameters:
 *   - `TEntity`     : the Entity class (ADR-09 — encodes I22 at type level)
 *   - `TChannel` : the contract of its own Channel — command, event and
 *                     request types (ADR-14 — I74, I76). Defaults to
 *                     `TChannelDefinition` (all lanes `Record<string, unknown>`)
 *                     for untyped use.
 *   - `TSelfNamespace` : the namespace this Feature expects to be registered
 *                     under in the application manifest (ADR-08 — I72).
 *                     Defaults to `string` for unparameterised subclasses.
 *   - `TDependencies`  : the Channels it listens to, queries and depends on at
 *                     startup (P2, D16 — I2, I17, C.1), declared once as a
 *                     constant and returned by `get dependencies()`. Every
 *                     handler context is typed by it: `context.query` accepts
 *                     only the queried tokens. Defaults to no dependency.
 *
 * **The namespace is not declared on the class** (no `static namespace`,
 * ADR-08 — I68). It is:
 *   - injected by the constructor (immutable from construction)
 *   - derived from the application manifest key (source of truth — I69)
 *   - checked at compile time by `StrictManifest<TManifest>` through `satisfies`
 *   - checked at runtime by `assertValidNamespace()` (safety net — I71)
 *
 * **The Events a Feature may emit are declared on its `static readonly
 * channel` token** (`events`, D16): the kernel refuses an emission that was
 * not declared.
 */
class Feature {
    // ─── Constructor ───────────────────────────────────────────────────────
    /**
     * Creates a Feature bound to the given namespace.
     *
     * Called only by `Application.start()`, which passes the manifest key.
     *
     * @throws `BonsaiNamespaceError` when the namespace is invalid or reserved.
     */
    constructor(namespace) {
        _Feature_instances.add(this);
        _Feature_namespace.set(this, void 0);
        _Feature_entity.set(this, null);
        // A class provided by the framework (static `framework`, e.g. the router) may take a reserved namespace.
        // The Application manifest still refuses a reserved key: only the Application instantiates it (I71).
        assertValidNamespace(namespace, {
            framework: new.target.framework === true
        });
        __classPrivateFieldSet(this, _Feature_namespace, namespace, "f");
    }
    // ─── Public API ────────────────────────────────────────────────────────
    /**
     * Namespace of this instance — immutable, set by the constructor.
     */
    get namespace() {
        return __classPrivateFieldGet(this, _Feature_namespace, "f");
    }
    /**
     * Access to the Entity description and read methods (I6 — exclusive owner).
     * `protected`: only the Feature and its subclasses reach it. Its `state` is
     * readable only inside a handler; mutation goes through `context.mutate`.
     */
    get entity() {
        if (__classPrivateFieldGet(this, _Feature_entity, "f") === null) {
            throw new BonsaiError("NOT_STARTED", `"${__classPrivateFieldGet(this, _Feature_namespace, "f")}": the Entity exists only once the Feature is started by its Application (I94).`);
        }
        return __classPrivateFieldGet(this, _Feature_entity, "f");
    }
    // ─── Lifecycle hooks ───────────────────────────────────────────────────
    /**
     * Hook called inside the startup unit, after the Entity exists (I56).
     * Override it in subclasses. It receives the same context as a handler.
     */
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    onInit(_context) {
        // Default no-op — subclasses override
    }
    // ─── Framework description (internal) ──────────────────────────────────
    /**
     * @param serverState — the state the server rendered for this namespace
     *   (ADR-24 H5, ADR-39): it replaces `defineInitialState()` as the initial
     *   state of the Entity, without any Event; the kernel freezes it and the
     *   schema and invariants check it at the end of startup (A4.a, G7).
     */
    [(_Feature_namespace = new WeakMap(), _Feature_entity = new WeakMap(), _Feature_instances = new WeakSet(), DESCRIBE)](serverState) {
        const namespace = __classPrivateFieldGet(this, _Feature_namespace, "f");
        // I22 — 1:1 Entity creation through the Entity getter (ADR-09)
        const EntityClass = this.Entity;
        const entity = new EntityClass();
        __classPrivateFieldSet(this, _Feature_entity, entity, "f");
        const definition = describeEntity(entity);
        const methods = __classPrivateFieldGet(this, _Feature_instances, "m", _Feature_methodNames).call(this);
        __classPrivateFieldGet(this, _Feature_instances, "m", _Feature_checkEntityHandlers).call(this, methods, definition.initial);
        const token = this.constructor.channel;
        const events = token?.events ?? [];
        const commands = {};
        const queries = {};
        const listens = [];
        const self = this;
        // Handler auto-discovery (I48)
        for (const method of methods) {
            let match = method.match(/^on([A-Z][a-zA-Z]*)Command$/);
            if (match) {
                commands[lowerFirst(match[1])] = (payload, context) => __classPrivateFieldGet(this, _Feature_instances, "m", _Feature_run).call(this, context, () => self[method](payload, __classPrivateFieldGet(this, _Feature_instances, "m", _Feature_featureContext).call(this, context)));
                continue;
            }
            match = method.match(/^on([A-Z][a-zA-Z]*)Query$/);
            if (match) {
                queries[lowerFirst(match[1])] = (params, context) => __classPrivateFieldGet(this, _Feature_instances, "m", _Feature_run).call(this, context, () => self[method](params, __classPrivateFieldGet(this, _Feature_instances, "m", _Feature_queryContext).call(this, context)));
            }
        }
        const dependencies = this.dependencies;
        // Subscriptions to the declared external Channels, Features and adapters (C3, I2, I48)
        for (const external of [...(dependencies.listens ?? []), ...(dependencies.adapters?.listens ?? [])]) {
            const channelPascal = external.namespace[0].toUpperCase() + external.namespace.slice(1);
            const prefix = `on${channelPascal}`;
            for (const method of methods) {
                if (!method.startsWith(prefix) || !method.endsWith("Event"))
                    continue;
                const eventPascal = method.slice(prefix.length, -"Event".length);
                if (eventPascal.length === 0)
                    continue;
                listens.push({
                    namespace: external.namespace,
                    event: lowerFirst(eventPascal),
                    handler: (payload, context) => __classPrivateFieldGet(this, _Feature_instances, "m", _Feature_run).call(this, context, () => self[method](payload, __classPrivateFieldGet(this, _Feature_instances, "m", _Feature_featureContext).call(this, context)))
                });
            }
        }
        return {
            name: namespace,
            channel: { namespace, events, commands, queries },
            queriedNamespaces: [
                ...(dependencies.queries ?? []),
                ...(dependencies.adapters?.queries ?? [])
            ]
                .map((token) => token.namespace),
            listens,
            locals: {
                // ADR-40: a restoration of the DevTools, admitted with an unknown antecedent.
                [RESTORE_ENTITY]: (state, context) => restoreEntity(context, ENTITY_UPDATED, state),
                [ENTITY_UPDATED]: (event, context) => __classPrivateFieldGet(this, _Feature_instances, "m", _Feature_run).call(this, context, () => __classPrivateFieldGet(this, _Feature_instances, "m", _Feature_dispatchEntityEvent).call(this, event, __classPrivateFieldGet(this, _Feature_instances, "m", _Feature_featureContext).call(this, context)))
            },
            entity: serverState === undefined
                ? definition
                : { ...definition, initial: serverState.state },
            init: (context) => __classPrivateFieldGet(this, _Feature_instances, "m", _Feature_run).call(this, context, () => this.onInit(__classPrivateFieldGet(this, _Feature_instances, "m", _Feature_featureContext).call(this, context))),
            dependsOn: (dependencies.dependsOn ?? []).map((token) => token.namespace)
        };
    }
}
_a = Feature, _Feature_methodNames = function _Feature_methodNames() {
    const names = new Set();
    for (let prototype = Object.getPrototypeOf(this); prototype !== null && prototype !== _a.prototype; prototype = Object.getPrototypeOf(prototype)) {
        for (const name of Object.getOwnPropertyNames(prototype))
            names.add(name);
    }
    return [...names];
}, _Feature_run = function _Feature_run(context, action) {
    const entity = __classPrivateFieldGet(this, _Feature_entity, "f");
    const restore = bindEntityState(entity, () => context.state());
    try {
        return action();
    }
    finally {
        restore();
    }
}, _Feature_queryContext = function _Feature_queryContext(context) {
    // The tokens are restricted by the type (P2, I17); the kernel checks the namespace again.
    const query = (token, name, params) => context.query(token.namespace, name, params);
    return {
        cause: context.cause,
        query: query
    };
}, _Feature_featureContext = function _Feature_featureContext(context) {
    const mutate = entityMutation(context, ENTITY_UPDATED);
    // The tokens are restricted by the type (ADR-36, D17); checked again here, a
    // Feature addressing a Command elsewhere than to a declared adapter of the domain.
    const triggered = new Set((this.dependencies.adapters?.triggers ?? []).map((token) => token.namespace));
    const trigger = (token, command, payload) => {
        if (!triggered.has(token.namespace)) {
            throw new BonsaiError("UNDECLARED_DEPENDENCY", `Feature "${__classPrivateFieldGet(this, _Feature_namespace, "f")}" addresses "${token.namespace}:${command}" without declaring it ` +
                `in \`adapters.triggers\`. A Feature commands only the adapters of the domain it declares (D17).`);
        }
        context.trigger(token.namespace, command, payload);
    };
    const featureContext = {
        ...__classPrivateFieldGet(this, _Feature_instances, "m", _Feature_queryContext).call(this, context),
        emit: (event, payload) => context.emit(event, payload),
        mutate: mutate
    };
    // Present only when the Feature commands an adapter of the domain: otherwise it commands nothing (D17).
    return triggered.size > 0
        ? { ...featureContext, trigger: trigger }
        : featureContext;
}, _Feature_checkEntityHandlers = function _Feature_checkEntityHandlers(methods, initial) {
    const stateKeys = new Set(Object.keys(initial));
    for (const method of methods) {
        const match = method.match(/^on([A-Z][a-zA-Z]*)EntityUpdated$/);
        if (!match || match[1] === "Any")
            continue;
        const key = lowerFirst(match[1]);
        hardInvariant(stateKeys.has(key), {
            message: `Feature "${__classPrivateFieldGet(this, _Feature_namespace, "f")}" declares entity handler "${method}" for unknown key "${key}"`,
            invariant: "UNKNOWN_ENTITY_KEY",
            component: __classPrivateFieldGet(this, _Feature_namespace, "f")
        });
    }
}, _Feature_dispatchEntityEvent = function _Feature_dispatchEntityEvent(event, context) {
    const self = this;
    for (const key of [...event.changedKeys].sort()) {
        const handlerName = `on${key[0].toUpperCase()}${key.slice(1)}EntityUpdated`;
        if (typeof self[handlerName] !== "function")
            continue;
        const keyPatches = event.patches.filter((patch) => String(patch.path[0]) === key);
        const previous = event.previousState[key];
        const next = event.nextState[key];
        self[handlerName](previous, next, keyPatches, context);
    }
    if (typeof self["onAnyEntityUpdated"] === "function") {
        self["onAnyEntityUpdated"](event, context);
    }
};

export { BonsaiNamespaceError, Feature, RESERVED_NAMESPACES, RESTORE_ENTITY, assertValidNamespace, describeFeature, isCamelCaseNamespace, isReservedNamespace, mergeConsumedChannels };

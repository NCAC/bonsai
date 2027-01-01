/**
 * @bonsai/application - Version 1.0.0-rc.1
 * Bundled by Bonsai Build System
 * Date: 2027-01-01T20:45:29.207Z
 */
import { BonsaiError, isDev } from '@bonsai/error';
import { BonsaiNamespaceError, RESTORE_ENTITY, describeFeature, assertValidNamespace } from '@bonsai/feature';
import { AdapterBase, ScopedAdapter, claimHost } from '@bonsai/host';
import { reportToConsole, Root, describeComponent } from '@bonsai/kernel';
import { RouterFeature } from '@bonsai/router';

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

const isInstance = (adapter) => "adapter" in adapter;
const isScoped = (adapter) => adapter.prototype instanceof ScopedAdapter;
/**
 * Resolves the declared adapters and checks the host as a whole.
 *
 * @throws BonsaiError `NOT_AN_ADAPTER` — a class that does not extend the base of `@bonsai/host`
 * @throws BonsaiError `SCOPE_REQUIRED` — a category of several instances listed without `scope`
 * @throws BonsaiError `DUPLICATE_ADAPTER` — two instances of a category of single instance (A5.d, D7)
 * @throws BonsaiError `DUPLICATE_NAMESPACE` — two adapters with the same namespace
 * @throws BonsaiError `OVERLAPPING_PERIMETERS` — a perimeter extends another of its category (A1)
 */
function resolveAdapters(adapters) {
    const resolved = adapters.map((declared) => {
        const adapter = isInstance(declared) ? declared.adapter : declared;
        if (!(adapter.prototype instanceof AdapterBase)) {
            throw new BonsaiError("NOT_AN_ADAPTER", `${adapter.name ?? "this class"} is not an adapter of the host (ADR-36)`);
        }
        const scoped = isScoped(adapter);
        if (scoped && !isInstance(declared)) {
            throw new BonsaiError("SCOPE_REQUIRED", `the adapters of the category "${adapter.category}" have several instances`, { suggestion: `Declare each with \`${adapter.name}.scope(namespace, params)\`.` });
        }
        return {
            instance: new adapter(),
            category: adapter.category,
            namespace: isInstance(declared)
                ? declared.namespace
                : adapter.channel.namespace,
            params: isInstance(declared) ? declared.params : {},
            scoped
        };
    });
    const categories = new Set();
    const namespaces = new Set();
    const perimeters = new Map();
    for (const { instance, category, namespace, params, scoped } of resolved) {
        if (!scoped && categories.has(category)) {
            throw new BonsaiError("DUPLICATE_ADAPTER", `two adapters of the category "${category}": a source of the host is admitted by one instance only (A5.d, D7)`);
        }
        categories.add(category);
        if (namespaces.has(namespace)) {
            throw new BonsaiError("DUPLICATE_NAMESPACE", `two adapters are declared under the namespace "${namespace}"`);
        }
        namespaces.add(namespace);
        if (!scoped)
            continue;
        const perimeter = instance.constructor.perimeter(params);
        const known = perimeters.get(category) ?? [];
        const overlapping = known.find((other) => other.perimeter.startsWith(perimeter) || perimeter.startsWith(other.perimeter));
        if (overlapping !== undefined) {
            throw new BonsaiError("OVERLAPPING_PERIMETERS", `the perimeters "${overlapping.perimeter}" (${overlapping.namespace}) and "${perimeter}" (${namespace}) ` +
                `of the category "${category}" overlap: no prefix may extend another (A1)`);
        }
        perimeters.set(category, [...known, { namespace, perimeter }]);
    }
    return resolved.map(({ instance, category, namespace, params }) => ({
        instance,
        category,
        namespace,
        params
    }));
}
/**
 * B.2, B.3, ADR-37 — what a root reserves on its host for its adapters: the
 * categories of one instance per host, and the perimeters of its instances.
 */
function hostClaims(adapters) {
    return adapters.map(({ instance, category, namespace, params }) => {
        const adapter = instance.constructor;
        return {
            category,
            namespace,
            perHost: adapter.perHost,
            perimeter: isScoped(adapter)
                ? adapter.perimeter(params)
                : null
        };
    });
}
/**
 * I70 — every dependency of an adapter names a Channel of the root.
 *
 * @throws BonsaiNamespaceError `NAMESPACE_UNKNOWN_REFERENCE`
 */
function checkAdapterDependencies(adapters, known) {
    for (const { instance, namespace } of adapters) {
        const { listens = [], queries = [], triggers = [] } = instance
            .dependencies;
        for (const token of [...listens, ...queries, ...triggers]) {
            if (!known.has(token.namespace)) {
                throw new BonsaiNamespaceError("NAMESPACE_UNKNOWN_REFERENCE", `Adapter "${namespace}" declares unknown channel "${token.namespace}". ` +
                    `Known namespaces: ${[...known].join(", ")}`);
            }
        }
    }
}
/**
 * ADR-36, A4.b — a Feature reaches adapters only under `adapters`, and only
 * adapters of the domain; a Feature's Channel is never under `adapters`.
 * Rechecked here: a cast could defeat the types (I66).
 *
 * @throws BonsaiError `ADAPTER_OUTSIDE_ADAPTERS`, `NOT_A_DOMAIN_ADAPTER`
 */
function checkFeatureAdapterReferences(feature, dependencies, adapters) {
    const parts = new Map(adapters.map(({ instance, namespace }) => [namespace, instance.constructor.part]));
    const { listens = [], queries = [], adapters: declared = {} } = dependencies;
    for (const token of [...listens, ...queries]) {
        if (parts.has(token.namespace)) {
            throw new BonsaiError("ADAPTER_OUTSIDE_ADAPTERS", `Feature "${feature}" declares the adapter "${token.namespace}" outside \`adapters\`.`, { component: feature });
        }
    }
    const { listens: heard = [], queries: asked = [], triggers = [] } = declared;
    for (const token of [...heard, ...asked, ...triggers]) {
        const part = parts.get(token.namespace);
        if (part !== undefined && part !== "domain") {
            throw new BonsaiError("NOT_A_DOMAIN_ADAPTER", `Feature "${feature}" declares "${token.namespace}", an adapter of the user interface. ` +
                `A Feature reaches only the adapters of the domain (A4.b).`);
        }
        if (part === undefined) {
            throw new BonsaiError("NOT_A_DOMAIN_ADAPTER", `Feature "${feature}" declares "${token.namespace}" under \`adapters\`, which is not an adapter of this application.`);
        }
    }
}

/** Creates the DevTools of an Application, reading its root once started (ADR-40). */
function createDevTools(rootOf) {
    const listeners = new Set();
    const started = () => {
        const root = rootOf();
        if (root === null) {
            throw new BonsaiError("NOT_STARTED", "the DevTools need a started Application");
        }
        return root;
    };
    const refuse = (reason, cause) => {
        throw new BonsaiError("INVALID_SNAPSHOT", `the snapshot cannot be restored: ${reason}`, { cause });
    };
    const devTools = Object.freeze({
        onTrace: (listener) => {
            listeners.add(listener);
            return () => {
                listeners.delete(listener);
            };
        },
        getChannelRegistry: () => started().inspect().channels(),
        getCausalChain: (contextId) => {
            const chain = new Set([contextId]);
            return started().trace.filter((entry) => {
                if (!("context" in entry))
                    return false;
                const { id, parentId } = entry.context;
                if (chain.has(id) || (parentId !== null && chain.has(parentId))) {
                    chain.add(id);
                    return true;
                }
                return false;
            });
        },
        getErrors: (code) => started().trace.filter((entry) => entry.type === "unit-failed" &&
            (code === undefined || entry.error?.code === code)),
        getSnapshot: () => Object.freeze({ entities: Object.freeze(started().inspect().entities()) }),
        restoreSnapshot: (snapshot) => {
            const root = started();
            const inspection = root.inspect();
            const entities = snapshot?.entities;
            if (entities === null || typeof entities !== "object")
                refuse("it has no `entities`");
            const living = inspection.entities();
            const restorations = Object.entries(entities).map(([namespace, state]) => {
                const owner = inspection.ownerOf(namespace);
                if (owner === null || !(namespace in living)) {
                    refuse(`"${namespace}" names no Entity of this root`);
                }
                let json;
                try {
                    json = JSON.stringify(state);
                }
                catch (error) {
                    refuse(`the state of "${namespace}" is not JSON`, error);
                }
                if (json === undefined)
                    refuse(`the state of "${namespace}" is not JSON`);
                const failure = inspection.checkEntity(namespace, state);
                if (failure !== null) {
                    refuse(`the state of "${namespace}" breaks its Entity`, failure.error);
                }
                return { owner: owner, state: JSON.parse(json) };
            });
            // Checked whole: now admitted, each in the unit of its Feature (G7).
            for (const { owner, state } of restorations) {
                root.admit(owner, {
                    local: RESTORE_ENTITY,
                    payload: state,
                    admission: { kind: "unknown" }
                });
            }
        }
    });
    const sink = (entry) => {
        for (const listener of listeners) {
            try {
                listener(entry);
            }
            catch {
                // A listener is technical: its failure changes nothing in the model (O2).
            }
        }
    };
    return { devTools, sink };
}

var _Application_instances, _Application_manifest, _Application_components, _Application_causalBound, _Application_onTrace, _Application_foundation, _Application_document, _Application_anchor, _Application_router, _Application_adapters, _Application_stop, _Application_release, _Application_started, _Application_root, _Application_featureInstances, _Application_serverState, _Application_traceLimit, _Application_devTools, _Application_startRoot, _Application_traceSink, _Application_validateManifest;
/**
 * The Application: the single entry point of a Bonsai program. It takes the
 * Manifest of the Features and the Foundation, starts the root (§2.5, C.1),
 * adopts the state rendered by the server (ADR-24), and stops everything.
 */
class Application {
    constructor(options) {
        _Application_instances.add(this);
        _Application_manifest.set(this, void 0);
        _Application_components.set(this, void 0);
        _Application_causalBound.set(this, void 0);
        _Application_onTrace.set(this, void 0);
        _Application_foundation.set(this, void 0);
        _Application_document.set(this, void 0);
        _Application_anchor.set(this, void 0);
        _Application_router.set(this, void 0);
        _Application_adapters.set(this, void 0);
        _Application_stop.set(this, new AbortController());
        /** Releases what this root reserved on its host (B.2, B.3); nothing before start(). */
        _Application_release.set(this, () => undefined);
        _Application_started.set(this, false);
        _Application_root.set(this, null);
        _Application_featureInstances.set(this, []);
        /** The state rendered by the server, by namespace (ADR-24 H5); only during start(). */
        _Application_serverState.set(this, null);
        _Application_traceLimit.set(this, void 0);
        /** The DevTools and the sink of their listeners, if enabled (ADR-40). */
        _Application_devTools.set(this, void 0);
        __classPrivateFieldSet(this, _Application_manifest, options?.features ?? {}, "f");
        __classPrivateFieldSet(this, _Application_components, options?.components ?? [], "f");
        __classPrivateFieldSet(this, _Application_causalBound, options?.causalBound ?? 50, "f");
        __classPrivateFieldSet(this, _Application_onTrace, options?.onTrace === undefined
            ? (isDev() ? (entry) => reportToConsole(entry) : null)
            : options.onTrace, "f");
        __classPrivateFieldSet(this, _Application_traceLimit, options?.traceLimit, "f");
        __classPrivateFieldSet(this, _Application_devTools, options?.devTools === true ? createDevTools(() => __classPrivateFieldGet(this, _Application_root, "f")) : null, "f");
        __classPrivateFieldSet(this, _Application_foundation, options?.foundation ?? null, "f");
        __classPrivateFieldSet(this, _Application_document, options?.document, "f");
        __classPrivateFieldSet(this, _Application_anchor, options?.anchor, "f");
        __classPrivateFieldSet(this, _Application_router, options?.router ?? false, "f");
        __classPrivateFieldSet(this, _Application_adapters, resolveAdapters(options?.adapters ?? []), "f");
        if (__classPrivateFieldGet(this, _Application_foundation, "f") !== null && __classPrivateFieldGet(this, _Application_document, "f") === undefined) {
            throw new BonsaiError("MISSING_DOCUMENT", "a `foundation` needs the host `document` it renders in");
        }
        if (__classPrivateFieldGet(this, _Application_adapters, "f").length > 0 && __classPrivateFieldGet(this, _Application_document, "f") === undefined) {
            throw new BonsaiError("MISSING_DOCUMENT", "`adapters` need the host `document` they observe");
        }
    }
    // ─── Public API ────────────────────────────────────────────────────────
    /**
     * Phased bootstrap (ADR-07, ADR-09). Can only be called once.
     *
     * @throws when called twice (no re-bootstrap)
     * @throws `BonsaiNamespaceError` when the manifest breaks the invariants
     *   (runtime safety net — compile time should already have caught it
     *   through `StrictManifest<TManifest>`).
     * @throws `ManifestError` when the initial Query dependencies are cyclic (C.1).
     * @throws `StartupError` when a Feature fails during startup: the model
     *   under construction is abandoned (§2.5).
     */
    start(options = {}) {
        if (__classPrivateFieldGet(this, _Application_started, "f")) {
            throw new BonsaiError("ALREADY_STARTED", "Cannot start() — already started");
        }
        __classPrivateFieldSet(this, _Application_serverState, options.serverState ?? null, "f");
        // ── Phase 0a — format + channel validation (ADR-08 — I70/I71/I73) ───
        __classPrivateFieldGet(this, _Application_instances, "m", _Application_validateManifest).call(this);
        __classPrivateFieldSet(this, _Application_started, true, "f");
        const entries = Object.entries(__classPrivateFieldGet(this, _Application_manifest, "f"));
        // ── Phase 0b — pure instantiation ───────────────────────────────────
        // The Feature ctor is inert (I94): assertValidNamespace + #namespace.
        for (const [namespace, FeatureClass] of entries) {
            __classPrivateFieldGet(this, _Application_featureInstances, "f").push(new FeatureClass(namespace));
        }
        // ── Phase 0c — cross-reference validation from the instances (I70) ───
        const known = new Set(entries.map(([namespace]) => namespace));
        if (__classPrivateFieldGet(this, _Application_router, "f"))
            known.add("router");
        for (const { namespace } of __classPrivateFieldGet(this, _Application_adapters, "f"))
            known.add(namespace);
        checkAdapterDependencies(__classPrivateFieldGet(this, _Application_adapters, "f"), known);
        for (const [index, [ownNamespace]] of entries.entries()) {
            const dependencies = __classPrivateFieldGet(this, _Application_featureInstances, "f")[index].dependencies;
            const { listens = [], queries = [], dependsOn = [], adapters = {} } = dependencies;
            checkFeatureAdapterReferences(ownNamespace, dependencies, __classPrivateFieldGet(this, _Application_adapters, "f"));
            // C.1, ADR-37: a Feature may wait for a queried Feature or a queried adapter of the domain.
            const queried = new Set([...queries, ...(adapters.queries ?? [])].map((token) => token.namespace));
            for (const dependency of dependsOn) {
                // C.1: an initial dependency is a Query made at startup, so it must be a declared one.
                if (!queried.has(dependency.namespace)) {
                    throw new BonsaiNamespaceError("FEATURE_DEPENDENCY_NOT_QUERIED", `Feature "${ownNamespace}" depends on "${dependency.namespace}" for its startup but does not declare it in \`queries\` or \`adapters.queries\`.`);
                }
            }
            const references = [
                ...listens,
                ...queries,
                ...dependsOn,
                ...(adapters.listens ?? []),
                ...(adapters.queries ?? []),
                ...(adapters.triggers ?? [])
            ].map((token) => token.namespace);
            for (const reference of references) {
                if (!known.has(reference)) {
                    throw new BonsaiNamespaceError("NAMESPACE_UNKNOWN_REFERENCE", `Feature "${ownNamespace}" declares unknown channel "${reference}". ` +
                        `Known namespaces: ${[...known].join(", ")}`);
                }
            }
        }
        // The Feature of navigation is provided by the framework, outside the manifest (D15, I71).
        const framework = __classPrivateFieldGet(this, _Application_router, "f") ? [new RouterFeature("router")] : [];
        // ADR-39: a state for a namespace that names no Feature is a mistake, not a silent no-op.
        if (__classPrivateFieldGet(this, _Application_serverState, "f") !== null) {
            const known = new Set([...__classPrivateFieldGet(this, _Application_featureInstances, "f"), ...framework].map((instance) => instance.namespace));
            const unknown = Object.keys(__classPrivateFieldGet(this, _Application_serverState, "f")).filter((namespace) => !known.has(namespace));
            if (unknown.length > 0) {
                throw new BonsaiError("UNKNOWN_SERVER_STATE", `serverState names no Feature: ${unknown.map((name) => `"${name}"`).join(", ")} (ADR-24 H5)`);
            }
        }
        // B.2, B.3, ADR-37: the categories of one instance per host and the perimeters
        // are reserved against the other roots of the host, before any effect.
        if (__classPrivateFieldGet(this, _Application_document, "f") !== undefined && __classPrivateFieldGet(this, _Application_adapters, "f").length > 0) {
            __classPrivateFieldSet(this, _Application_release, claimHost(__classPrivateFieldGet(this, _Application_document, "f"), this, hostClaims(__classPrivateFieldGet(this, _Application_adapters, "f"))), "f");
        }
        try {
            __classPrivateFieldGet(this, _Application_instances, "m", _Application_startRoot).call(this, framework);
        }
        catch (error) {
            __classPrivateFieldGet(this, _Application_release, "f").call(this); // a root abandoned at startup reserves nothing (§2.5)
            throw error;
        }
    }
    /** The communication root (one per Application, G6); `null` before start(). */
    get root() {
        return __classPrivateFieldGet(this, _Application_root, "f");
    }
    /** The DevTools (ADR-40): with the option `devTools`, `null` otherwise. */
    get devTools() {
        return __classPrivateFieldGet(this, _Application_devTools, "f")?.devTools ?? null;
    }
    /**
     * Removes the observers that Bonsai registered on the host (B.2). The model
     * is not destroyed: this is the only part of a stop that exists yet.
     */
    stop() {
        __classPrivateFieldGet(this, _Application_stop, "f").abort();
        __classPrivateFieldGet(this, _Application_release, "f").call(this);
    }
    /** Whether the application has started. */
    get started() {
        return __classPrivateFieldGet(this, _Application_started, "f");
    }
}
_Application_manifest = new WeakMap(), _Application_components = new WeakMap(), _Application_causalBound = new WeakMap(), _Application_onTrace = new WeakMap(), _Application_foundation = new WeakMap(), _Application_document = new WeakMap(), _Application_anchor = new WeakMap(), _Application_router = new WeakMap(), _Application_adapters = new WeakMap(), _Application_stop = new WeakMap(), _Application_release = new WeakMap(), _Application_started = new WeakMap(), _Application_root = new WeakMap(), _Application_featureInstances = new WeakMap(), _Application_serverState = new WeakMap(), _Application_traceLimit = new WeakMap(), _Application_devTools = new WeakMap(), _Application_instances = new WeakSet(), _Application_startRoot = function _Application_startRoot(framework) {
    __classPrivateFieldSet(this, _Application_root, new Root({
        causalBound: __classPrivateFieldGet(this, _Application_causalBound, "f"),
        ...__classPrivateFieldGet(this, _Application_instances, "m", _Application_traceSink).call(this),
        ...(__classPrivateFieldGet(this, _Application_traceLimit, "f") === undefined ? {} : { traceLimit: __classPrivateFieldGet(this, _Application_traceLimit, "f") }),
        ...(__classPrivateFieldGet(this, _Application_document, "f") === undefined ? {} : { document: __classPrivateFieldGet(this, _Application_document, "f") })
    }), "f");
    // Features first (I56), then the adapters of the host, then the Foundation, then the other components.
    const adapters = __classPrivateFieldGet(this, _Application_adapters, "f").map(({ instance, namespace, params }) => describeComponent(instance, {
        namespace,
        params,
        root: __classPrivateFieldGet(this, _Application_root, "f"),
        document: __classPrivateFieldGet(this, _Application_document, "f"),
        signal: __classPrivateFieldGet(this, _Application_stop, "f").signal
    }));
    const foundation = __classPrivateFieldGet(this, _Application_foundation, "f") === null
        ? []
        : [describeComponent(new (__classPrivateFieldGet(this, _Application_foundation, "f"))(), { anchor: __classPrivateFieldGet(this, _Application_anchor, "f") })];
    __classPrivateFieldGet(this, _Application_root, "f").startFromManifest([
        ...[...__classPrivateFieldGet(this, _Application_featureInstances, "f"), ...framework].map((instance) => {
            const serverState = __classPrivateFieldGet(this, _Application_serverState, "f");
            return serverState !== null &&
                Object.prototype.hasOwnProperty.call(serverState, instance.namespace)
                ? describeFeature(instance, { state: serverState[instance.namespace] })
                : describeFeature(instance);
        }),
        ...adapters,
        ...foundation,
        ...__classPrivateFieldGet(this, _Application_components, "f")
    ]);
}, _Application_traceSink = function _Application_traceSink() {
    const own = __classPrivateFieldGet(this, _Application_onTrace, "f");
    const devTools = __classPrivateFieldGet(this, _Application_devTools, "f")?.sink ?? null;
    if (devTools === null)
        return own === null ? {} : { onTrace: own };
    return {
        onTrace: (entry) => {
            try {
                own?.(entry);
            }
            finally {
                devTools(entry);
            }
        }
    };
}, _Application_validateManifest = function _Application_validateManifest() {
    const namespaces = Object.keys(__classPrivateFieldGet(this, _Application_manifest, "f"));
    // I21/I57/I71 — delegates to assertValidNamespace
    for (const namespace of namespaces) {
        assertValidNamespace(namespace);
    }
    for (const [ownNamespace, FeatureClass] of Object.entries(__classPrivateFieldGet(this, _Application_manifest, "f"))) {
        const featureClass = FeatureClass;
        const token = featureClass.channel;
        if (token === undefined ||
            token === null ||
            typeof token !== "object" ||
            typeof token.namespace !== "string") {
            throw new BonsaiNamespaceError("FEATURE_MISSING_CHANNEL", `Feature "${ownNamespace}" does not declare \`static readonly channel: ` +
                `TChannelToken<TChannel, "${ownNamespace}">\` (I73 — ADR-14)`, {
                suggestion: `Add \`static readonly channel = { namespace: "${ownNamespace}" }\` to the class.`
            });
        }
        if (token.namespace !== ownNamespace) {
            throw new BonsaiNamespaceError("FEATURE_CHANNEL_NAMESPACE_MISMATCH", `Feature registered under "${ownNamespace}" declares ` +
                `channel.namespace="${token.namespace}" — must match the manifest ` +
                `key (I22, I73). The channel token namespace and the manifest key ` +
                `are the authoritative identity of the Feature.`);
        }
    }
};

export { Application };

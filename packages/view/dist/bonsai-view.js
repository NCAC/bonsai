/**
 * @bonsai/view - Version 0.2.0
 * Bundled by Bonsai Build System
 * Date: 2026-11-18T06:26:05.295Z
 */
import { describeComponent, DESCRIBE } from '@bonsai/kernel';
import { BonsaiError } from '@bonsai/error';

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

/**
 * Handler names of a View, by the I48 convention. Single place where the
 * convention is written: the description, the fact dispatch and the error
 * messages all derive the name from here.
 */
const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);
/** I48 UI — handler of a host fact: `on{UiKey}{DomEvent}` (`onAddButtonClick`). */
function uiHandlerName(uiKey, domEvent) {
    return `on${capitalize(uiKey)}${capitalize(domEvent)}`;
}
/** I48 channel — handler of an external Event: `on{Namespace}{Event}Event` (`onCartItemAddedEvent`). */
function channelHandlerName(namespace, event) {
    return `on${capitalize(namespace)}${capitalize(event)}Event`;
}
/**
 * Names of the methods an instance inherits from its subclasses, up to (and
 * excluding) the abstract base: the candidates for I48 handler discovery.
 */
function declaredMethodNames(instance, base) {
    const names = new Set();
    for (let prototype = Object.getPrototypeOf(instance); prototype !== null && prototype !== base; prototype = Object.getPrototypeOf(prototype)) {
        for (const name of Object.getOwnPropertyNames(prototype))
            names.add(name);
    }
    return [...names];
}

/**
 * Builds the DOM admissions given to the kernel from the declared `uiEvents`
 * (I48 UI, I84, D20, ADR-23): one admission per host event type, with the keys
 * and selectors it covers, the default actions it cancels and the values
 * captured with its facts. A missing handler or an inconsistent declaration is
 * an error at description.
 */
function admitDomEvents(parameters) {
    const { uiEvents, selectors, methods, component } = parameters;
    const domTypes = new Map();
    const cancelled = new Map();
    // ADR-23, C.5 — values captured with the facts of a key.
    const captured = {};
    for (const [uiKey, entry] of Object.entries(uiEvents)) {
        const data = entry.data ?? [];
        for (const name of data) {
            if (!/^[a-z][a-zA-Z]*$/.test(name)) {
                throw new BonsaiError("MALFORMED_DATA_NAME", `ui.${uiKey} captures "${name}"; a captured name is camelCase letters (itemId → data-item-id).`, { component });
            }
        }
        if (data.length > 0) {
            if (entry.events.length === 0) {
                throw new BonsaiError("DATA_WITHOUT_EVENT", `ui.${uiKey} captures ${data.join(", ")} but declares no event: no fact would carry them.`, { component });
            }
            captured[uiKey] = [...data];
        }
        if (entry.events.length === 0)
            continue;
        const selector = selectors[uiKey];
        if (selector === undefined) {
            throw new BonsaiError("MISSING_UI_ELEMENT", `UI key "${uiKey}" declared in uiEvents but missing in uiElements.`);
        }
        for (const domEvent of entry.events) {
            const handlerName = uiHandlerName(uiKey, domEvent);
            if (!methods.includes(handlerName)) {
                throw new BonsaiError("MISSING_HANDLER", `Missing handler "${handlerName}" for declared event "${domEvent}" on ui.${uiKey}. ` +
                    `Add the method or remove "${domEvent}" from uiEvents.${uiKey}.events.`);
            }
            const keys = domTypes.get(domEvent) ?? {};
            keys[uiKey] = selector;
            domTypes.set(domEvent, keys);
        }
        // D20 — the default action is cancelled by declaration only, for a declared event.
        for (const domEvent of entry.cancelDefault ?? []) {
            if (!entry.events.includes(domEvent)) {
                throw new BonsaiError("UNDECLARED_DEFAULT_CANCEL", `ui.${uiKey} cancels the default action of "${domEvent}", which it does not declare in events (D20).`);
            }
            const keys = cancelled.get(domEvent) ?? [];
            keys.push(uiKey);
            cancelled.set(domEvent, keys);
        }
    }
    const dom = {};
    for (const [type, keys] of domTypes) {
        const cancelDefault = cancelled.get(type);
        dom[type] = cancelDefault === undefined ? { local: "fact", keys, data: captured } : { local: "fact", keys, cancelDefault, data: captured };
    }
    return dom;
}

/**
 * Builds the description given to the kernel (I48): the DOM admissions, one
 * handler per listened Event, the fact dispatch and the creation of the part.
 * The View keeps its state; what it must do with it comes in as `run` and
 * `projectBindings`.
 */
function describeView(parameters) {
    const { component, features, uiEvents, selectors, initial, bindings, composers, methods, receiver, run, eventContext, factContext, projectBindings } = parameters;
    // I48 UI — one handler per declared (key, event); a missing one is a safety net (I84).
    const dom = admitDomEvents({ uiEvents, selectors, methods, component });
    // I48 channel — on{NS}{Event}Event for each listened Event, then one pass
    // on the bindings it re-runs (ADR-26). The handler is optional for an
    // Event cited in an `on` (I82 amended).
    const listens = [];
    for (const [namespace, entry] of Object.entries(features)) {
        for (const event of entry.listens) {
            const handlerName = channelHandlerName(namespace, event);
            const rerun = bindings.filter((binding) => binding.on.includes(`${namespace}:${event}`));
            const handler = typeof receiver[handlerName] === "function" ? receiver[handlerName] : null;
            if (handler === null && rerun.length === 0) {
                throw new BonsaiError("MISSING_HANDLER", `Missing handler "${handlerName}" for declared listen "${namespace}:${event}". ` +
                    `Add the method, cite "${namespace}:${event}" in the \`on\` of a template binding, ` +
                    `or remove "${event}" from features.${namespace}.listens.`);
            }
            listens.push({
                namespace,
                event,
                handler: (payload, context) => run(context, () => {
                    if (handler !== null)
                        handler.call(receiver, payload, eventContext(context));
                    if (rerun.length > 0)
                        projectBindings(context, rerun, false);
                })
            });
        }
    }
    return {
        name: component,
        ui: true,
        dom,
        listens,
        locals: {
            fact: (payload, context) => {
                const fact = payload;
                if (fact.ui === null || !uiEvents[fact.ui]?.events.includes(fact.type))
                    return;
                const handlerName = uiHandlerName(fact.ui, fact.type);
                run(context, () => receiver[handlerName](fact, factContext(context)));
            }
        },
        init: (context) => {
            run(context, () => {
                const part = context.resolve(context.designation());
                if (initial !== "")
                    context.project(part, "template", (element) => { element.innerHTML = initial; });
                if (bindings.length > 0)
                    projectBindings(context, bindings, true, part);
                for (const [key, { slot, composer }] of Object.entries(composers())) {
                    if (key in uiEvents)
                        throw new BonsaiError("SLOT_KEY_COLLISION", `slot key "${key}" collides with a UI key (D13)`);
                    const ComposerClass = composer;
                    context.create(describeComponent(new ComposerClass()), { part: { resource: part, portion: key, host: slot } });
                }
            });
        }
    };
}

/** Splits a `"namespace:name"` key; a malformed key is an error (MALFORMED_KEY). */
function parseNamespacedKey(key) {
    const separatorIndex = key.indexOf(":");
    if (separatorIndex <= 0 || separatorIndex === key.length - 1) {
        throw new BonsaiError("MALFORMED_KEY", `Malformed namespaced key "${key}". Expected "namespace:name".`);
    }
    return { namespace: key.slice(0, separatorIndex), name: key.slice(separatorIndex + 1) };
}

/** Context given to the handler of an Event (D18): the cause and Queries, no `trigger`. */
function eventContextOf(context) {
    return {
        cause: context.cause,
        query: ((key, parameters) => {
            const { namespace, name } = parseNamespacedKey(key);
            return context.query(namespace, name, parameters);
        })
    };
}
/** Context given to the handler of a host fact: the Event context, plus `trigger`. */
function factContextOf(context) {
    return {
        ...eventContextOf(context),
        trigger: ((key, payload) => {
            const { namespace, name } = parseNamespacedKey(key);
            context.trigger(namespace, name, payload);
        })
    };
}

/** Shallow equality of two projected outputs (5-rendu §7bis R4). */
function shallowEqual(first, second) {
    if (Object.is(first, second))
        return true;
    if (typeof first !== "object" || typeof second !== "object" || first === null || second === null)
        return false;
    if (Array.isArray(first) !== Array.isArray(second))
        return false;
    const firstKeys = Object.keys(first);
    const secondKeys = Object.keys(second);
    if (firstKeys.length !== secondKeys.length)
        return false;
    const firstRecord = first;
    const secondRecord = second;
    return firstKeys.every((key) => Object.prototype.hasOwnProperty.call(secondRecord, key) && Object.is(firstRecord[key], secondRecord[key]));
}
/** Identity of a Query asked with its parameters, for one pass; `null` when not comparable. */
function queryIdentity(query, parameters) {
    try {
        return `${query}\u0000${String(JSON.stringify(parameters))}`;
    }
    catch {
        return null;
    }
}
/** Records the last projected output of a binding, undone if the unit fails (G7). */
function remember(context, projected, key, data) {
    const had = projected.has(key);
    const previous = projected.get(key);
    projected.set(key, data);
    context.journal(() => {
        if (had)
            projected.set(key, previous);
        else
            projected.delete(key);
    });
}
/** Container of a binding at engagement: the part itself, or its UI key element. */
function containerOf(root, key, selectors) {
    if (key === "root")
        return root;
    const selector = selectors[key];
    const element = root.querySelector(selector);
    if (element === null)
        throw new BonsaiError("UI_ELEMENT_NOT_FOUND", `UI element "${key}" not found with selector "${selector}" in the part`);
    return element;
}
/**
 * One pass on bindings (ADR-26): Query (once per Query and parameters),
 * `select`, skip when shallow-equal to the last projected output, then a
 * prepared projection (C.3). At creation the content is created instead.
 */
function projectBindings(parameters) {
    const { context, bindings, creation, state } = parameters;
    const part = parameters.part ?? context.resolve(context.designation());
    const results = new Map();
    for (const binding of bindings) {
        let data = undefined;
        if (binding.query !== null) {
            const { namespace, name, key } = binding.query;
            const queryParameters = typeof binding.params === "function"
                ? binding.params(context.params() ?? {})
                : binding.params;
            const identity = queryIdentity(key, queryParameters);
            let result;
            if (identity !== null && results.has(identity)) {
                result = results.get(identity);
            }
            else {
                result = context.query(namespace, name, queryParameters);
                if (identity !== null)
                    results.set(identity, result);
            }
            data = binding.select === null ? result : binding.select(result);
        }
        if (!creation && shallowEqual(state.projected.get(binding.key), data))
            continue;
        remember(context, state.projected, binding.key, data);
        const { template } = binding;
        context.project(part, `templates.${binding.key}`, (root) => {
            const container = containerOf(root, binding.key, state.selectors);
            if (creation) {
                container.replaceChildren(template.create(data));
                state.nodes.set(container, template.setup(container));
                return;
            }
            let nodes = state.nodes.get(container);
            if (nodes === undefined) {
                nodes = template.setup(container);
                state.nodes.set(container, nodes);
            }
            template.project(nodes, data);
        });
    }
}

/**
 * Checks the declared `templates` against the contract (O2, ADR-26): keys are
 * UI keys or a lone `root`, every `query` and every Event of `on` is declared,
 * a binding with a Query has a non-empty `on`.
 */
function checkTemplates(parameters) {
    const { declared, features, selectors, initial, component } = parameters;
    if (declared === null)
        return [];
    const fail = (code, message, suggestion) => {
        throw new BonsaiError(code, message, suggestion === undefined ? { component } : { component, suggestion });
    };
    const keys = Object.keys(declared);
    if (keys.includes("root")) {
        if (keys.length > 1)
            fail("ROOT_TEMPLATE_EXCLUSIVE", `templates.root covers the whole part; it excludes the keys ${keys.filter((key) => key !== "root").join(", ")}.`);
        if (initial !== "")
            fail("ROOT_TEMPLATE_EXCLUSIVE", "templates.root covers the whole part; `template` must stay empty.");
    }
    return keys.map((key) => {
        const binding = declared[key];
        if (key !== "root" && selectors[key] === undefined) {
            fail("UNKNOWN_TEMPLATE_KEY", `templates.${key} is neither a UI key nor "root".`, `Declare "${key}" in uiEvents and uiElements.`);
        }
        if (typeof binding.template?.create !== "function") {
            fail("MISSING_TEMPLATE", `templates.${key} has no template (create/setup/project).`);
        }
        if (binding.query === undefined) {
            if (binding.on !== undefined || binding.select !== undefined || binding.params !== undefined) {
                fail("MISSING_QUERY", `templates.${key} declares on, select or params without a query.`, "Add the Query that feeds it, or make it static.");
            }
            return { key, template: binding.template, query: null, params: null, on: [], select: null };
        }
        const query = parseNamespacedKey(binding.query);
        if (!features[query.namespace]?.queries.includes(query.name)) {
            fail("UNDECLARED_QUERY", `templates.${key} reads "${binding.query}", which is not declared.`, `Add "${query.name}" to features.${query.namespace}.queries.`);
        }
        const on = (binding.on ?? []);
        if (on.length === 0) {
            fail("MISSING_ON", `templates.${key} reads "${binding.query}" but no Event re-runs it.`, "List in `on` the Events that change its result.");
        }
        for (const eventKey of on) {
            const event = parseNamespacedKey(eventKey);
            if (!features[event.namespace]?.listens.includes(event.name)) {
                fail("UNDECLARED_LISTEN", `templates.${key} is re-run by "${eventKey}", which is not listened to.`, `Add "${event.name}" to features.${event.namespace}.listens.`);
            }
        }
        return {
            key,
            template: binding.template,
            query: { ...query, key: binding.query },
            params: binding.params ?? null,
            on,
            select: binding.select ?? null
        };
    });
}

/**
 * ProjectionList — keyed reconciliation of a list of items (ADR-23, 5-rendu §6).
 *
 * Used inside a `TProjectionTemplate`: built in `setup()`, reconciled in
 * `project()`. It therefore runs only when the projection is engaged, after
 * the unit validates (C.3), and adds no listener: the View's part already
 * delegates one listener per declared event type, and the item touched is
 * identified by a value captured with the fact (`data`, C.5).
 *
 * @packageDocumentation
 */
var _a$1, _ProjectionList_container, _ProjectionList_options, _ProjectionList_entries, _ProjectionList_duplicate;
/**
 * Keyed list over the element children of a container. At construction it
 * adopts the children carrying `keyAttr` — those `create()` of the template
 * just produced, or a server rendering (ADR-24) — without recreating them.
 */
class ProjectionList {
    constructor(container, options) {
        _ProjectionList_container.set(this, void 0);
        _ProjectionList_options.set(this, void 0);
        _ProjectionList_entries.set(this, new Map());
        __classPrivateFieldSet(this, _ProjectionList_container, container, "f");
        __classPrivateFieldSet(this, _ProjectionList_options, options, "f");
        for (const child of Array.from(container.children)) {
            const key = child.getAttribute(options.keyAttr);
            if (key === null)
                continue;
            if (__classPrivateFieldGet(this, _ProjectionList_entries, "f").has(key))
                throw __classPrivateFieldGet(_a$1, _a$1, "m", _ProjectionList_duplicate).call(_a$1, key);
            const el = child;
            __classPrivateFieldGet(this, _ProjectionList_entries, "f").set(key, { el, nodes: options.setup(el) });
        }
    }
    /**
     * Reconciles the container with `items`, in this order: updates known items,
     * moves only misplaced ones (`insertBefore`), creates new ones, removes the
     * elements whose key is gone. O(n) through the map of keys.
     */
    reconcile(items) {
        const { keyAttr, key, create, setup, update } = __classPrivateFieldGet(this, _ProjectionList_options, "f");
        const container = __classPrivateFieldGet(this, _ProjectionList_container, "f");
        const seen = new Set();
        let previous = null;
        items.forEach((item, index) => {
            const k = key(item);
            if (seen.has(k))
                throw __classPrivateFieldGet(_a$1, _a$1, "m", _ProjectionList_duplicate).call(_a$1, k);
            seen.add(k);
            let entry = __classPrivateFieldGet(this, _ProjectionList_entries, "f").get(k);
            if (entry === undefined) {
                const el = create(item, index);
                el.setAttribute(keyAttr, k);
                entry = { el, nodes: setup(el) };
                __classPrivateFieldGet(this, _ProjectionList_entries, "f").set(k, entry);
            }
            const expected = previous === null ? container.firstElementChild : previous.nextElementSibling;
            if (entry.el !== expected)
                container.insertBefore(entry.el, expected);
            update(entry.nodes, item, index);
            previous = entry.el;
        });
        for (const [k, entry] of __classPrivateFieldGet(this, _ProjectionList_entries, "f")) {
            if (seen.has(k))
                continue;
            entry.el.remove();
            __classPrivateFieldGet(this, _ProjectionList_entries, "f").delete(k);
        }
    }
    /** Nodes of an item by its key. */
    nodes(key) {
        return __classPrivateFieldGet(this, _ProjectionList_entries, "f").get(key)?.nodes;
    }
}
_a$1 = ProjectionList, _ProjectionList_container = new WeakMap(), _ProjectionList_options = new WeakMap(), _ProjectionList_entries = new WeakMap(), _ProjectionList_duplicate = function _ProjectionList_duplicate(key) {
    return new BonsaiError("DUPLICATE_KEY", `duplicate key "${key}" in a list.`, {
        component: "ProjectionList",
        suggestion: "Each item needs a unique key (key / keyAttr)."
    });
};

/**
 * @bonsai/view — ProjectionSwitch: conditional zone of a template (5-rendu §8.4).
 *
 * The compiled form of a Pug `if` / `else if` / `else` chain. The active
 * branch sits between two comment markers, the start one naming it:
 *
 *   <!--bonsai-if:1--> …nodes of branch 1… <!--/bonsai-if-->
 *
 * Branch `-1` is "no branch" (an `if` without `else` whose tests all fail).
 * Like `ProjectionList`, it runs only when the projection is engaged (C.3):
 * built in `setup()`, switched in `project()`. A branch switch recreates the
 * nodes of the new branch; keeping the same branch only projects it.
 *
 * @packageDocumentation
 */
var _ProjectionSwitch_instances, _a, _ProjectionSwitch_start, _ProjectionSwitch_end, _ProjectionSwitch_branch, _ProjectionSwitch_nodes, _ProjectionSwitch_first, _ProjectionSwitch_findEnd, _ProjectionSwitch_mismatch;
const START = /^bonsai-if:(-?\d+)$/;
const END = "/bonsai-if";
class ProjectionSwitch {
    /** Markers and content of a branch, as `create()` of a template inserts them. */
    static create(branch, content) {
        const fragment = document.createDocumentFragment();
        fragment.append(document.createComment(`bonsai-if:${branch}`));
        if (content !== null)
            fragment.append(content);
        fragment.append(document.createComment(END));
        return fragment;
    }
    /**
     * Adopts the markers starting at `start` and the branch they enclose —
     * produced by `create()` of the template or by a server rendering (ADR-24).
     */
    constructor(start, setup) {
        _ProjectionSwitch_instances.add(this);
        _ProjectionSwitch_start.set(this, void 0);
        _ProjectionSwitch_end.set(this, void 0);
        _ProjectionSwitch_branch.set(this, void 0);
        _ProjectionSwitch_nodes.set(this, void 0);
        const match = start instanceof Comment ? START.exec(start.data) : null;
        if (match === null)
            throw __classPrivateFieldGet(_a, _a, "m", _ProjectionSwitch_mismatch).call(_a, "no start marker <!--bonsai-if:N--> where the template expects one");
        __classPrivateFieldSet(this, _ProjectionSwitch_start, start, "f");
        __classPrivateFieldSet(this, _ProjectionSwitch_end, __classPrivateFieldGet(_a, _a, "m", _ProjectionSwitch_findEnd).call(_a, __classPrivateFieldGet(this, _ProjectionSwitch_start, "f")), "f");
        __classPrivateFieldSet(this, _ProjectionSwitch_branch, Number(match[1]), "f");
        __classPrivateFieldSet(this, _ProjectionSwitch_nodes, setup(__classPrivateFieldGet(this, _ProjectionSwitch_branch, "f"), __classPrivateFieldGet(this, _ProjectionSwitch_instances, "m", _ProjectionSwitch_first).call(this)), "f");
    }
    /** Index of the active branch, `-1` for none. */
    get branch() {
        return __classPrivateFieldGet(this, _ProjectionSwitch_branch, "f");
    }
    /** Nodes of the active branch, as its setup located them. */
    get nodes() {
        return __classPrivateFieldGet(this, _ProjectionSwitch_nodes, "f");
    }
    /** End marker: the node after it is the next sibling of the zone. */
    get end() {
        return __classPrivateFieldGet(this, _ProjectionSwitch_end, "f");
    }
    /**
     * Makes `branch` the active one. Same branch: returns its nodes, untouched.
     * Another branch: removes the current nodes, inserts the created ones,
     * renames the start marker and locates the new nodes.
     */
    project(branch, create, setup) {
        if (branch === __classPrivateFieldGet(this, _ProjectionSwitch_branch, "f"))
            return __classPrivateFieldGet(this, _ProjectionSwitch_nodes, "f");
        let node = __classPrivateFieldGet(this, _ProjectionSwitch_start, "f").nextSibling;
        while (node !== __classPrivateFieldGet(this, _ProjectionSwitch_end, "f")) {
            const next = node.nextSibling;
            node.remove();
            node = next;
        }
        const content = create(branch);
        if (content !== null)
            __classPrivateFieldGet(this, _ProjectionSwitch_end, "f").before(content);
        __classPrivateFieldGet(this, _ProjectionSwitch_start, "f").data = `bonsai-if:${branch}`;
        __classPrivateFieldSet(this, _ProjectionSwitch_branch, branch, "f");
        __classPrivateFieldSet(this, _ProjectionSwitch_nodes, setup(branch, __classPrivateFieldGet(this, _ProjectionSwitch_instances, "m", _ProjectionSwitch_first).call(this)), "f");
        return __classPrivateFieldGet(this, _ProjectionSwitch_nodes, "f");
    }
}
_a = ProjectionSwitch, _ProjectionSwitch_start = new WeakMap(), _ProjectionSwitch_end = new WeakMap(), _ProjectionSwitch_branch = new WeakMap(), _ProjectionSwitch_nodes = new WeakMap(), _ProjectionSwitch_instances = new WeakSet(), _ProjectionSwitch_first = function _ProjectionSwitch_first() {
    const first = __classPrivateFieldGet(this, _ProjectionSwitch_start, "f").nextSibling;
    return first === __classPrivateFieldGet(this, _ProjectionSwitch_end, "f") ? null : first;
}, _ProjectionSwitch_findEnd = function _ProjectionSwitch_findEnd(start) {
    let depth = 0;
    for (let node = start.nextSibling; node !== null; node = node.nextSibling) {
        if (!(node instanceof Comment))
            continue;
        if (START.test(node.data))
            depth++;
        else if (node.data === END) {
            if (depth === 0)
                return node;
            depth--;
        }
    }
    throw __classPrivateFieldGet(_a, _a, "m", _ProjectionSwitch_mismatch).call(_a, "start marker <!--bonsai-if:N--> without its end marker <!--/bonsai-if-->");
}, _ProjectionSwitch_mismatch = function _ProjectionSwitch_mismatch(detail) {
    return new BonsaiError("TEMPLATE_MISMATCH", `the DOM does not match the template: ${detail}.`, {
        component: "ProjectionSwitch",
        suggestion: "The zone must come from create() of the same template, or from a server rendering of it."
    });
};

/**
 * @bonsai/view — `ui()`, the builder of a UI entry (ADR-14, ADR-15)
 *
 * Invariants:
 *   I85 — `ui<TEl>()(events)` is the only TUIEntry helper (curried form)
 *   I86 — `events` is always present in TUIEntry (never optional)
 */
/**
 * Builder of a UI entry (I85 — the only mechanism).
 *
 * Encodes the TEl subtype through the `_el?` phantom and captures the runtime
 * events. The curried form keeps literal inference of `events` while `TEl` is
 * given explicitly (TypeScript limitation: `const T` on a parameter loses the
 * literal when another type parameter is passed explicitly with a default).
 *
 * Constraints (ADR-15):
 *  - `TEvts` ⊆ `TEventsFor<TEl>` — valid names + consistent semantics
 *  - `HasNoDuplicates<TEvts>` — forbids double addEventListener binding
 *
 * @example ui<HTMLButtonElement>()(["click"])           // interactive
 * @example ui<HTMLSpanElement>()([])                    // explicitly non-interactive
 * @example ui<HTMLInputElement>()(["input", "change"])  // 2 required handlers
 * @example ui<HTMLAnchorElement>()(["click"], { cancelDefault: ["click"] }) // link relayed to the router (D20)
 * @example ui<HTMLButtonElement>()(["click"], { data: ["itemId"] })  // fact.data.itemId (ADR-23)
 */
function ui() {
    return (events, options) => {
        const entry = { events };
        if (options?.cancelDefault !== undefined && options.cancelDefault.length > 0)
            entry.cancelDefault = options.cancelDefault;
        if (options?.data !== undefined && options.data.length > 0)
            entry.data = options.data;
        return entry;
    };
}

/**
 * Typed binding helper (ADR-26): `select` receives the result of the Query,
 * the template receives the output of `select`, and `on` keeps its literal
 * keys for `TViewCallbacks`.
 *
 * ```ts
 * const items = bind<TCartViewContract>()({
 *   template: CartItemsTemplate,
 *   query: "cart:items",
 *   on: ["cart:itemAdded", "cart:itemRemoved"],
 *   select: (items) => items.filter((i) => i.qty > 0)
 * });
 * ```
 */
function bind() {
    return (binding) => binding;
}

/**
 * @bonsai/view — View base class (ADR-14, migration lot M6.2)
 *
 * A View projects the domain onto the part of the document its Composer
 * attributed to it. It is a child of a Composer only (D11).
 *
 * Every handler receives a context as its second argument (D18):
 *   - `on{UiKey}{DomEvent}(fact, context: TFactContext)` — a fact of the host
 *     admitted in the View's part: `context.query` and `context.trigger`
 *   - `on{Ns}{Event}Event(payload, context: TEventContext)` — an Event of a Feature:
 *     `context.query` only. No `trigger`: an Event grants no right to command.
 *
 * A handler runs inside a validation unit (G7). Its projections (`getUI(key)`)
 * are *prepared* during the unit and engaged after it validates (C.3); a
 * handler therefore never reads the document.
 *
 * Declarations (read once, when the View is described to the kernel):
 *   1. `get features()`   — Features it listens to, queries and addresses
 *   2. `get uiEvents()`   — UI keys, their element subtype and host events
 *   3. `get uiElements()` — CSS selector of each key, inside the View's part
 *   4. `get template()`   — initial content of the part (HTML string; default empty)
 *   5. `get composers()`  — slots of the part and the Composer of each
 *   6. `get templates()`  — template bindings (N2/N3, ADR-26): the Query that
 *      feeds each zone and the Events that re-run it
 *
 * Removed with this lot: `this.trigger`, `this.request`, `mount()`, `onAttach()`,
 * and `TProjectionNode.element()` (a raw element contradicts I39 and cannot be
 * given before engagement).
 *
 * Invariants:
 *   I4  — A View NEVER has emit() — absent from the type
 *   I36 — A View never composes other Views directly (only declares Composers)
 *   I39 — DOM access only through getUI(key) or a template binding, as prepared effects
 *   I41 — A key covered by a template binding is not a target of getUI(key)
 *   I48 — Handlers are auto-discovered by naming convention
 *   I80 — No TChannelToken in the consumer public surface
 *   I81 — `features` / `uiEvents` / `uiElements` are the sources of truth
 *   I82 — Missing handler → compile error through `implements TViewCallbacks`;
 *         optional for an Event cited in the `on` of a template binding (ADR-26)
 *   I84 — A non-empty `events: [E, ...]` requires the matching DOM handlers
 *   I85 — `ui<TEl>()(events)` is the only TUIEntry helper (curried form)
 *   I86 — `events` is always present in TUIEntry (never optional)
 *   I87 — object key ≡ namespace of the referenced Feature
 *   I88 — Contract/Callbacks symmetry
 *   I89–I91 — events belong to TEventsFor<TEl> ⊆ keyof HTMLElementEventMap (ADR-15)
 *
 * Known limit (view.md §4.4): a projection receives the whole part, slot
 * contents included; writing there is forbidden by review, not by construction.
 *
 * @packageDocumentation
 */
var _View_instances, _View_current, _View_selectors, _View_templated, _View_projected, _View_nodes, _View_checkTemplates, _View_projectBindings, _View_unit, _View_run, _View_eventContext, _View_factContext;
// ─── View abstract class (ADR-14) ─────────────────────────────────────────
/**
 * View — presentation layer parameterised by a single generic: `TViewContract`.
 *
 * ```ts
 * class CartView
 *   extends View<TCartViewContract>
 *   implements TViewCallbacks<TCartViewContract>
 * {
 *   get features()   { return cartViewFeatures; }
 *   get uiEvents()   { return cartViewUiEvents; }
 *   get uiElements() { return cartViewUiElements; }
 *   get template()   { return `<button data-ui="addButton">Add</button><span data-ui="itemCount"></span>`; }
 *
 *   onAddButtonClick(_fact: TFact, context: TFactContext<TCartViewContract>): void {
 *     context.trigger("cart:addItem", { productId: "p1", qty: 1, price: 10 });
 *   }
 *   onCartItemAddedEvent(payload: { item: TCartItem }, context: TEventContext<TCartViewContract>): void {
 *     this.getUI("itemCount").text(String(context.query("cart:getItemCount", null)));
 *   }
 * }
 * ```
 */
class View {
    constructor() {
        _View_instances.add(this);
        /** The unit context of the handler being run, for `getUI` and `params`. */
        _View_current.set(this, null);
        _View_selectors.set(this, {});
        /** Keys covered by a template binding (`root` covers the whole part), I41. */
        _View_templated.set(this, new Set());
        /**
         * Last output projected by each binding: confined local state of the View
         * (16.5), journaled so that a failed unit restores it (G7).
         */
        _View_projected.set(this, new Map());
        /** Nodes located by `setup()`, per container; read and written only at engagement (C.3). */
        _View_nodes.set(this, new WeakMap());
    }
    // ─── Optional declarations ──────────────────────────────────────────
    /** Initial content of the part (HTML). Projected when the part exists. */
    get template() {
        return "";
    }
    /**
     * Slots of the part and their Composers (Composer §1.3). Keys are disjoint
     * from the UI keys; each slot selector matches exactly one element of the
     * part, in the content produced by `template`.
     */
    get composers() {
        return {};
    }
    /**
     * Template bindings (ADR-26): for each zone, the template, the declared
     * Query that feeds it and the Events that re-run it. `null` (default): no
     * template. Projected when the View is created, then after each Event of
     * an `on`, unless the output is shallow-equal to the last one projected.
     */
    get templates() {
        return null;
    }
    // ─── Handler-only API ───────────────────────────────────────────────
    /** Creation parameters given by the Composer, frozen (6.2). Only inside a handler. */
    get params() {
        return (__classPrivateFieldGet(this, _View_instances, "m", _View_unit).call(this, "params").params() ?? {});
    }
    /**
     * I39 — typed projection on a UI key. Every operation is *prepared*: it is
     * engaged after the unit validates (C.3). Only inside a handler.
     */
    getUI(key) {
        const c = __classPrivateFieldGet(this, _View_instances, "m", _View_unit).call(this, `getUI("${key}")`);
        if (__classPrivateFieldGet(this, _View_templated, "f").has(key) || __classPrivateFieldGet(this, _View_templated, "f").has("root")) {
            throw new BonsaiError("TEMPLATE_OWNED_KEY", `UI key "${key}" is covered by a template binding; getUI() cannot write there (I41).`, {
                component: this.constructor.name,
                suggestion: "Project this zone through its template, or remove the binding."
            });
        }
        const selector = __classPrivateFieldGet(this, _View_selectors, "f")[key];
        if (selector === undefined) {
            throw new BonsaiError("UNKNOWN_UI_KEY", `Unknown UI key "${key}". Declared keys: ${Object.keys(__classPrivateFieldGet(this, _View_selectors, "f")).join(", ")}`);
        }
        const part = c.resolve(c.designation());
        const write = (label, apply) => {
            c.project(part, `${key}.${label}`, (root) => {
                const el = root.querySelector(selector);
                if (el === null)
                    throw new BonsaiError("UI_ELEMENT_NOT_FOUND", `UI element "${key}" not found with selector "${selector}" in the part`);
                apply(el);
            });
        };
        return {
            text: (value) => write("text", (el) => { el.textContent = value; }),
            attr: (name, value) => write(`attr:${name}`, (el) => { el.setAttribute(name, value); }),
            toggleClass: (className, force) => write(`class:${className}`, (el) => { el.classList.toggle(className, force); }),
            visible: (show) => write("visible", (el) => { el.style.display = show ? "" : "none"; }),
            style: (property, value) => write(`style:${property}`, (el) => { el.style.setProperty(property, value); })
        };
    }
    // ─── Kernel description (internal) ─────────────────────────────────
    /** @internal Description given to the kernel by the Composer that creates the View. */
    [(_View_current = new WeakMap(), _View_selectors = new WeakMap(), _View_templated = new WeakMap(), _View_projected = new WeakMap(), _View_nodes = new WeakMap(), _View_instances = new WeakSet(), DESCRIBE)]() {
        const features = this.features;
        const uiEvents = this.uiEvents;
        const selectors = this.uiElements;
        __classPrivateFieldSet(this, _View_selectors, selectors, "f");
        const initial = this.template;
        const bindings = __classPrivateFieldGet(this, _View_instances, "m", _View_checkTemplates).call(this, features, selectors, initial);
        return describeView({
            component: this.constructor.name,
            features,
            uiEvents,
            selectors,
            initial,
            bindings,
            composers: () => this.composers,
            methods: declaredMethodNames(this, View.prototype),
            receiver: this,
            run: (context, action) => __classPrivateFieldGet(this, _View_instances, "m", _View_run).call(this, context, action),
            eventContext: (context) => __classPrivateFieldGet(this, _View_instances, "m", _View_eventContext).call(this, context),
            factContext: (context) => __classPrivateFieldGet(this, _View_instances, "m", _View_factContext).call(this, context),
            projectBindings: (context, checked, creation, part) => __classPrivateFieldGet(this, _View_instances, "m", _View_projectBindings).call(this, context, checked, creation, part)
        });
    }
}
_View_checkTemplates = function _View_checkTemplates(features, selectors, initial) {
    const checked = checkTemplates({
        declared: this.templates,
        features,
        selectors,
        initial,
        component: this.constructor.name
    });
    __classPrivateFieldSet(this, _View_templated, new Set(checked.map((binding) => binding.key)), "f");
    return checked;
}, _View_projectBindings = function _View_projectBindings(context, bindings, creation, part) {
    projectBindings({
        context,
        bindings,
        creation,
        state: { projected: __classPrivateFieldGet(this, _View_projected, "f"), nodes: __classPrivateFieldGet(this, _View_nodes, "f"), selectors: __classPrivateFieldGet(this, _View_selectors, "f") },
        ...(part === undefined ? {} : { part })
    });
}, _View_unit = function _View_unit(operation) {
    if (__classPrivateFieldGet(this, _View_current, "f") === null) {
        throw new BonsaiError("OUTSIDE_HANDLER", `${operation} is usable only inside a handler of the View (C.3)`);
    }
    return __classPrivateFieldGet(this, _View_current, "f");
}, _View_run = function _View_run(c, fn) {
    const previous = __classPrivateFieldGet(this, _View_current, "f");
    __classPrivateFieldSet(this, _View_current, c, "f");
    try {
        return fn();
    }
    finally {
        __classPrivateFieldSet(this, _View_current, previous, "f");
    }
}, _View_eventContext = function _View_eventContext(context) {
    return eventContextOf(context);
}, _View_factContext = function _View_factContext(context) {
    return factContextOf(context);
};

export { ProjectionList, ProjectionSwitch, View, bind, ui };

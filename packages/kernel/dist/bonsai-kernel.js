/**
 * @bonsai/kernel - Version 1.0.0-rc.1
 * Bundled by Bonsai Build System
 * Date: 2027-01-01T20:45:04.886Z
 */
import { BonsaiError } from '@bonsai/error';
import { Immer } from '@bonsai/immer';

/**
 * Execution kernel — transport errors (G5, G7, D9).
 *
 * A transport error is not a business answer: it interrupts the author and
 * propagates to the outermost validation unit, which then fails (G7).
 *
 * Every kernel error derives from `BonsaiError` (ADR-05): stable `code`, and
 * the causal context where it was born (`context`, ADR-04). `cause` keeps its
 * standard `Error.cause` meaning: the original error being reported.
 */
/** Raised when the transport refuses a message: unknown target, undeclared message, no unit… */
class TransportError extends BonsaiError {
    constructor(code, message, cause) {
        super(code, message, { cause });
        this.name = "TransportError";
    }
}
/** Raised by `Root.start()` when the startup unit fails (§2.5, C.1). */
class StartupError extends BonsaiError {
    constructor(cause) {
        super("STARTUP_FAILED", "the model under construction was abandoned (§2.5)", { cause });
        this.name = "StartupError";
    }
}
/**
 * A business invariant is violated at the end of a validation unit (A4.a).
 * Not a transport error: the unit fails and is rolled back (G7).
 */
class InvariantError extends BonsaiError {
    constructor(entity, invariant, issues = []) {
        super("INVARIANT_VIOLATED", `invariant "${invariant}" violated at the end of the validation unit (A4.a)${describeIssues(issues)}`, { component: entity });
        this.name = "InvariantError";
        this.entity = entity;
        this.invariant = invariant;
        this.issues = issues;
    }
}
/** `: items.0.quantity — message; total — message` for the error message, or nothing. */
function describeIssues(issues) {
    if (issues.length === 0)
        return "";
    return `: ${issues.map((issue) => (issue.path === "" ? issue.message : `${issue.path} — ${issue.message}`))
        .join("; ")}`;
}
/** The Manifest cannot be ordered: unknown or cyclic initial dependency (C.1). */
class ManifestError extends BonsaiError {
    constructor(code, message) {
        super(code, message);
        this.name = "ManifestError";
    }
}

/**
 * Execution kernel — capture of transmitted values (G2, C.5, A3.d).
 *
 * A value is captured when it is submitted to the transport: a detached deep
 * copy, then deeply frozen. Neither the author nor any recipient keeps a
 * mutable alias on the transmitted value.
 *
 * The copier is the kernel's own, identical on every host (some test hosts,
 * such as jsdom, lack `structuredClone`). It accepts data only: primitives,
 * arrays, plain objects, `Date`, `Map`, `Set`. Anything else — a function, a
 * host element, an instance of a class — would carry a reference and is
 * refused (A3.d).
 */
function refuse(what) {
    throw new TransportError("NOT_CAPTURABLE", `value cannot be captured by copy: ${what} (A3.d)`);
}
function copy(value, seen) {
    if (value === null || value === undefined)
        return value;
    switch (typeof value) {
        case "string":
        case "number":
        case "boolean":
        case "bigint":
            return value;
        case "function":
            return refuse("function");
        case "symbol":
            return refuse("symbol");
    }
    const source = value;
    if (seen.has(source))
        return seen.get(source);
    if (Array.isArray(source)) {
        const target = [];
        seen.set(source, target);
        for (const item of source)
            target.push(copy(item, seen));
        return Object.freeze(target);
    }
    if (source instanceof Date)
        return Object.freeze(new Date(source.getTime()));
    if (source instanceof Map) {
        const target = new Map();
        seen.set(source, target);
        for (const [key, value] of source)
            target.set(copy(key, seen), copy(value, seen));
        return Object.freeze(target);
    }
    if (source instanceof Set) {
        const target = new Set();
        seen.set(source, target);
        for (const member of source)
            target.add(copy(member, seen));
        return Object.freeze(target);
    }
    const prototype = Object.getPrototypeOf(source);
    if (prototype !== Object.prototype && prototype !== null) {
        return refuse(`instance of ${source.constructor?.name ?? "a class"}`);
    }
    const target = {};
    seen.set(source, target);
    for (const key of Object.keys(source)) {
        target[key] = copy(source[key], seen);
    }
    return Object.freeze(target);
}
/** Captures a transmitted value: a detached deep copy, deeply frozen (G2, A3.d). */
function capture(value) {
    return copy(value, new Map());
}

/**
 * Describing a component to the kernel (migration lot M6.2).
 *
 * Feature, Foundation, Composer and View are classes written by developers;
 * the kernel works on component descriptions (`TComponentDeclaration`). Each class
 * knows how to describe itself through the shared `DESCRIBE` symbol, so that
 * the packages need not import one another at run time (a View declares
 * Composers, a Composer creates Views).
 */
/**
 * Registered symbol: the same in every package that holds a copy of this module.
 *
 * @internal
 */
const DESCRIBE = Symbol.for("bonsai.component.describe");
/**
 * @internal Framework use only.
 *
 * Builds the kernel description of a component instance.
 *
 * @throws when the instance is not a Bonsai component.
 */
function describeComponent(instance, options) {
    const describe = instance[DESCRIBE];
    if (typeof describe !== "function") {
        throw new BonsaiError("NOT_A_COMPONENT", `[Bonsai] ${instance.constructor.name} is not a Bonsai component and cannot be created by the framework`);
    }
    return describe.call(instance, options);
}

/**
 * Default technical sink of the trace (O2): reports on the console the failures
 * that no component receives. Outside the application transport, it admits
 * nothing.
 *
 * Reported:
 * - a failed unit after startup (a failed startup is thrown by `start()`);
 * - a failed effect whose owner does not receive it in an `$effects` result
 *   (C.3), with the effects it left not attempted;
 * - a message or an admission abandoned at the causal bound (D9).
 */
/** Name of the startup unit's owner: its failure is thrown, not reported. */
const STARTUP_OWNER = "root";
/** Reports one entry of the trace on the console, if no component receives it (O2). */
function reportToConsole(entry, output = console) {
    switch (entry.type) {
        case "unit-failed":
            if (entry.owner === STARTUP_OWNER)
                return;
            output.error(`[Bonsai] a treatment of "${entry.owner}" failed and was rolled back (G7)`, entry.error);
            return;
        case "effects":
            entry.report.forEach((line, index) => {
                if (line.outcome !== "failed" || line.admitted)
                    return;
                const skipped = entry.report
                    .filter((later) => later.closedBy === index)
                    .map((later) => `"${later.label}" (${later.owner})`);
                const suffix = skipped.length === 0
                    ? ""
                    : `; not attempted because of it: ${skipped.join(", ")}`;
                output.warn(`[Bonsai] effect "${line.label}" of "${line.owner}" failed (C.3)${suffix}`, line.error);
            });
            return;
        case "delivery-abandoned":
        case "admission-abandoned":
            if (entry.reason !== "causal bound")
                return;
            output.warn(`[Bonsai] "${entry.name}" abandoned: causal bound reached (D9)`);
            return;
        default:
            return;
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

/**
 * State of one Root, shared by the modules that realise it: registry, queue,
 * trace and unit in progress (G6: one of each per Root). The `Root` class
 * holds it in a private field and never hands it out.
 *
 * @internal
 */
let rootCounter = 0;
/** Creates the state of a new root from its options. */
function createRootState(options) {
    const state = {
        id: `r${++rootCounter}`,
        causalBound: options.causalBound,
        longUnitMs: options.longUnitMs ?? 50,
        now: options.now ?? (() => performance.now()),
        document: options.document ?? null,
        onTrace: options.onTrace,
        traceLimit: Math.max(1, Math.floor(options.traceLimit ?? 1000)),
        rights: new Map(),
        simulating: null,
        registry: new Map(),
        subscriptions: [],
        components: new Map(),
        resources: new Map(),
        queue: [],
        activeComponents: [],
        trace: [],
        counter: 0,
        currentUnit: null,
        draining: false,
        lifecycle: "created"
    };
    // The root's existence is provided by the host, not admitted (A0.d, 7.4).
    const rootRecord = {
        handle: Object.freeze({ occurrence: nextId(state, "c"), name: "root" }),
        declaration: { name: "root" },
        parent: null,
        children: [],
        status: "ready",
        channel: null,
        subscriptions: [],
        entity: null,
        resources: [],
        params: undefined,
        designation: null
    };
    return Object.assign(state, { rootRecord });
}
/** Identifier unique within the Root, never reused. */
function nextId(state, prefix) {
    return `${state.id}:${prefix}${++state.counter}`;
}
/** Appends an entry to the trace, a ring buffer, and passes it to the listener, if any (ADR-40). */
function recordTrace(state, entry) {
    state.trace.push(entry);
    if (state.trace.length > state.traceLimit)
        state.trace.shift(); // ADR-40: a ring buffer
    if (state.onTrace === undefined)
        return;
    try {
        state.onTrace(entry);
    }
    catch {
        // The sink is technical: its failure changes nothing in the model (O2).
    }
}

/**
 * Causal contexts, created by the kernel only (G8): an origin for a fact
 * that starts a chain, a child for every message submitted within it.
 *
 * @internal
 */
/** The causal context of a new origin: a fact admitted from the host, or the startup (A5). */
function originContext(state, kind) {
    const id = nextId(state, "m");
    return Object.freeze({ id, parentId: null, originId: id, originKind: kind, depth: 0 });
}
/** The causal context of a message caused by another: same origin, one level deeper (D9). */
function childContext(state, parent) {
    return Object.freeze({
        id: nextId(state, "m"),
        parentId: parent.id,
        originId: parent.originId,
        originKind: parent.originKind,
        depth: parent.depth + 1
    });
}

/**
 * Attaches the causal context where a framework error was born (ADR-04). The
 * innermost boundary wins: a context already attached is kept. Errors raised
 * by application code are left untouched — their context is in the trace.
 */
function attachContext(error, context) {
    if (!(error instanceof BonsaiError) || error.context !== undefined)
        return;
    Object.defineProperty(error, "context", { value: context, enumerable: true, writable: false, configurable: false });
}

/**
 * Failures that the author of a unit cannot recover locally (G7): a refused
 * submission, a Query error, a value that cannot be captured. The unit is
 * poisoned, so it fails even if the author intercepts the error.
 *
 * @internal
 */
/** Poisons the unit with its first such error, then throws `error`. */
function failUnit(unit, error) {
    unit.poisoned = unit.poisoned ?? { error };
    throw error;
}
/** Captures `value` by copy (G2); a value that cannot be captured fails the unit. */
function captureInUnit(unit, value) {
    try {
        return capture(value);
    }
    catch (error) {
        return failUnit(unit, error);
    }
}

/**
 * Deferred delivery (G5, D8): the queue is drained one unit at a time, never
 * reentrantly, and only once the Root has started.
 *
 * @internal
 */
/** Delivers deferred messages one unit at a time, never reentrantly (G5). */
function drain(state) {
    if (state.draining || state.currentUnit !== null || state.lifecycle !== "started")
        return;
    state.draining = true;
    // ADR-35: the queue is drained in one go, without yielding to the host.
    const startedAt = state.now();
    const context = state.queue[0]?.context;
    let units = 0;
    try {
        while (state.queue.length > 0) {
            const delivery = state.queue.shift();
            deliver(state, delivery);
            units++;
        }
    }
    finally {
        state.draining = false;
        if (context !== undefined) {
            reportLongRun(state, { type: "long-drain", startedAt, units, context });
        }
    }
}
function deliver(state, delivery) {
    let owner;
    let handler;
    switch (delivery.kind) {
        case "command":
            if (!delivery.channel.alive) {
                return abandon(state, { reason: "channel destroyed", delivery });
            }
            owner = delivery.channel.owner;
            handler = owner.declaration.channel?.commands?.[delivery.name];
            break;
        case "event":
            if (!delivery.subscription.alive) {
                return abandon(state, { reason: "subscription destroyed", delivery });
            }
            owner = delivery.subscription.owner;
            handler = delivery.subscription.handler;
            break;
        case "local":
            owner = delivery.target;
            handler = owner.declaration.locals?.[delivery.name];
            break;
    }
    if (owner.status === "destroyed") {
        return abandon(state, { reason: "recipient destroyed", delivery });
    }
    if (handler === undefined) {
        return abandon(state, { reason: "no declared handler", delivery });
    }
    recordTrace(state, {
        type: "delivered",
        kind: delivery.kind,
        to: owner.handle.name,
        name: delivery.name,
        context: delivery.context
    });
    const run = handler;
    // D18: an Event never grants the right; a Command or a local message carries its producer's.
    if (delivery.kind === "event")
        state.rights.set(delivery.context.id, false);
    const right = state.rights.get(delivery.context.id) ?? false;
    runUnit(state, {
        owner,
        cause: delivery.context,
        body: (context) => run(delivery.payload, context),
        right
    });
}
function abandon(state, { reason, delivery }) {
    recordTrace(state, {
        type: "delivery-abandoned",
        reason,
        name: delivery.name,
        context: delivery.context
    });
}

/**
 * Admission of an occurrence of the host or of an external system (A5.c).
 *
 * @internal
 */
/**
 * The preamble mutates nothing: it checks the occurrence of life, qualifies
 * the context (C.4), captures the payload and queues a local message.
 */
function admit(state, { target, local, payload, admission }) {
    if (state.lifecycle === "abandoned") {
        recordTrace(state, { type: "admission-abandoned", reason: "root abandoned", name: local });
        return;
    }
    const record = state.components.get(target.occurrence);
    if (record === undefined || record.status === "destroyed") {
        recordTrace(state, {
            type: "admission-abandoned",
            reason: "occurrence no longer alive",
            name: local
        });
        return;
    }
    if (record.declaration.locals?.[local] === undefined) {
        throw new TransportError("UNDECLARED_MESSAGE", `local "${local}" not declared by ${record.handle.name}`);
    }
    let context;
    if (admission.kind === "correlated") {
        if (admission.token.occurrence !== record.handle.occurrence) {
            recordTrace(state, {
                type: "admission-abandoned",
                reason: "result routed to another occurrence",
                name: local
            });
            return;
        }
        const child = childContext(state, admission.token.context);
        if (child.depth > state.causalBound) {
            // Refused at the preamble: no treatment starts, nothing is revoked (D9).
            recordTrace(state, { type: "admission-abandoned", reason: "causal bound", name: local });
            return;
        }
        context = child;
        // A correlated result continues the reaction that armed it, with its right (D18).
        state.rights.set(context.id, state.rights.get(admission.token.context.id) ?? false);
    }
    else {
        context = originContext(state, admission.kind === "independent" ? "spontaneous" : "unknown");
        // Only an established independent fact grants the right to command (D18, C.4).
        state.rights.set(context.id, admission.kind === "independent");
    }
    state.queue.push({
        kind: "local",
        target: record,
        name: local,
        payload: capture(payload),
        context
    });
    drain(state);
}

/**
 * Ownership of the elements of the host document between attributed parts
 * (I40, I99, ADR-41). The element of a part is either marked by
 * `data-bonsai-part` (the element of a View created or rendered by Bonsai) or
 * recorded here: the element of a slot, which is the part of its Composer, and
 * an element rendered by the server and adopted by its `root` (ADR-46). The
 * kernel writes no attribute on an element it did not create (H4). A slot
 * element belongs to the View that holds it, its content to the Composer.
 *
 * @internal
 */
/** Attribute that marks the element of every attributed part. */
const PART_MARKER = "data-bonsai-part";
const PART_SELECTOR = `[${PART_MARKER}]`;
/** Elements of declared slots, attributed to a Composer (Foundation §3, Composer §1.3). */
const slots = new WeakSet();
/** Elements rendered by the server and adopted by their `root` (ADR-46). */
const roots = new WeakSet();
/** Records the element of a declared slot once attributed to its Composer. */
function markSlot(element) {
    slots.add(element);
}
/** Records an element adopted by its `root` as the element of a part (ADR-46). */
function markRoot(element) {
    roots.add(element);
}
/** Whether `element` is the element of a part: marked, a slot, or adopted by its `root`. */
function isPart(element) {
    return element.hasAttribute(PART_MARKER) || roots.has(element) || slots.has(element);
}
/** Innermost part element containing `element`, itself included; `null` outside any part. */
function closestPart(element) {
    let node = element;
    while (node !== null && !isPart(node))
        node = node.parentElement;
    return node;
}
/**
 * Element of the part that owns `element` (I40): the innermost part, except
 * for a slot element, which belongs to the part that holds it. `null` outside
 * any part.
 *
 * @internal
 */
function ownerPartOf(element) {
    const innermost = closestPart(element);
    if (innermost === element && slots.has(element)) {
        // A slot is a descendant of its holder's element: it always has a parent.
        return closestPart(element.parentElement);
    }
    return innermost;
}
/**
 * First element of the part `part` that matches `selector`, the content of
 * its slots excluded (I40): an element of a child part is never designated.
 *
 * @internal
 */
function partElement(part, selector) {
    return Array.from(part.querySelectorAll(selector)).find((element) => ownerPartOf(element) === part) ?? null;
}
/**
 * Whether removing or rewriting the content of `element` would take away
 * content attributed to a child part (I32): it is an attributed slot, or it
 * contains the element of an attributed part.
 *
 * @internal
 */
function holdsAttributedContent(element) {
    return slots.has(element) || element.querySelector(PART_SELECTOR) !== null ||
        Array.from(element.querySelectorAll("*")).some((node) => slots.has(node));
}
/**
 * Elements of the container `container` that match every selector and are
 * free (ADR-46): neither a part, nor inside another part than the container.
 *
 * @internal
 */
function freeElements(container, selectors) {
    const [first, ...others] = selectors;
    return Array.from(container.querySelectorAll(first)).filter((element) => !isPart(element) && ownerPartOf(element) === container &&
        others.every((selector) => element.matches(selector)));
}

/**
 * Host sources of a part (D10, B.4): registered by Bonsai on the part's
 * element, admitted by the part's owner only.
 *
 * @internal
 */
/** UI key that designates the element of the part itself, whatever its selector (ADR-46). */
const ROOT_KEY = "root";
/**
 * Admits the host events that a component declares on its part: a fact is
 * admitted to the innermost part that owns its target (D10, I40).
 *
 * @internal
 */
function registerHostSources(state, { record, element }) {
    for (const [type, declaration] of Object.entries(record.declaration.dom ?? {})) {
        const local = typeof declaration === "string" ? declaration : declaration.local;
        const keys = typeof declaration === "string" ? undefined : declaration.keys;
        const cancelDefault = typeof declaration === "string" ? undefined : declaration.cancelDefault;
        const captured = typeof declaration === "string" ? undefined : declaration.data;
        const values = typeof declaration === "string" ? undefined : declaration.values;
        element.addEventListener(type, (event) => {
            const target = event.target;
            if (target === null || ownerPartOf(target) !== element)
                return; // owning part only (A5.d, I40)
            let ui = target.getAttribute("data-ui");
            // Every declared key designating the target, in declaration order: several
            // names may designate one element (D13); the occurrence is admitted once.
            const hits = [];
            if (keys !== undefined) {
                for (const [key, selector] of Object.entries(keys)) {
                    if (key === ROOT_KEY)
                        continue;
                    const hit = target.closest(selector);
                    if (hit !== null && element.contains(hit))
                        hits.push(key);
                }
                // ADR-46: `root` designates every target of the part, after the keys of its elements.
                if (ROOT_KEY in keys)
                    hits.push(ROOT_KEY);
                ui = hits[0] ?? null;
            }
            // D20: cancelled at capture by declaration, never by the treatment, whatever its outcome.
            const designating = keys === undefined ? (ui === null ? [] : [ui]) : hits;
            if (designating.some((key) => cancelDefault?.includes(key) === true))
                event.preventDefault();
            const pending = state.simulating;
            // Closed world (C.4): an occurrence no instrumented operation could have produced is independent.
            const admission = pending !== null && pending.element === element && pending.type === type
                ? { kind: "correlated", token: pending.token }
                : { kind: "independent" };
            // C.5: values are captured in the preamble, detached from the host; never re-read at delivery.
            const capture = (key) => {
                const data = {};
                for (const name of (key === null ? undefined : captured?.[key]) ?? []) {
                    const attribute = `data-${name.replace(/[A-Z]/g, (character) => `-${character.toLowerCase()}`)}`;
                    const carrier = target.closest(`[${attribute}]`);
                    data[name] = carrier !== null && element.contains(carrier)
                        ? carrier.getAttribute(attribute)
                        : null;
                }
                return data;
            };
            // C.5, ADR-44: the values of a form control, read on the element of the key.
            const read = (key) => {
                const read = {};
                const names = key === null ? undefined : values?.[key];
                if (names === undefined)
                    return read;
                // Declared values come with keys: the key designates the target, so its element is found.
                const control = key === ROOT_KEY ? element : target.closest(keys[key]);
                for (const name of names) {
                    const value = Reflect.get(control, name);
                    read[name] = name === "checked" ? value === true : typeof value === "string" ? value : "";
                }
                return read;
            };
            const carried = (key) => captured === undefined ? read(key) : { data: capture(key), ...read(key) };
            let payload = { type, ui, ...carried(ui) };
            if (hits.length > 1) {
                payload = { ...payload, matches: hits.map((key) => ({ ui: key, ...carried(key) })) };
            }
            admit(state, { target: record.handle, local, payload, admission });
        });
    }
}

/**
 * Materialization of an attributed part in the host document: an effect of
 * the container's owner, engaged after validation (D12, C.3).
 *
 * @internal
 */
/** Elements of parts adopted from a server rendering (ADR-24 H1, ADR-39). */
const adopted = new WeakSet();
/**
 * Whether the element of a part was adopted from a server rendering rather
 * than created (ADR-24 H1): its View then locates its nodes with `setup()`
 * instead of writing its template. Meaningful once the part is materialized,
 * that is in an engaged projection (C.3).
 *
 * @internal
 */
function wasAdopted(element) {
    return adopted.has(element);
}
/** Prepares the effect; without a host document there is nothing to materialize. */
function preparePartMaterialization(state, { record, part, placement, cause, unit }) {
    if (state.document === null)
        return;
    const document = state.document;
    const container = part.container.resource;
    const portion = placement.portion;
    unit.effects.push({
        owner: record.parent,
        label: `materialize ${part.handle.label}`,
        context: cause,
        target: { part },
        run: () => {
            if (!part.alive)
                return;
            const host = container.element;
            if (host === null) {
                throw new BonsaiError("NOT_MATERIALIZED", `${container.handle.label} is not materialized (9.10)`);
            }
            const root = record.declaration.root;
            if (root !== undefined) {
                // ADR-46: an element rendered by the server, found in the container, adopted as it is.
                const selectors = placement.root === undefined ? [root] : [root, placement.root];
                const found = freeElements(host, selectors);
                if (found.length !== 1) {
                    throw new BonsaiError("ROOT_ELEMENT_NOT_FOUND", `root "${selectors.join(" + ")}" of "${portion}" matches ${found.length} free elements ` +
                        `of ${container.handle.label}, expected exactly one`, { component: record.declaration.name });
                }
                const element = found[0];
                adopted.add(element);
                markRoot(element);
                part.element = element;
                registerHostSources(state, { record, element });
                return;
            }
            let element;
            if (placement.host !== undefined) {
                // A declared slot: exactly one existing element of the container (Foundation §3).
                const matches = host.querySelectorAll(placement.host);
                if (matches.length !== 1) {
                    throw new BonsaiError("SLOT_NOT_UNIQUE", `slot "${placement.host}" matches ${matches.length} elements of ${container.handle.label}, expected exactly one`);
                }
                element = matches[0];
                // The slot element stays the holder's; its content is the Composer's (I40).
                markSlot(element);
            }
            else {
                // H1: a part rendered by the server under the same key, and not occupied yet, is adopted.
                const occupied = new Set(Array.from(container.portions.values(), (each) => each.element));
                const rendered = Array.from(host.children).find((child) => child.getAttribute("data-bonsai-part") === portion && !occupied.has(child));
                if (rendered !== undefined) {
                    adopted.add(rendered);
                    part.element = rendered;
                    registerHostSources(state, { record, element: rendered });
                    return;
                }
                element = document.createElement("div");
                element.setAttribute("data-bonsai-part", portion);
                // Order is explicit: before the part named by `before`, otherwise at the end (Composer §1.3).
                const before = placement.before === undefined
                    ? null
                    : container.portions.get(placement.before)?.element ?? null;
                host.insertBefore(element, before !== null && before.parentNode === host ? before : null);
            }
            part.element = element;
            registerHostSources(state, { record, element });
        }
    });
}

/**
 * Creation of a component within its creator's unit (§2.5), journaled so
 * that a failing unit never publishes it (G7, C.7).
 *
 * @internal
 */
/**
 * Creates a component inside the current unit: its record, its Channel if it
 * has one, its subscriptions, then its initialization (§2.5).
 *
 * @internal
 */
function createComponent(state, scope) {
    return initializeComponent(state, declareComponent(state, scope), scope);
}
/**
 * Declares a component (C.1): its record, its Channel established, its
 * subscriptions and its part — not yet ready to consult. A Query towards it
 * fails as not ready (`TARGET_NOT_READY`) until its initialization succeeds.
 */
function declareComponent(state, { parent, declaration, options = {}, cause, unit }) {
    const record = {
        handle: Object.freeze({ occurrence: nextId(state, "c"), name: declaration.name }),
        declaration,
        parent,
        children: [],
        status: "initializing",
        channel: null,
        subscriptions: [],
        entity: null,
        resources: [],
        params: undefined,
        designation: null
    };
    if (declaration.entity !== undefined) {
        // Initial state captured by copy and frozen; checked at the end of the unit (A4.a).
        record.entity = { definition: declaration.entity, state: capture(declaration.entity.initial) };
        unit.touched.add(record);
    }
    if (declaration.channel !== undefined) {
        const existing = state.registry.get(declaration.channel.namespace);
        if (existing !== undefined && existing.alive) {
            failUnit(unit, new TransportError("DUPLICATE_NAMESPACE", `namespace "${declaration.channel.namespace}" already used in this root`));
        }
        // A4.b (reception): a Channel of the user interface is not received by a component of the domain,
        // including a subscription made before this Channel exists.
        if (declaration.ui === true) {
            const foreign = state.subscriptions.find((subscription) => subscription.alive && subscription.namespace === declaration.channel.namespace &&
                subscription.owner.declaration.ui !== true);
            if (foreign !== undefined) {
                failUnit(unit, new TransportError("NOT_AUTHORIZED", `${foreign.owner.handle.name} is not a component of the user interface: it may not receive "${declaration.channel.namespace}:${foreign.event}" (A4.b)`));
            }
        }
        record.channel = { namespace: declaration.channel.namespace, owner: record, alive: true };
        state.registry.set(declaration.channel.namespace, record.channel);
    }
    // A4.b (reception): only a component of the user interface subscribes to a Channel of the interface.
    // Checked before any subscription is registered, so a refusal leaves nothing behind.
    for (const listen of declaration.listens ?? []) {
        const target = state.registry.get(listen.namespace);
        if (target !== undefined && target.alive && target.owner.declaration.ui === true &&
            declaration.ui !== true) {
            failUnit(unit, new TransportError("NOT_AUTHORIZED", `${declaration.name} is not a component of the user interface: it may not receive "${listen.namespace}:${listen.event}" (A4.b)`));
        }
    }
    for (const listen of declaration.listens ?? []) {
        const subscription = {
            owner: record,
            namespace: listen.namespace,
            event: listen.event,
            handler: listen.handler,
            alive: true
        };
        record.subscriptions.push(subscription);
        state.subscriptions.push(subscription);
    }
    record.params = captureInUnit(unit, options.params);
    if (options.part !== undefined) {
        attributePart(state, { record, placement: options.part, cause, unit });
    }
    parent.children.push(record);
    state.components.set(record.handle.occurrence, record);
    unit.undo.push(() => {
        // An abandoned creation is never published (§2.5, C.7).
        record.status = "destroyed";
        if (record.channel !== null) {
            record.channel.alive = false;
            if (state.registry.get(record.channel.namespace) === record.channel) {
                state.registry.delete(record.channel.namespace);
            }
        }
        for (const subscription of record.subscriptions) {
            subscription.alive = false;
            const index = state.subscriptions.indexOf(subscription);
            if (index >= 0)
                state.subscriptions.splice(index, 1);
        }
        const index = parent.children.indexOf(record);
        if (index >= 0)
            parent.children.splice(index, 1);
        state.components.delete(record.handle.occurrence);
    });
    return record;
}
/**
 * Initializes a declared component (C.1), in the unit of its creator (§2.5);
 * on success, it is ready to consult.
 */
function initializeComponent(state, record, { cause, unit }) {
    const { init } = record.declaration;
    if (init !== undefined) {
        // The child's initialisation belongs to its creator's unit (§2.5).
        state.activeComponents.push(record);
        try {
            init(createUnitContext(state, { self: record, cause, unit }));
        }
        finally {
            state.activeComponents.pop();
        }
    }
    record.status = "ready";
    return record.handle;
}
/**
 * Attribution (6.5): only by the container's owner (A1.b), only to a child
 * (A2.d), never overlapping (T7).
 */
function attributePart(state, { record, placement, cause, unit }) {
    const parent = record.parent;
    const container = state.resources.get(placement.resource.id);
    if (container === undefined || !container.alive || container.owner !== parent) {
        failUnit(unit, new TransportError("NOT_OWNER", `${parent.handle.name} does not own resource ${placement.resource.label} (A1.b)`));
    }
    if (container.portions.has(placement.portion)) {
        failUnit(unit, new TransportError("PORTION_TAKEN", `portion "${placement.portion}" of ${placement.resource.label} is already attributed (T7)`));
    }
    const part = {
        handle: Object.freeze({
            id: nextId(state, "part"),
            label: `${container.handle.label}/${placement.portion}`
        }),
        owner: record,
        container: { resource: container, portion: placement.portion },
        portions: new Map(),
        alive: true,
        element: null
    };
    container.portions.set(placement.portion, part);
    preparePartMaterialization(state, { record, part, placement, cause, unit });
    state.resources.set(part.handle.id, part);
    record.resources.push(part);
    record.designation = Object.freeze({
        resource: container.handle.id,
        portion: placement.portion,
        attribution: part.handle.id
    });
    unit.undo.push(() => {
        part.alive = false;
        if (container.portions.get(placement.portion) === part) {
            container.portions.delete(placement.portion);
        }
        state.resources.delete(part.handle.id);
    });
}

/**
 * Destruction of a component and its descendants: a cascade, bottom-up,
 * provisional until the unit validates (C.7).
 *
 * @internal
 */
/**
 * Destroys a component and its descendants, bottom up, inside the current unit;
 * its parts leave the host once the unit validates (T3, A4.e).
 *
 * @internal
 */
function destroyComponent(state, { record, cause, unit }) {
    const order = [];
    const visit = (node) => {
        for (const child of node.children)
            visit(child);
        order.push(node);
    };
    visit(record);
    const parent = record.parent;
    const position = parent.children.indexOf(record);
    const saved = order.map((node) => ({
        node,
        status: node.status,
        channelAlive: node.channel?.alive ?? false,
        subscriptions: node.subscriptions.map((subscription) => ({
            subscription,
            alive: subscription.alive,
            index: state.subscriptions.indexOf(subscription)
        }))
    }));
    const snapshots = new Map();
    const ended = [];
    for (const node of order) {
        // Bottom-up: each restitution is imputed to the container's owner, still present here (§2.5, T3).
        for (const resource of node.resources) {
            if (resource.container !== null &&
                resource.container.resource.portions.get(resource.container.portion) === resource) {
                const { resource: container, portion } = resource.container;
                if (!snapshots.has(container))
                    snapshots.set(container, [...container.portions.entries()]);
                container.portions.delete(portion);
                unit.restitutions.push({
                    type: "restitution",
                    portion,
                    container: container.handle.label,
                    imputedTo: container.owner.handle.name,
                    endedOwner: node.handle.name
                });
            }
            if (resource.alive) {
                resource.alive = false;
                ended.push(resource);
            }
        }
        node.status = "destroyed";
        if (node.channel !== null) {
            node.channel.alive = false;
            if (state.registry.get(node.channel.namespace) === node.channel) {
                state.registry.delete(node.channel.namespace);
            }
        }
        for (const subscription of node.subscriptions) {
            subscription.alive = false;
            const index = state.subscriptions.indexOf(subscription);
            if (index >= 0)
                state.subscriptions.splice(index, 1);
        }
    }
    parent.children.splice(position, 1);
    // Physical cleanup, post-validation (C.7): only parts whose container survives; nested elements go with them.
    const destroyed = new Set(order);
    for (const resource of ended) {
        if (resource.container === null || destroyed.has(resource.container.resource.owner))
            continue;
        unit.effects.push({
            owner: resource.container.resource.owner,
            label: `remove ${resource.handle.label}`,
            context: cause,
            target: { part: resource },
            run: () => {
                resource.element?.remove();
                resource.element = null;
            }
        });
    }
    unit.undo.push(() => {
        // Cancellation keeps the same occurrences, Channels and reservations (C.2).
        parent.children.splice(position, 0, record);
        const restored = saved.flatMap((entry) => entry.subscriptions).filter((item) => item.index >= 0)
            .sort((first, second) => first.index - second.index);
        for (const entry of saved) {
            entry.node.status = entry.status;
            if (entry.node.channel !== null) {
                entry.node.channel.alive = entry.channelAlive;
                if (entry.channelAlive) {
                    state.registry.set(entry.node.channel.namespace, entry.node.channel);
                }
            }
        }
        for (const { subscription, alive, index } of restored) {
            subscription.alive = alive;
            state.subscriptions.splice(index, 0, subscription);
        }
        // Same parts and designations as before: neither a new creation nor a transfer (C.7).
        for (const resource of ended)
            resource.alive = true;
        // Exact restoration, order of attribution included.
        for (const [container, entries] of snapshots) {
            container.portions.clear();
            for (const [portion, part] of entries)
                container.portions.set(portion, part);
        }
    });
}

/**
 * Synchronous Queries (G5) and the read-only context of their handler (A3.g).
 *
 * @internal
 */
/**
 * Answers a Query within the author's unit, refused towards a Channel the
 * author did not declare, or a target not ready or active; any failure fails
 * the author's unit (G7).
 */
function runQuery(state, { author, namespace, name, params, cause, unit }) {
    // P2, D16: a component interacts only with what it declared.
    if (!(author.declaration.queriedNamespaces ?? []).includes(namespace)) {
        return failUnit(unit, new TransportError("UNDECLARED_DEPENDENCY", `${author.handle.name} does not declare the Channel "${namespace}" among the ones it queries`));
    }
    const channel = state.registry.get(namespace);
    if (channel === undefined || !channel.alive) {
        return failUnit(unit, new TransportError("UNKNOWN_TARGET", `no Channel "${namespace}" in this root`));
    }
    const target = channel.owner;
    const handler = target.declaration.channel?.queries?.[name];
    if (handler === undefined) {
        return failUnit(unit, new TransportError("UNDECLARED_MESSAGE", `query "${namespace}:${name}" not declared`));
    }
    if (target.status !== "ready") {
        return failUnit(unit, new TransportError("TARGET_NOT_READY", `${target.handle.name} is not ready (C.1)`));
    }
    if (state.activeComponents.includes(target)) {
        return failUnit(unit, new TransportError("TARGET_ACTIVE", `${target.handle.name} has an execution in progress (G5)`));
    }
    const context = childContext(state, cause);
    if (context.depth > state.causalBound) {
        return failUnit(unit, new TransportError("CAUSAL_BOUND", `depth ${context.depth} exceeds bound ${state.causalBound}`));
    }
    const value = captureInUnit(unit, params);
    state.activeComponents.push(target);
    try {
        const result = handler(value, createReadContext(state, { self: target, cause: context, unit }));
        return captureInUnit(unit, result);
    }
    catch (error) {
        // Born while answering the Query: it carries the Query's context (ADR-04).
        attachContext(error, context);
        // Any Query failure interrupts the author's unit; no local recovery (G7).
        return failUnit(unit, error);
    }
    finally {
        state.activeComponents.pop();
    }
}
function createReadContext(state, { self, cause, unit }) {
    const forbidden = (operation) => () => failUnit(unit, new TransportError("READ_ONLY", `${operation} forbidden while answering a Query (A3.g)`));
    return {
        self: self.handle,
        cause,
        query: (namespace, name, params) => runQuery(state, { author: self, namespace, name, params, cause, unit }),
        state: () => {
            if (self.entity === null)
                return forbidden("state without Entity")();
            return self.entity.state;
        },
        mutate: forbidden("mutate"),
        params: forbidden("params"),
        designation: forbidden("designation"),
        admitDistributable: forbidden("admitDistributable"),
        resolve: forbidden("resolve"),
        attributed: forbidden("attributed"),
        project: forbidden("project"),
        checkPart: forbidden("checkPart"),
        simulate: forbidden("simulate"),
        trigger: forbidden("trigger"),
        emit: forbidden("emit"),
        local: forbidden("local"),
        create: forbidden("create"),
        destroy: forbidden("destroy"),
        journal: forbidden("journal"),
        prepareEffect: forbidden("prepareEffect"),
        mayCommand: forbidden("mayCommand"),
        correlate: forbidden("correlate")
    };
}

/**
 * The context a treatment receives (A5.a): every operation is checked against
 * the unit it belongs to, journaled for G7, and its messages and effects are
 * held back until the unit validates (G5, C.3).
 *
 * @internal
 */
Immer.enablePatches();
/**
 * The context given to a component for one validation unit: its operations
 * are valid only while that unit is open (A5.a).
 *
 * @internal
 */
function createUnitContext(state, { self, cause, unit }) {
    const guard = () => {
        if (state.currentUnit !== unit || !unit.open) {
            throw new TransportError("NO_UNIT", "context used outside its validation unit (A5.a)");
        }
    };
    const submit = () => {
        const child = childContext(state, cause);
        if (child.depth > state.causalBound) {
            failUnit(unit, new TransportError("CAUSAL_BOUND", `depth ${child.depth} exceeds bound ${state.causalBound}`));
        }
        state.rights.set(child.id, unit.right);
        return child;
    };
    const ownedResource = (resource, reference) => {
        const record = state.resources.get(resource.id);
        if (record === undefined || !record.alive || record.owner !== self) {
            failUnit(unit, new TransportError("NOT_OWNER", `${self.handle.name} does not own resource ${resource.label}${reference}`));
        }
        return record;
    };
    return {
        self: self.handle,
        cause,
        query: (namespace, name, params) => {
            guard();
            return runQuery(state, { author: self, namespace, name, params, cause, unit });
        },
        trigger: (namespace, command, payload) => {
            guard();
            const channel = state.registry.get(namespace);
            if (channel === undefined || !channel.alive) {
                failUnit(unit, new TransportError("UNKNOWN_TARGET", `no Channel "${namespace}" in this root`));
            }
            if (channel.owner.declaration.channel?.commands?.[command] === undefined) {
                failUnit(unit, new TransportError("UNDECLARED_MESSAGE", `command "${namespace}:${command}" not declared`));
            }
            // A4.b: only a component of the user interface addresses a Command to an adapter of the interface.
            if (channel.owner.declaration.ui === true && self.declaration.ui !== true) {
                failUnit(unit, new TransportError("NOT_AUTHORIZED", `${self.handle.name} is not a component of the user interface: it may not address "${namespace}:${command}" (A4.b)`));
            }
            if (self.declaration.ui === true && !unit.right) {
                failUnit(unit, new TransportError("NOT_AUTHORIZED", `${self.handle.name} may not command: the trigger of this reaction grants no right (D18)`));
            }
            const context = submit();
            unit.staged.push({
                kind: "command",
                channel: channel,
                name: command,
                payload: captureInUnit(unit, payload),
                context
            });
        },
        emit: (event, payload) => {
            guard();
            const channel = self.channel;
            if (channel === null || !channel.alive) {
                failUnit(unit, new TransportError("NOT_OWNER", `${self.handle.name} owns no Channel to emit on (A3.e)`));
            }
            if (!(self.declaration.channel?.events ?? []).includes(event)) {
                failUnit(unit, new TransportError("UNDECLARED_MESSAGE", `event "${event}" not declared by ${self.handle.name}`));
            }
            const context = submit();
            const value = captureInUnit(unit, payload);
            // D8 / C.6: reservations fixed now, on the subscriptions present now.
            for (const subscription of state.subscriptions) {
                if (subscription.alive && subscription.namespace === channel.namespace &&
                    subscription.event === event) {
                    unit.staged.push({ kind: "event", subscription, name: event, payload: value, context });
                }
            }
        },
        local: (name, payload) => {
            guard();
            if (self.declaration.locals?.[name] === undefined) {
                failUnit(unit, new TransportError("UNDECLARED_MESSAGE", `local "${name}" not declared`));
            }
            const context = submit();
            unit.staged.push({
                kind: "local",
                target: self,
                name,
                payload: captureInUnit(unit, payload),
                context
            });
        },
        create: (declaration, options) => {
            guard();
            return createComponent(state, { parent: self, declaration, options, cause, unit });
        },
        params: () => self.params,
        designation: () => self.designation,
        admitDistributable: (label) => {
            guard();
            let element = null;
            if (state.document !== null) {
                element = state.document.querySelector(label);
                if (element === null) {
                    failUnit(unit, new TransportError("HOST_NOT_FOUND", `no host element matches "${label}" (D3)`));
                }
            }
            const resource = {
                handle: Object.freeze({ id: nextId(state, "res"), label }),
                owner: self,
                container: null,
                portions: new Map(),
                alive: true,
                element
            };
            state.resources.set(resource.handle.id, resource);
            self.resources.push(resource);
            unit.undo.push(() => {
                resource.alive = false;
                state.resources.delete(resource.handle.id);
                self.resources.splice(self.resources.indexOf(resource), 1);
            });
            return resource.handle;
        },
        resolve: (designation) => {
            guard();
            const part = state.resources.get(designation.attribution);
            const valid = part !== undefined && part.alive && part.owner === self &&
                part.container !== null &&
                part.container.resource.handle.id === designation.resource &&
                part.container.portion === designation.portion &&
                part.container.resource.portions.get(designation.portion) === part;
            if (!valid) {
                failUnit(unit, new TransportError("INVALID_DESIGNATION", `designation of portion "${designation.portion}" does not resolve to a living part owned by ${self.handle.name} (8.5, 9.10)`));
            }
            return part.handle;
        },
        project: (resource, label, write) => {
            guard();
            const record = ownedResource(resource, " (A1.b)");
            unit.effects.push({
                owner: self,
                label,
                context: cause,
                target: { part: record },
                run: () => {
                    if (!record.alive)
                        return;
                    if (record.element === null) {
                        throw new BonsaiError("NOT_MATERIALIZED", `${record.handle.label} is not materialized (9.10)`);
                    }
                    write(record.element);
                }
            });
        },
        checkPart: (resource, check) => {
            guard();
            const record = ownedResource(resource, " (A1.b)");
            if (record.alive && record.element !== null)
                check(record.element);
        },
        simulate: (resource, type) => {
            guard();
            const record = ownedResource(resource, " (A1.b)");
            state.rights.set(cause.id, unit.right);
            const token = Object.freeze({
                kind: "correlation",
                occurrence: self.handle.occurrence,
                context: cause
            });
            unit.effects.push({
                owner: self,
                label: `simulate ${type}`,
                context: cause,
                target: { part: record },
                run: () => {
                    const element = record.element;
                    if (element === null) {
                        throw new BonsaiError("NOT_MATERIALIZED", `${record.handle.label} is not materialized (9.10)`);
                    }
                    state.simulating = { element, type, token };
                    try {
                        // dispatchEvent, not element.click(): the drain may run inside the host's own dispatch of a
                        // click on this element, and the host ignores a nested click() while one is in progress.
                        const view = element.ownerDocument.defaultView;
                        const event = type === "click"
                            ? new view.MouseEvent(type, { bubbles: true })
                            : new view.Event(type, { bubbles: true });
                        element.dispatchEvent(event);
                    }
                    finally {
                        state.simulating = null;
                    }
                }
            });
        },
        attributed: (resource) => [...ownedResource(resource, "").portions.keys()],
        destroy: (child) => {
            guard();
            const record = state.components.get(child.occurrence);
            if (record === undefined || record.parent !== self) {
                failUnit(unit, new TransportError("NOT_OWNER", `${self.handle.name} is not the parent of ${child.name} (A1.b, T1)`));
            }
            destroyComponent(state, { record: record, cause, unit });
        },
        state: () => {
            if (self.entity === null) {
                failUnit(unit, new TransportError("NOT_OWNER", `${self.handle.name} owns no Entity`));
            }
            return self.entity.state;
        },
        mutate: (recipe) => {
            guard();
            const entity = self.entity;
            if (entity === null) {
                failUnit(unit, new TransportError("NOT_OWNER", `${self.handle.name} owns no Entity (16.2)`));
            }
            const previous = entity.state;
            const [next, patches, inversePatches] = Immer.produceWithPatches(previous, recipe);
            if (next === previous)
                return null;
            entity.state = next;
            // Immutable states: restoring the previous reference is an exact undo (G7).
            unit.undo.push(() => {
                entity.state = previous;
            });
            unit.touched.add(self);
            return { previous, next, patches, inversePatches };
        },
        journal: (undo) => {
            guard();
            unit.undo.push(undo);
        },
        mayCommand: () => {
            guard();
            return unit.right;
        },
        prepareEffect: (label, run, options) => {
            guard();
            unit.effects.push({
                owner: self,
                label,
                run,
                context: cause,
                target: { owner: self, key: options?.target ?? "" }
            });
        },
        correlate: () => {
            guard();
            state.rights.set(cause.id, unit.right);
            return Object.freeze({
                kind: "correlation",
                occurrence: self.handle.occurrence,
                context: cause
            });
        }
    };
}

/**
 * Engagement of the effects a validated unit prepared (C.3).
 *
 * @internal
 */
/**
 * Engages in preparation order. A synchronous failure closes the resource the
 * effect aims at and, for a part, every part below it: later effects aiming at
 * a closed resource are not attempted, the others are engaged. Sibling parts
 * are disjoint (T7), so one failing slot does not deprive the others, whatever
 * their declaration order.
 */
function engageEffects(state, effects) {
    if (effects.length === 0)
        return;
    const lines = [];
    // Closed resources, each with the index of the failed line that closed it.
    const closedParts = new Map();
    const closedKeys = new Map();
    const closedBy = (target) => {
        if ("part" in target) {
            for (let part = target.part; part !== null; part = part.container?.resource ?? null) {
                const index = closedParts.get(part);
                if (index !== undefined)
                    return index;
            }
            return undefined;
        }
        return closedKeys.get(target.owner)?.get(target.key);
    };
    const close = (target, index) => {
        if ("part" in target) {
            closedParts.set(target.part, index);
            return;
        }
        const keys = closedKeys.get(target.owner) ?? new Map();
        keys.set(target.key, index);
        closedKeys.set(target.owner, keys);
    };
    for (const effect of effects) {
        const closingLine = closedBy(effect.target);
        if (closingLine !== undefined) {
            lines.push({ effect, outcome: "not-attempted", closedBy: closingLine });
            continue;
        }
        try {
            effect.run();
            lines.push({ effect, outcome: "engaged" });
        }
        catch (error) {
            close(effect.target, lines.length);
            lines.push({ effect, outcome: "failed", error });
        }
    }
    // The engagement report is admitted to each living owner that declares it, as a
    // correlated result carrying its own lines only (C.3); the trace keeps the whole list.
    const owners = [...new Set(lines.map((line) => line.effect.owner))];
    const admitted = new Set();
    const abandoned = [];
    for (const owner of owners) {
        if (owner.status === "destroyed" || owner.declaration.locals?.["$effects"] === undefined) {
            continue;
        }
        const own = lines.filter((line) => line.effect.owner === owner);
        const child = childContext(state, own[0].effect.context);
        if (child.depth > state.causalBound) {
            abandoned.push({ type: "admission-abandoned", reason: "causal bound", name: "$effects" });
            continue;
        }
        admitted.add(owner);
        state.queue.push({
            kind: "local",
            target: owner,
            name: "$effects",
            payload: capture(own.map(({ effect, outcome }) => ({ label: effect.label, outcome }))),
            context: child
        });
    }
    recordTrace(state, {
        type: "effects",
        report: lines.map(({ effect, outcome, error, closedBy: closingLine }) => ({
            owner: effect.owner.handle.name,
            label: effect.label,
            outcome,
            ...(outcome === "failed" ? { error } : {}),
            ...(closingLine === undefined ? {} : { closedBy: closingLine }),
            context: effect.context,
            admitted: admitted.has(effect.owner)
        }))
    });
    for (const entry of abandoned)
        recordTrace(state, entry);
}

/**
 * Validation units (9.13): a treatment runs in one unit, which either
 * validates, then publishes its deferred messages and engages its effects,
 * or fails and restores everything it journaled (G7).
 *
 * @internal
 */
/** Runs `body` in a new unit owned by `owner`; returns the failure, or `null` once validated. */
function runUnit(state, { owner, cause, body, right = false }) {
    const startedAt = state.now();
    const unit = {
        open: true,
        staged: [],
        undo: [],
        effects: [],
        touched: new Set(),
        restitutions: [],
        right,
        poisoned: null
    };
    state.currentUnit = unit;
    state.activeComponents.push(owner);
    let failure = null;
    try {
        body(createUnitContext(state, { self: owner, cause, unit }));
    }
    catch (error) {
        failure = { error };
    }
    finally {
        state.activeComponents.pop();
        unit.open = false;
        state.currentUnit = null;
    }
    // A Query error or a refused submission cannot be recovered locally (G7).
    if (failure === null && unit.poisoned !== null) {
        // The author intercepted a Query failure: the unit fails anyway (G7).
        failure = {
            error: new TransportError("UNRECOVERABLE", "Query refused or failed: the unit is cancelled and cannot resume locally (G7)", unit.poisoned.error)
        };
    }
    if (failure === null)
        failure = checkInvariants(unit);
    if (failure !== null) {
        attachContext(failure.error, cause);
        // An intercepted refusal reported by UNRECOVERABLE is also dated (ADR-04).
        if (unit.poisoned !== null)
            attachContext(unit.poisoned.error, cause);
        for (let index = unit.undo.length - 1; index >= 0; index--) {
            try {
                unit.undo[index]();
            }
            catch {
                // Undo must not throw; a failing undo is a kernel defect.
            }
        }
        recordTrace(state, {
            type: "unit-failed",
            owner: owner.handle.name,
            context: cause,
            error: failure.error
        });
        reportLongRun(state, {
            type: "long-unit",
            startedAt,
            owner: owner.handle.name,
            context: cause
        });
        return failure;
    }
    for (const entry of unit.restitutions)
        recordTrace(state, entry);
    state.queue.push(...unit.staged);
    engageEffects(state, unit.effects);
    reportLongRun(state, { type: "long-unit", startedAt, owner: owner.handle.name, context: cause });
    return null;
}
/** A4.a: business invariants of every Entity touched by the unit. */
function checkInvariants(unit) {
    for (const record of unit.touched) {
        if (record.status === "destroyed" || record.entity === null)
            continue;
        const failure = checkEntityState(record.entity.definition, record.entity.state);
        if (failure !== null)
            return failure;
    }
    return null;
}
/**
 * A4.a: the invariants of an Entity, checked on a state — its own at the end
 * of a unit, or a candidate before a restoration (ADR-40).
 */
function checkEntityState(definition, state) {
    for (const invariant of definition.invariants ?? []) {
        let result;
        try {
            result = invariant.check(state);
        }
        catch (error) {
            return { error };
        }
        const issues = typeof result === "boolean" ? [] : result;
        if (result === false || issues.length > 0) {
            return {
                error: new InvariantError(definition.name, invariant.name, issues)
            };
        }
    }
    return null;
}
/** Reports a unit or a drain longer than the threshold (ADR-35, O2). */
function reportLongRun(state, report) {
    const durationMs = state.now() - report.startedAt;
    if (durationMs <= state.longUnitMs)
        return;
    if (report.type === "long-unit") {
        recordTrace(state, {
            type: report.type,
            owner: report.owner,
            context: report.context,
            durationMs
        });
    }
    else {
        recordTrace(state, {
            type: report.type,
            units: report.units,
            context: report.context,
            durationMs
        });
    }
}

/** Builds the read-only view of a root; it reads the state, never changes it. */
function inspectRoot(state) {
    const living = () => Array.from(state.registry.values()).filter((channel) => channel.alive);
    const recordOf = (namespace) => {
        const channel = state.registry.get(namespace);
        return channel?.alive === true ? channel.owner : null;
    };
    return Object.freeze({
        channels: () => living().map(({ namespace, owner }) => {
            var _a;
            const declaration = owner.declaration.channel;
            const events = {};
            for (const event of declaration?.events ?? [])
                events[event] = [];
            for (const subscription of state.subscriptions) {
                if (!subscription.alive || subscription.namespace !== namespace)
                    continue;
                (events[_a = subscription.event] ?? (events[_a] = [])).push(subscription.owner.handle.name);
            }
            return Object.freeze({
                namespace,
                owner: owner.handle.name,
                commands: Object.freeze(Object.keys(declaration?.commands ?? {})),
                queries: Object.freeze(Object.keys(declaration?.queries ?? {})),
                events: Object.freeze(events)
            });
        }),
        entities: () => {
            const entities = {};
            for (const { namespace, owner } of living()) {
                if (owner.entity !== null)
                    entities[namespace] = owner.entity.state;
            }
            return entities;
        },
        ownerOf: (namespace) => recordOf(namespace)?.handle ?? null,
        checkEntity: (namespace, candidate) => {
            const entity = recordOf(namespace)?.entity ?? null;
            if (entity === null)
                throw new Error(`the Channel "${namespace}" has no Entity`);
            return checkEntityState(entity.definition, candidate);
        }
    });
}

/**
 * Creation order of the children declared by a Manifest (16.9, D14, C.1).
 *
 * @internal
 */
/**
 * Orders the entries so that each comes after its initial Query dependencies;
 * among entries without remaining dependency, declaration order decides. A
 * cycle or an unknown dependency is refused before startup (C.1).
 */
function orderManifest(entries) {
    const byNamespace = new Map();
    for (const entry of entries) {
        if (entry.channel !== undefined)
            byNamespace.set(entry.channel.namespace, entry);
    }
    for (const entry of entries) {
        for (const dependency of entry.dependsOn ?? []) {
            if (!byNamespace.has(dependency)) {
                throw new ManifestError("UNKNOWN_DEPENDENCY", `${entry.name} depends on unknown namespace "${dependency}" (C.1)`);
            }
        }
    }
    const ordered = [];
    const placed = new Set();
    while (ordered.length < entries.length) {
        const next = entries.find((entry) => !placed.has(entry) &&
            (entry.dependsOn ?? []).every((dependency) => placed.has(byNamespace.get(dependency))));
        if (next === undefined) {
            const blocked = entries.filter((entry) => !placed.has(entry)).map((entry) => entry.name);
            throw new ManifestError("CYCLIC_DEPENDENCIES", `cyclic initial dependencies between ${blocked.join(", ")} (C.1)`);
        }
        ordered.push(next);
        placed.add(next);
    }
    return ordered;
}

/**
 * Execution kernel (migration lots M1–M6) — one Root per model.
 *
 * Realises the guarantees of the communication infrastructure
 * (docs/theorie.md §13 and annex C):
 *
 * - G1  delivery to the Channel owner, to subscription owners, to the author
 *       of a local message; responses to the author only.
 * - G2  values captured by copy at submission, responses at return (C.5).
 * - G3  no delivery to a destroyed Channel, subscription or component;
 *       reservations bound to a determined subscription (C.2, C.6).
 * - G5  deferred messages delivered only after the producing unit validates;
 *       Queries synchronous, refused towards a target not ready or active.
 * - G6  one registry per Root: no message crosses roots.
 * - G7  a failing unit restores what it journaled, drops its creations,
 *       destructions and deferred messages; Query errors poison the unit.
 * - G8  causal contexts created and propagated by the kernel only.
 * - D8  production order; subscription order; rank fixed at emission.
 * - D9  causal depth checked before any submission.
 * - C.3 effects prepared during the unit, engaged in order after it
 *       validates; a synchronous failure closes the resource the effect
 *       aims at (and, for a part, the parts below it), the rest goes on.
 *
 * Later lots added the Entity journal and invariants (M2), structural parts
 * and the host document (M3–M4), closed-world qualification of host sources
 * and D18 (M5).
 */
var _Root_state;
/**
 * One Root per model (G6). The class only starts the model and admits the
 * facts of the host; the modules of this folder realise the guarantees, on a
 * state the class keeps private.
 */
class Root {
    constructor(options) {
        _Root_state.set(this, void 0);
        __classPrivateFieldSet(this, _Root_state, createRootState(options), "f");
    }
    /** Technical trace, outside the application transport. */
    get trace() {
        return __classPrivateFieldGet(this, _Root_state, "f").trace;
    }
    /**
     * Startup: an exceptional validation unit whose cause is an origin (§2.5).
     * Deferred messages and admissions wait for its success; its failure
     * abandons the model under construction (C.1).
     */
    start(init) {
        const state = __classPrivateFieldGet(this, _Root_state, "f");
        if (state.lifecycle !== "created") {
            throw new TransportError("ROOT_ABANDONED", `root cannot start from state "${state.lifecycle}"`);
        }
        state.lifecycle = "starting";
        const cause = originContext(state, "startup");
        const failure = runUnit(state, {
            owner: state.rootRecord,
            cause,
            body: (context) => init(context)
        });
        if (failure !== null) {
            state.lifecycle = "abandoned";
            state.registry.clear();
            state.subscriptions.length = 0;
            state.queue.length = 0;
            throw new StartupError(failure.error);
        }
        state.lifecycle = "started";
        drain(state);
    }
    /**
     * Starts from a Manifest (16.9, D14). C.1: the root first declares all its
     * children and establishes their Channels, then initializes them in an
     * order that respects their initial Query dependencies; among children
     * without remaining dependency, declaration order decides; a cycle or an
     * unknown dependency is refused before startup. A Channel established does
     * not make its target consultable: a Query towards a child not yet
     * initialized fails as not ready (D14).
     */
    startFromManifest(entries) {
        const ordered = orderManifest(entries);
        const state = __classPrivateFieldGet(this, _Root_state, "f");
        this.start((context) => {
            const scope = { cause: context.cause, unit: state.currentUnit };
            const declared = ordered.map((declaration) => declareComponent(state, { ...scope, parent: state.rootRecord, declaration }));
            for (const record of declared) {
                initializeComponent(state, record, scope);
            }
        });
    }
    /**
     * Admission of an occurrence of the host or of an external system (A5.c).
     * The preamble mutates nothing: it checks the occurrence of life, qualifies
     * the context (C.4), captures the payload and queues a local message.
     */
    admit(target, { local, payload, admission }) {
        admit(__classPrivateFieldGet(this, _Root_state, "f"), { target, local, payload, admission });
    }
    /**
     * A reading of the living Channels, their subscribers and the state of the
     * Entities, for the DevTools (ADR-40). Outside the application transport
     * (O2): it admits nothing and creates no message.
     */
    inspect() {
        return inspectRoot(__classPrivateFieldGet(this, _Root_state, "f"));
    }
}
_Root_state = new WeakMap();

export { DESCRIBE, InvariantError, ManifestError, Root, StartupError, TransportError, capture, describeComponent, holdsAttributedContent, ownerPartOf, partElement, reportToConsole, wasAdopted };

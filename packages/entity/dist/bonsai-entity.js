/**
 * @bonsai/entity - Version 1.0.0-rc.1
 * Bundled by Bonsai Build System
 * Date: 2027-01-01T20:45:07.526Z
 */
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

/** Source of the current state of each bound Entity. */
const stateSources = new WeakMap();
/**
 * @internal Framework use only (`@bonsai/feature`).
 *
 * Binds an Entity to the kernel's current state for the duration of a handler.
 * Returns the function that restores the previous binding (bindings nest when
 * a Query reaches the same Feature again).
 */
function bindEntityState(entity, source) {
    const previous = stateSources.get(entity);
    stateSources.set(entity, source);
    return () => {
        if (previous === undefined)
            stateSources.delete(entity);
        else
            stateSources.set(entity, previous);
    };
}
/** Source of the current state of an Entity, when a handler of its Feature is running. */
function boundStateSource(entity) {
    return stateSources.get(entity);
}

var _Entity_initialState;
/**
 * Entity — description of the domain state of a Feature (I6, I22, I46).
 *
 * Abstract class: subclasses must implement `defineInitialState()`.
 *
 * @template TStructure - The state type, constrained to TJsonSerializable.
 * @template TIntent - The closed list of intents of `context.mutate`, of the
 *   form `namespace:verbNoun` (ADR-12, I104). Required: an Entity that declares
 *   no intents does not compile.
 */
class Entity {
    constructor() {
        /**
         * Copy of the initial state, returned by `initialState` (ADR-10).
         */
        _Entity_initialState.set(this, void 0);
        __classPrivateFieldSet(this, _Entity_initialState, this.defineInitialState(), "f");
    }
    // ─── Overridable configuration ─────────────────────────────────────────
    /**
     * Business invariants (11.3, A4.a). Verified by the kernel at the end of
     * every validation unit that touched the state and at the end of startup;
     * a violation fails the unit, which is rolled back (G7).
     */
    get invariants() {
        return [];
    }
    /**
     * Schema of the state (ADR-11): a shape invariant, named `"schema"`, verified
     * with the other invariants. Optional: `null` by default. It validates and
     * never transforms (I63): its input and output types are `TStructure`.
     */
    get schema() {
        return null;
    }
    // ─── Public API ──────────────────────────────────────────────────────
    /**
     * Current state, frozen, while a handler of the owning Feature is running.
     *
     * @throws outside a handler: the current state is observed through a Query.
     */
    get state() {
        const source = boundStateSource(this);
        if (source === undefined) {
            throw new BonsaiError("OUTSIDE_HANDLER", `"${this.constructor.name}".state is readable only inside a handler of its Feature (G5, I6)`, { suggestion: "Observe the current state through a Query of its Feature." });
        }
        return source();
    }
    /**
     * Returns the initial state as defined at construction (ADR-10).
     */
    get initialState() {
        return __classPrivateFieldGet(this, _Entity_initialState, "f");
    }
}
_Entity_initialState = new WeakMap();

/** Name of the invariant a schema becomes (ADR-11). */
const SCHEMA_INVARIANT = "schema";
/**
 * Turns the schema of an Entity into a shape invariant (ADR-11): verified with
 * the other invariants, at the end of every unit that touched the state and at
 * the end of startup (A4.a). An asynchronous schema violates it: a validation
 * unit is synchronous.
 */
function schemaInvariant(schema) {
    return {
        name: SCHEMA_INVARIANT,
        check: (state) => {
            const result = schema["~standard"].validate(state);
            if (result instanceof Promise) {
                return [{
                        path: "",
                        message: "asynchronous schema: an Entity schema validates synchronously (ADR-11)"
                    }];
            }
            return (result.issues ?? []).map(toInvariantIssue);
        }
    };
}
/** `{ message, path: [{ key: "items" }, 0] }` → `{ path: "items.0", message }`. */
function toInvariantIssue(issue) {
    const path = (issue.path ?? [])
        .map((segment) => String(typeof segment === "object" ? segment.key : segment))
        .join(".");
    return { path, message: issue.message };
}

/**
 * @internal Framework use only (`@bonsai/feature`).
 *
 * What the kernel needs to own the state of an Entity: its name, its initial
 * state and its invariants. The schema, when there is one, becomes the first
 * invariant (ADR-11): the shape is checked before the rules that rely on it.
 */
function describeEntity(entity) {
    return {
        name: entity.constructor.name,
        initial: entity.initialState,
        invariants: entity.schema === null
            ? entity.invariants
            : [schemaInvariant(entity.schema), ...entity.invariants]
    };
}

export { Entity, bindEntityState, describeEntity };

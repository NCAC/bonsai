/**
 * @bonsai/entity - Version 0.2.0
 * Bundled by Bonsai Build System
 * Date: 2026-12-21T15:30:05.452Z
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
    // ─── Public API ──────────────────────────────────────────────────────
    /**
     * Current state, frozen, while a handler of the owning Feature is running.
     *
     * @throws outside a handler: the current state is observed through a Query.
     */
    get state() {
        const source = boundStateSource(this);
        if (source === undefined) {
            throw new BonsaiError("OUTSIDE_HANDLER", `"${this.constructor.name}".state is readable only inside a handler of its Feature. ` +
                "Observe the current state through a Query (G5, I6).");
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

/**
 * @internal Framework use only (`@bonsai/feature`).
 *
 * What the kernel needs to own the state of an Entity: its name, its initial
 * state and its invariants.
 */
function describeEntity(entity) {
    return {
        name: entity.constructor.name,
        initial: entity.initialState,
        invariants: entity.invariants
    };
}

export { Entity, bindEntityState, describeEntity };

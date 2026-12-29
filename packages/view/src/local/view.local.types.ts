/**
 * @bonsai/view — local state of a View (ADR-17, view.md annex B)
 *
 * The local state is an internal resource of the View (16.5): declared by the
 * `local` field of its contract, read and changed through the context of its
 * handlers, undone with a failed unit (G7) and ended with the View (T3). Types only.
 *
 * Invariants:
 *   I42 — typed and declared, reactive, confined, never broadcast, ended with the View
 *   I45 — the state of a Behavior is a part of it (strate 2b)
 *   I57 — `local` is a reserved key, not a Channel
 */

import type { TJsonSerializable } from "@bonsai/entity";
import type { Draft, Immutable } from "immer";
import type { TViewContract } from "../view.contract.types";

/** Shape of a local state: top-level keys, serializable values (like an Entity state). */
export type TLocalState = { readonly [key: string]: TJsonSerializable };

/**
 * Whether a contract declares a local state: `{}` (the default) declares none.
 * `any` (a View of unknown contract, `TViewClass`) declares none either, so
 * that every View class stays assignable to it.
 */
export type THasLocal<TContract extends TViewContract> = 0 extends 1 & TContract ? false
  : keyof TContract["local"] extends never ? false
  : true;

/** Keys of the local state of a contract. */
export type TLocalKey<TContract extends TViewContract> = keyof TContract["local"] & string;

/** The local state as handlers read it: frozen. */
export type TLocalValue<TContract extends TViewContract> = Immutable<TContract["local"]>;

/** Read access, given to every handler of a View that declares a local state. */
export type TLocalRead<TContract extends TViewContract> = THasLocal<TContract> extends true ? {
    /** Current local state, frozen; reflects every `updateLocal` already made. */
    readonly local: TLocalValue<TContract>;
  }
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  : {};

/** Read and write access, given to the handlers of host facts and Events. */
export type TLocalAccess<TContract extends TViewContract> = THasLocal<TContract> extends true ?
    & TLocalRead<TContract>
    & {
      /**
       * Changes the local state with an Immer recipe; journaled, undone if the
       * unit fails (G7). Callbacks and bindings react at the end of the handler.
       */
      updateLocal(recipe: (draft: Draft<TContract["local"]>) => void): void;
    }
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  : {};

/** Payload of a callback `onLocal{Key}Updated` (N1). */
export type TLocalUpdate<TValue> = {
  readonly actual: TValue;
  readonly previous: TValue;
};

/** Name of the N1 callback of a key: `"currentStep"` → `"onLocalCurrentStepUpdated"`. */
export type TLocalKeyHandlerName<TKey extends string> = `onLocal${Capitalize<TKey>}Updated`;

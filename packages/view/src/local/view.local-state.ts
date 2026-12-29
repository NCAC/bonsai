import { BonsaiError } from "@bonsai/error";
import { Immer } from "@bonsai/immer";
import type { TUnitContext } from "@bonsai/kernel";
import type { TLocalState } from "./view.local.types";

/** One top-level key whose value changed during a handler. */
export type TLocalChange = {
  readonly key: string;
  readonly previous: unknown;
  readonly actual: unknown;
};

/**
 * Holder of the local state of a View instance (16.5, ADR-17). Every update
 * is journaled in the unit that makes it, so a failed unit restores the
 * previous state (G7); the state ends with the instance (T3).
 */
export class LocalStateHolder {
  readonly #component: string;
  #value: TLocalState | null = null;
  #declared = false;
  /** Set while N1 callbacks run: they may read, never update (no loop). */
  #notifying = false;

  constructor(component: string) {
    this.#component = component;
  }

  /** Whether the View declares a local state: its initial state has at least one key. */
  get declared(): boolean {
    return this.#declared;
  }

  /** Current state, frozen; `null` before the View is initialised. */
  get value(): TLocalState | null {
    return this.#value;
  }

  /**
   * Sets the initial state, in the unit that creates the View (§2.5). A
   * creation that fails never publishes the View, so nothing needs undoing.
   */
  start(initial: TLocalState): void {
    if (typeof initial !== "object" || initial === null || Array.isArray(initial)) {
      throw new BonsaiError(
        "INVALID_LOCAL_STATE",
        `${this.#component}.localState must return an object of top-level keys.`,
        { component: this.#component }
      );
    }
    this.#value = Immer.freeze(initial, true);
    this.#declared = Object.keys(initial).length > 0;
  }

  /** Applies an Immer recipe; a recipe that changes nothing records nothing. */
  update(context: TUnitContext, recipe: (draft: Record<string, unknown>) => void): void {
    if (this.#notifying) {
      throw new BonsaiError(
        "LOCAL_UPDATE_IN_CALLBACK",
        `updateLocal is refused in a callback onLocal…Updated of ${this.#component} (ADR-17).`,
        {
          component: this.#component,
          suggestion: "Change the local state in the handler of the fact or of the Event."
        }
      );
    }
    // `updateLocal` is offered only once the View is created with a declared state.
    const previous = this.#value!;
    const next = Immer.produce(previous, recipe as (draft: unknown) => void) as TLocalState;
    if (next === previous) return;
    // Journal first: outside a unit it throws, and the state stays untouched (A5.a).
    context.journal(() => {
      this.#value = previous;
    });
    this.#value = next;
  }

  /**
   * Top-level keys whose value differs from `before`, in the order of the
   * current state. Handlers run only after creation: both states exist.
   */
  changesSince(before: TLocalState | null): TLocalChange[] {
    const after = this.#value!;
    if (before === after) return [];
    const previous = before!;
    const changes: TLocalChange[] = [];
    for (const key of Object.keys(after)) {
      if (!Object.is(previous[key], after[key])) {
        changes.push({ key, previous: previous[key], actual: after[key] });
      }
    }
    return changes;
  }

  /** Runs N1 callbacks; `update` is refused while they run. */
  notifying(action: () => void): void {
    const previous = this.#notifying;
    this.#notifying = true;
    try {
      action();
    } finally {
      this.#notifying = previous;
    }
  }
}

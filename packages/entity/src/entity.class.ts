import { BonsaiError } from "@bonsai/error";
import { boundStateSource } from "./entity.state-binding";
import type { TEntityInvariant, TJsonSerializable } from "./entity.state.types";

/**
 * Entity — description of the domain state of a Feature (I6, I22, I46).
 *
 * Abstract class: subclasses must implement `defineInitialState()`.
 *
 * @template TStructure - The state type, constrained to TJsonSerializable.
 */
export abstract class Entity<TStructure extends TJsonSerializable> {
  /**
   * Copy of the initial state, returned by `initialState` (ADR-10).
   */
  readonly #initialState: TStructure;

  constructor() {
    this.#initialState = this.defineInitialState();
  }

  // ─── Abstract ────────────────────────────────────────────────────────

  /**
   * Returns the initial state of the Entity.
   * Every concrete subclass MUST implement this method.
   */
  protected abstract defineInitialState(): TStructure;

  // ─── Overridable configuration ─────────────────────────────────────────

  /**
   * Business invariants (11.3, A4.a). Verified by the kernel at the end of
   * every validation unit that touched the state and at the end of startup;
   * a violation fails the unit, which is rolled back (G7).
   */
  get invariants(): ReadonlyArray<TEntityInvariant<TStructure>> {
    return [];
  }

  // ─── Public API ──────────────────────────────────────────────────────

  /**
   * Current state, frozen, while a handler of the owning Feature is running.
   *
   * @throws outside a handler: the current state is observed through a Query.
   */
  get state(): TStructure {
    const source = boundStateSource(this);
    if (source === undefined) {
      throw new BonsaiError(
        "OUTSIDE_HANDLER",
        `"${this.constructor.name}".state is readable only inside a handler of its Feature. ` +
          "Observe the current state through a Query (G5, I6)."
      );
    }
    return source() as TStructure;
  }

  /**
   * Returns the initial state as defined at construction (ADR-10).
   */
  get initialState(): TStructure {
    return this.#initialState;
  }
}

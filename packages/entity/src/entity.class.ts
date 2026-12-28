import { BonsaiError } from "@bonsai/error";
import type { TIntentForm } from "./entity.intent.types";
import { boundStateSource } from "./entity.state-binding";
import type { TEntityInvariant, TJsonSerializable } from "./entity.state.types";
import type { TEntitySchema } from "./schema/entity.schema.types";

/** Key of the type-only member that carries the intent list (ADR-12). */
declare const INTENTS: unique symbol;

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
export abstract class Entity<TStructure extends TJsonSerializable, TIntent extends TIntentForm> {
  /**
   * Type-level only: carries `TIntent` so that the list takes part in type
   * checks (an unused type parameter would be ignored). Nothing exists at runtime.
   */
  declare readonly [INTENTS]?: TIntent;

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

  /**
   * Schema of the state (ADR-11): a shape invariant, named `"schema"`, verified
   * with the other invariants. Optional: `null` by default. It validates and
   * never transforms (I63): its input and output types are `TStructure`.
   */
  get schema(): TEntitySchema<TStructure> | null {
    return null;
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
        `"${this.constructor.name}".state is readable only inside a handler of its Feature (G5, I6)`,
        { suggestion: "Observe the current state through a Query of its Feature." }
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

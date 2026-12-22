import type { TFeatureContract } from "@bonsai/feature";
import type { TResourceHandle, TUnitContext } from "@bonsai/kernel";
import type { TLocalState } from "../local/view.local.types";
import type { TCheckedBinding } from "../render/view.template-check.types";
import type { TUIContract } from "../ui/view.ui-contract.types";

/**
 * What the description of a View needs from one of its parts — the View
 * itself or one of its Behaviors (ADR-21) — once its declarations are read.
 * A part keeps its own state; this is how the description drives it.
 *
 * @internal
 */
export type TPartRuntime = {
  /** Class name, for the messages of errors. */
  readonly name: string;
  readonly features: TFeatureContract;
  readonly uiEvents: TUIContract;
  readonly selectors: Readonly<Record<string, string>>;
  readonly bindings: readonly TCheckedBinding[];
  /** Names of the methods the part declares: candidates for its handlers (I48). */
  readonly methods: readonly string[];
  /** The part itself, receiver of its handlers. */
  readonly receiver: Record<string, (...args: unknown[]) => void>;
  /** Makes the unit context available to `getUI` and `params` while the action runs. */
  run<TResult>(context: TUnitContext, action: () => TResult): TResult;
  /** Evaluates `localState` and checks the `local` keys of the bindings against it (ADR-17). */
  startLocal(context: TUnitContext): void;
  /** Current local state of the part, to compare at the end of a treatment. */
  snapshot(): TLocalState | null;
  /**
   * Calls the N1 callbacks of the keys changed since `before` (ADR-17) and
   * returns those keys.
   */
  notify(context: TUnitContext, before: TLocalState | null): ReadonlySet<string>;
  /** One projection pass on some of its bindings. */
  project(
    context: TUnitContext,
    bindings: readonly TCheckedBinding[],
    creation: boolean,
    part?: TResourceHandle
  ): void;
  /** Contexts given to its handlers, typed by its contract. */
  eventContext(context: TUnitContext): unknown;
  factContext(context: TUnitContext): unknown;
};

/** Options of a part when the View describes it. @internal */
export type TPartOptions = {
  /** Initial HTML of the part: `templates.root` excludes it. Empty for a Behavior. */
  readonly initial: string;
  /** Whether `templates.root` is allowed: only for the View, which has a part. */
  readonly allowRoot: boolean;
  /** Whether the host View covers its whole part with `templates.root`: then the part projects nothing. */
  readonly hostRoot: boolean;
};

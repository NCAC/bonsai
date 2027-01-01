import type { TCausalContext, TOriginKind } from "@bonsai/types";
import type { TReadContext, TUnitContext } from "./kernel.contexts.types";

/**
 * Execution kernel — public types (migration lots M1–M6).
 *
 * The kernel realises the communication guarantees of the theory
 * (docs/theorie.md §13, annex C): G1–G3, G5–G8, D8 and D9. Every component
 * base class runs on it since lots M6.1–M6.3; the legacy `Channel`/`Radio`
 * were removed in M6.3b.
 *
 * Vocabulary follows the theory: Command, Query, Event, local message,
 * deferred message (9.12), validation unit (9.13), effect (11.8).
 */

// Causal context (10.5, G8): declared in @bonsai/types so that @bonsai/error
// can name it without a package cycle; re-exported here unchanged (ADR-04).
export type { TCausalContext, TOriginKind };

/** Opaque handle on a living component occurrence (C.2). */
export type TComponentHandle = {
  /** Non-reusable occurrence identifier. */
  readonly occurrence: string;
  readonly name: string;
};

/** One problem found by an invariant: where in the state, and what (ADR-11). */
export type TInvariantIssue = {
  /** Dotted path in the state (`items.0.quantity`); empty for the whole state. */
  readonly path: string;
  readonly message: string;
};

/**
 * A business invariant on an Entity state (11.3). `check` returns `true`, or
 * an empty list, when satisfied; `false`, or the list of the problems found,
 * when violated. It is verified at the successful end of each validation unit
 * that touched the Entity, and at the end of startup (A4.a).
 */
export type TInvariant<TState> = {
  readonly name: string;
  readonly check: (state: TState) => boolean | ReadonlyArray<TInvariantIssue>;
};

/** State of the domain owned by a Feature, with its invariants (16.2). */
export type TEntityDefinition<TState> = {
  readonly name: string;
  readonly initial: TState;
  readonly invariants?: ReadonlyArray<TInvariant<TState>>;
};

/** Handler of a deferred message (Command, Event, local message). */
export type TDeferredHandler = (payload: unknown, context: TUnitContext) => void;

/** Handler of a Query: read-only context (A3.g). */
export type TQueryHandler = (params: unknown, context: TReadContext) => unknown;

/**
 * Declared contract of a component (D16). Everything a component handles is
 * declared at its creation; nothing is registered later.
 */
export type TComponentDeclaration = {
  readonly name: string;
  /** Own Channel, distinguished by a namespace (A3.b). */
  readonly channel?: {
    readonly namespace: string;
    readonly commands?: Readonly<Record<string, TDeferredHandler>>;
    readonly queries?: Readonly<Record<string, TQueryHandler>>;
    /** Events this component may emit on its own Channel (A3.e). */
    readonly events?: readonly string[];
  };
  /**
   * Namespaces of the Channels this component may query (P2, D16, I17): a
   * Query towards any other Channel fails the author's unit
   * (`UNDECLARED_DEPENDENCY`). Absent: the component queries nothing.
   */
  readonly queriedNamespaces?: readonly string[];
  /** Subscriptions, in declaration order (D8). */
  readonly listens?: ReadonlyArray<{
    readonly namespace: string;
    readonly event: string;
    readonly handler: TDeferredHandler;
  }>;
  /** Local messages, including admissions of facts (9.5, A5.c). */
  readonly locals?: Readonly<Record<string, TDeferredHandler>>;
  /** Initialisation, executed inside the creator's validation unit (§2.5). */
  readonly init?: (context: TUnitContext) => void;
  /**
   * The component belongs to the user interface (11.1): its Commands are
   * restricted by D18 to reactions whose trigger grants the right.
   */
  readonly ui?: boolean;
  /**
   * Selector of an element rendered by the server that is the component's part
   * (ADR-46): resolved in the container, adopted and never created. Absent: the
   * part is created, or adopted by its portion (H1).
   */
  readonly root?: string;
  /**
   * Host events admitted in the component's part, by type, with the local
   * message that receives them (D10, D16). Only occurrences whose innermost
   * part is the component's own are admitted.
   */
  readonly dom?: Readonly<Record<string, string | TDomAdmission>>;
  /** Entity owned by the component (D4: exactly one for a Feature). */
  readonly entity?: TEntityDefinition<any>;
};

/**
 * Admission of a host event type with the UI keys it can be attributed to: the
 * payload is `{ type, ui }` (plus `data`, see below); `ui` is the first key, in declaration order, whose selector matches
 * the target or an ancestor inside the part — the key `root` designates the element of the part itself,
 * hence every target, and comes after the other keys (ADR-46); without `keys`, it is the target's
 * `data-ui` attribute. When several keys designate the target (D13), the
 * payload also carries `matches`: every such key, in declaration order, with
 * its own captured `data`; the occurrence is still admitted once.
 */
export type TDomAdmission = {
  readonly local: string;
  readonly keys?: Readonly<Record<string, string>>;
  /**
   * UI keys whose occurrences of this type have the host's default action
   * cancelled at capture, before any treatment and whatever its outcome (D20):
   * cancelled when one of the keys designating the target is listed.
   */
  readonly cancelDefault?: readonly string[];
  /**
   * Values captured with the fact, per UI key (C.5): for each name, the
   * `data-*` attribute (`itemId` → `data-item-id`) of the closest ancestor of
   * the target inside the part that carries it, `null` without one. When
   * present, the payload carries `data` (empty for a key without names).
   */
  readonly data?: Readonly<Record<string, readonly string[]>>;
  /**
   * Values of a form control captured with the fact, per UI key (C.5, ADR-44):
   * read on the element of the key in the preamble, detached from the host —
   * `value` as a string (empty for an element without one), `checked` as a
   * boolean. The payload carries each name it lists, next to `ui`.
   */
  readonly values?: Readonly<Record<string, readonly TCapturedValue[]>>;
};

/** A value of a form control that a fact may carry (ADR-44). */
export type TCapturedValue = "value" | "checked";

/** Entry of a Manifest: a child of the root and its initial Query dependencies (C.1). */
export type TManifestEntry = TComponentDeclaration & {
  /** Namespaces this child queries during its initialisation. */
  readonly dependsOn?: readonly string[];
};

/** Handle on a distributable resource or on a part (6.3–6.5). */
export type TResourceHandle = {
  readonly id: string;
  readonly label: string;
};

/**
 * Designation of a part (8.5): information to resolve under ownership
 * control, valid only for one attribution; never an access by itself.
 */
export type TDesignation = {
  readonly resource: string;
  readonly portion: string;
  readonly attribution: string;
};

/** Options of a creation: creation parameters (6.2) and attributed part (6.5). */
export type TCreateOptions = {
  readonly params?: unknown;
  /** Portion of a distributable resource owned by the creator, attributed to the child. */
  readonly part?: {
    readonly resource: TResourceHandle;
    readonly portion: string;
    /** Position in the host: before the part occupying this portion; at the end otherwise. */
    readonly before?: string;
    /**
     * The part is an element of the container that already exists (a declared slot):
     * a selector that must match exactly one element inside the container's element.
     * Without it, the part is a new element created in the container.
     */
    readonly host?: string;
    /**
     * Narrows the element adopted for a component that declares `root` (ADR-46):
     * the element must match both selectors. Identifies one instance among several.
     */
    readonly root?: string;
  };
};

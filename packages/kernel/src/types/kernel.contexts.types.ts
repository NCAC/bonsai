import type { TCausalContext } from "@bonsai/types";
import type { Draft, Patch } from "immer";
import type {
  TComponentDeclaration,
  TComponentHandle,
  TCreateOptions,
  TDesignation,
  TResourceHandle
} from "./kernel.component.types";

/** Correlation of a provoked fact with the treatment that caused it (G8). */
export type TCorrelationToken = {
  readonly kind: "correlation";
  readonly occurrence: string;
  readonly context: TCausalContext;
};

/** Qualification of an admitted occurrence (C.4). */
export type TAdmission =
  | { readonly kind: "correlated"; readonly token: TCorrelationToken }
  | { readonly kind: "independent" }
  | { readonly kind: "unknown" };

/** Change made to an Entity state by one `mutate` call. */
export type TStateChange<TState = unknown> = {
  readonly previous: TState;
  readonly next: TState;
  readonly patches: readonly Patch[];
  readonly inversePatches: readonly Patch[];
};

/** Context offered to a Query handler: read-only, transitive (A3.g). */
export type TReadContext = {
  readonly self: TComponentHandle;
  readonly cause: TCausalContext;
  query<TResult = unknown>(
    namespace: string,
    name: string,
    params?: unknown
  ): TResult;
  /** Current state of the component's own Entity, frozen. */
  state<TState = unknown>(): TState;
};

/** Context offered during a validation unit (treatment or initialisation). */
export type TUnitContext = TReadContext & {
  trigger(
    namespace: string,
    command: string,
    payload?: unknown
  ): void;
  emit(event: string, payload?: unknown): void;
  local(name: string, payload?: unknown): void;
  create(declaration: TComponentDeclaration, options?: TCreateOptions): TComponentHandle;
  /** Creation parameters received from the parent, captured by copy (6.2, A3.d). */
  params<TParams = unknown>(): TParams;
  /** Designation of the part attributed at creation, if any (8.5). */
  designation(): TDesignation | null;
  /**
   * Admits a host element as a distributable resource owned by self (D3, A2.b).
   * With a host document, `label` is a selector resolved once, at admission.
   */
  admitDistributable(label: string): TResourceHandle;
  /**
   * Prepares a projection on the element of a resource owned by self (16.5).
   * The element is given to `write` only at engagement, after validation (C.3);
   * a part not yet materialized makes the effect fail.
   */
  project(
    resource: TResourceHandle,
    label: string,
    write: (element: Element) => void
  ): void;
  /**
   * Runs a check of the framework on the element of a resource owned by self,
   * synchronously, when it is already materialized (I32, ADR-41): an error it
   * throws fails the treatment, before anything is engaged (G7). Nothing is
   * run on a part not materialized yet: the engaged write checks again.
   */
  checkPart(resource: TResourceHandle, check: (element: Element) => void): void;
  /**
   * Instrumented simulation of a host event on a resource owned by self (C.4):
   * engaged after validation; the occurrence it produces is correlated with
   * the current treatment, never qualified as independent.
   */
  simulate(resource: TResourceHandle, type: string): void;
  /** Controlled resolution: valid only for a living attribution owned by self (9.10). */
  resolve(designation: TDesignation): TResourceHandle;
  /** Portions currently attributed within a resource owned by self (T7). */
  attributed(resource: TResourceHandle): readonly string[];
  destroy(child: TComponentHandle): void;
  /**
   * Mutates the component's own Entity; journaled for G7 (16.2).
   * Returns the description of the change, or `null` when the recipe changed nothing.
   */
  mutate<TState = unknown>(recipe: (draft: Draft<TState>) => void): TStateChange<TState> | null;
  /** Registers how to undo an internal mutation if the unit fails (G7). */
  journal(undo: () => void): void;
  /**
   * Whether the trigger of this unit grants the right to command (D18). Lets a
   * built-in relay what it is entitled to relay, without attempting a Command
   * that would fail the unit.
   */
  mayCommand(): boolean;
  /**
   * Prepares an effect, engaged only after the unit validates (C.3).
   *
   * `target` names the resource of the host the effect modifies, or the
   * request it sends to an external system: a synchronous failure closes that
   * target only, later effects aiming at it are not attempted, the others are
   * engaged. Each request to an external system takes its own target. Without
   * `target`, every effect of the component aims at one and the same resource.
   */
  prepareEffect(
    label: string,
    run: () => void,
    options?: { readonly target?: string }
  ): void;
  /** Captures the current causal context for a later provoked fact (G8). */
  correlate(): TCorrelationToken;
};

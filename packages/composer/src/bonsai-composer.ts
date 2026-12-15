/**
 * @bonsai/composer — Composer abstract base class (migration lot M6.2)
 *
 * A Composer decides which Views exist in one slot, and in which order. It is
 * a child of a Foundation or of a View; it is the only creator of Views (D11).
 *
 *   - `get features()` — the Channels it listens to and queries (no `triggers`: D12)
 *   - `get views()`    — the finite catalogue of Views it can create
 *   - `resolve(context)`   — one pure decision: the ordered composition, from Queries only
 *
 * `resolve` runs twice at most per cause, only by the framework: during the
 * Composer's initialisation (in its creator's validation unit), then in the
 * unit of each Event declared in `features[NS].listens`. It never receives the
 * triggering Event: the composition is recomputed from the domain's state.
 *
 * Reconciliation (T3): same `key` and same View with equal `params` → the
 * instance is kept; otherwise it is destroyed, then created again; a `key`
 * that disappeared is destroyed with its descendants. The array order is the
 * order in the slot, placed explicitly (no dependence on history).
 *
 * Invariants:
 *   D11  — Views are created and destroyed only by Composers
 *   D12  — no Command, no Channel of its own, no state independent of its Views
 *   I35  — the Composer's structural writes are the attribution of parts
 *   T7   — parts are disjoint
 *
 * The materialization of a View's part is an effect of its Composer (D12):
 * the Composer receives its engagement report (`$effects`, C.3) and destroys
 * logically every View whose element was not created, its materialization
 * failed or not attempted. No retry: the next declared Event runs `resolve`
 * again from the domain's state.
 *
 * @packageDocumentation
 */

export { Composer } from "./composer.class";
export type {
  TComposerFeatures,
  TViewCatalog,
  TComposerContract,
  TComposeContext,
  TComposed,
  TComposition,
  TComposerClass
} from "./composer.contract.types";

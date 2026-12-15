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

import {
  DESCRIBE,
  describeComponent,
  type TCausalContext,
  type TComponentSpec,
  type TUnitContext
} from "@bonsai/kernel";
import type {
  TFeatureRefForNS,
  TFlatQueries,
  TQueryParamsFor,
  TQueryResultFor
} from "@bonsai/feature";
import type { TViewClass, TViewParamsOf } from "@bonsai/view";
import { BonsaiError } from "@bonsai/error";

// ─── Contract types ──────────────────────────────────────────────────────────

/**
 * Features a Composer depends on: Events that make it decide again, Queries it
 * reads. No `triggers` lane: a Composer addresses no Command (D12).
 */
export type TComposerFeatures = {
  readonly [Namespace in string]: {
    readonly feature: TFeatureRefForNS<Namespace>;
    readonly listens: readonly string[];
    readonly queries: readonly string[];
  };
};

/** Finite catalogue of the Views a Composer can create. */
export type TViewCatalog = Readonly<Record<string, TViewClass>>;

/** The whole contract of a Composer: its Features and its Views. */
export type TComposerContract<
  TFeatures extends TComposerFeatures = TComposerFeatures,
  TViews extends TViewCatalog = TViewCatalog
> = {
  readonly features: TFeatures;
  readonly views: TViews;
};

/**
 * What `resolve` can do: read its causal context, ask Queries. Nothing else —
 * no Command, no Event, no state (D12).
 */
export type TComposeContext<TContract extends TComposerContract> = {
  /** Causal context of the treatment that recomposes, established by the kernel (G8, ADR-04). Read-only. */
  readonly cause: TCausalContext;
  query<TKey extends TFlatQueries<TContract["features"]> & string>(
    key: TKey,
    params: TQueryParamsFor<TContract["features"], TKey>
  ): TQueryResultFor<TContract["features"], TKey>;
};

/**
 * `params` of a composition entry, as the contract of the View declares them
 * (ADR-18, A3.d): absent when it declares none, optional when none is required.
 */
type TComposedParams<TParams> = [keyof TParams] extends [never]
  ? { readonly params?: undefined }
  : // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    {} extends TParams
    ? { readonly params?: Readonly<TParams> }
    : { readonly params: Readonly<TParams> };

/**
 * One View of the composition: which View of the catalogue, under which
 * `key` (unique in the composition), with the creation `params` its contract
 * declares (values only, A3.d).
 */
export type TComposed<TContract extends TComposerContract> = {
  [ViewName in keyof TContract["views"] & string]: {
    readonly view: ViewName;
    readonly key: string;
  } & TComposedParams<TViewParamsOf<TContract["views"][ViewName]>>;
}[keyof TContract["views"] & string];

/** Ordered composition: the Views of the slot, in display order. */
export type TComposition<TContract extends TComposerContract> = ReadonlyArray<TComposed<TContract>>;

/** Structural type of a concrete Composer class, independent of its contract. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type TComposerClass = abstract new (...args: any[]) => Composer<any>;

// ─── Composer abstract class ─────────────────────────────────────────────────

type TPresent = {
  readonly handle: ReturnType<TUnitContext["create"]>;
  readonly view: string;
  readonly params: string;
  /** Label of the effect materializing its part, as the kernel reports it. */
  readonly materialize: string;
  /** Message of the unit that created it: its engagement report is a continuation of it. */
  readonly createdBy: string;
};

/** One line of an engagement report admitted to its owner (C.3). */
type TEffectLine = { readonly label: string; readonly outcome: "engaged" | "failed" | "not-attempted" };

const stable = (value: unknown): string => JSON.stringify(value ?? null, (_key, nested: unknown) =>
  nested !== null && typeof nested === "object" && !Array.isArray(nested)
    ? Object.fromEntries(Object.entries(nested as Record<string, unknown>).sort(([left], [right]) => (left < right ? -1 : 1)))
    : nested
);

export abstract class Composer<TContract extends TComposerContract = TComposerContract> {
  /** Features it listens to and queries (no `triggers`, D12). */
  abstract get features(): TContract["features"];

  /** Finite catalogue of the Views it can create. */
  abstract get views(): TContract["views"];

  /**
   * The single decision: the ordered composition, computed from Queries only.
   * Called by the framework, never by application code.
   */
  abstract resolve(context: TComposeContext<TContract>): TComposition<TContract>;

  /** @internal Description given to the kernel by the creator (Foundation or View). */
  [DESCRIBE](): TComponentSpec {
    const features = this.features as TComposerFeatures;
    const views = this.views as TViewCatalog;
    // Views present in the slot, by key — structural bookkeeping, rolled back with the unit (G7).
    const present = new Map<string, TPresent>();

    const reconcile = (context: TUnitContext): void => {
      const slot = context.resolve(context.designation()!);
      const composition = this.resolve({
        cause: context.cause,
        query: ((key: string, params: unknown) => {
          const separatorIndex = key.indexOf(":");
          return context.query(key.slice(0, separatorIndex), key.slice(separatorIndex + 1), params);
        }) as TComposeContext<TContract>["query"]
      });

      const keys = new Set<string>();
      for (const entry of composition) {
        if (keys.has(entry.key)) throw new BonsaiError("DUPLICATE_KEY", `duplicate key "${entry.key}" in a composition (T3)`);
        keys.add(entry.key);
        if (views[entry.view] === undefined) throw new BonsaiError("UNKNOWN_VIEW", `View "${entry.view}" is not in the catalogue of ${this.constructor.name}`);
      }

      // Destroy what disappeared or changed (T3); the previous Views stay until the unit validates.
      const kept = new Set<string>();
      for (const [key, current] of [...present]) {
        const wanted = composition.find((composed) => composed.key === key);
        if (wanted !== undefined && wanted.view === current.view && stable(wanted.params) === current.params) {
          kept.add(key);
          continue;
        }
        context.destroy(current.handle);
        present.delete(key);
        context.journal(() => { present.set(key, current); });
      }

      // Create what is new, placing each View before the next one that already stays (explicit order).
      composition.forEach((entry, index) => {
        if (kept.has(entry.key)) return;
        const next = composition.slice(index + 1).find((composed) => kept.has(composed.key));
        const ViewClass = views[entry.view] as unknown as new () => object;
        const handle = context.create(describeComponent(new ViewClass()), {
          params: entry.params,
          part: { resource: slot, portion: entry.key, ...(next === undefined ? {} : { before: next.key }) }
        });
        const created: TPresent = {
          handle,
          view: entry.view,
          params: stable(entry.params),
          materialize: `materialize ${slot.label}/${entry.key}`,
          createdBy: context.cause.id
        };
        present.set(entry.key, created);
        context.journal(() => { present.delete(entry.key); });
      });
    };

    const listens: NonNullable<TComponentSpec["listens"]>[number][] = [];
    for (const [namespace, entry] of Object.entries(features)) {
      for (const event of entry.listens) {
        listens.push({ namespace, event, handler: (_payload, context) => reconcile(context) });
      }
    }

    // C.3, D12: a View whose element was not created is destroyed logically, with its
    // descendants. Only the instance this report is about: a View recreated since
    // under the same key belongs to a later unit, hence to a later report.
    const engaged = (lines: unknown, context: TUnitContext): void => {
      for (const line of lines as readonly TEffectLine[]) {
        if (line.outcome === "engaged") continue;
        for (const [key, current] of [...present]) {
          if (current.materialize !== line.label || current.createdBy !== context.cause.parentId) continue;
          context.destroy(current.handle);
          present.delete(key);
          context.journal(() => { present.set(key, current); });
        }
      }
    };

    return {
      name: this.constructor.name,
      listens,
      locals: { $effects: engaged },
      init: (context) => reconcile(context)
    };
  }
}

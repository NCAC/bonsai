import type {
  TContractChannels,
  TFeatureReferenceForNamespace,
  TFlatQueries,
  TQueryableAdapterContract,
  TQueryParamsFor,
  TQueryResultFor
} from "@bonsai/feature";
import type { TCausalContext } from "@bonsai/kernel";
import type { TViewClass, TViewParamsOf } from "@bonsai/view";
import type { Composer } from "./composer.class";

/**
 * Features a Composer depends on: Events that make it decide again, Queries it
 * reads. No `triggers` lane: a Composer addresses no Command (D12).
 */
export type TComposerFeatures = {
  readonly [Namespace in string]: {
    readonly feature: TFeatureReferenceForNamespace<Namespace>;
    readonly listens: readonly string[];
    readonly queries: readonly string[];
  };
};

/** Finite catalogue of the Views a Composer can create. */
export type TViewCatalog = Readonly<Record<string, TViewClass>>;

/** The whole contract of a Composer: its Features and its Views. */
export type TComposerContract<
  TFeatures extends TComposerFeatures = TComposerFeatures,
  TViews extends TViewCatalog = TViewCatalog,
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  TAdapters extends TQueryableAdapterContract = {}
> = {
  readonly features: TFeatures;
  readonly views: TViews;
  readonly adapters: TAdapters;
};

/**
 * What `resolve` can do: read its causal context, ask Queries. Nothing else —
 * no Command, no Event, no state (D12).
 */
export type TComposeContext<TContract extends TComposerContract> = {
  /** Causal context of the treatment that recomposes, established by the kernel (G8, ADR-04). Read-only. */
  readonly cause: TCausalContext;
  query<TKey extends TFlatQueries<TContractChannels<TContract>> & string>(
    key: TKey,
    params: TQueryParamsFor<TContractChannels<TContract>, TKey>
  ): TQueryResultFor<TContractChannels<TContract>, TKey>;
};

/**
 * `params` of a composition entry, as the contract of the View declares them
 * (ADR-18, A3.d): absent when it declares none, optional when none is required.
 */
type TComposedParams<TParams> = [keyof TParams] extends [never] ? { readonly params?: undefined }
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  : {} extends TParams ? { readonly params?: Readonly<TParams> }
  : { readonly params: Readonly<TParams> };

/**
 * `root` of a composition entry (ADR-46): the element of this instance among
 * those the server rendered in the slot. Only for a View whose `uiElements`
 * declare `root`.
 */
type TComposedRoot<TView extends TViewClass> = "root" extends
  keyof InstanceType<TView>["uiElements"] ? { readonly root?: string }
  : { readonly root?: undefined };

/**
 * One View of the composition: which View of the catalogue, under which
 * `key` (unique in the composition), with the creation `params` its contract
 * declares (values only, A3.d), and the `root` of its element (ADR-46).
 */
export type TComposed<TContract extends TComposerContract> = {
  [ViewName in keyof TContract["views"] & string]:
    & {
      readonly view: ViewName;
      readonly key: string;
    }
    & TComposedParams<TViewParamsOf<TContract["views"][ViewName]>>
    & TComposedRoot<TContract["views"][ViewName]>;
}[keyof TContract["views"] & string];

/** Ordered composition: the Views of the slot, in display order. */
export type TComposition<TContract extends TComposerContract> = ReadonlyArray<TComposed<TContract>>;

/** Structural type of a concrete Composer class, independent of its contract. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type TComposerClass = abstract new (...args: any[]) => Composer<any>;

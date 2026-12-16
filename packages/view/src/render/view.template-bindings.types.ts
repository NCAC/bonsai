import type { TFlatListens, TFlatQueries, TQueryParamsFor, TQueryResultFor } from "@bonsai/feature";
import type { TEventCallbacks, TUICallbacks } from "../handlers/view.handlers.types";
import type { TViewContract } from "../view.contract.types";

/**
 * Compiled template of a projection zone (ADR-22, 5-rendu §4.6). The compiler
 * generates it from Pug (strate 1c, lot 4); it can be written by hand.
 *
 * Its functions run only when the projection is engaged, after the unit
 * validates (C.3): they receive host nodes and nothing else.
 */
export type TProjectionTemplate<TData = unknown, TNodes = unknown> = {
  /** Builds the content of the zone from data (SPA mode); inserted in the container. */
  create(data: TData): Node;
  /** Locates the dynamic nodes inside the container (hydration, ADR-24 H2). */
  setup(container: HTMLElement): TNodes;
  /** Surgical mutations from data, guarded per node (5-rendu §7bis R5). */
  project(nodes: TNodes, data: TData): void;
};

/**
 * Binding fed by a declared Query and re-run by the Events of `on` (ADR-26).
 * Built with `bind<TContract>()(...)` for `select` and the template to be typed by
 * the result of the Query.
 */
export type TQueryBinding<
  TContract extends TViewContract,
  TKey extends TFlatQueries<TContract["features"]> & string,
  TData = TQueryResultFor<TContract["features"], TKey>,
  TOn extends TBindingEvents<TContract> = TBindingEvents<TContract>
> = {
  readonly template: TProjectionTemplate<TData>;
  /** `"ns:query"` key of a Query declared in `features[ns].queries`. */
  readonly query: TKey;
  /** Parameters of the Query: a value, or a function of the View's creation parameters (A3.d). */
  readonly params?:
    | TQueryParamsFor<TContract["features"], TKey>
    | ((viewParams: Readonly<TContract["params"]>) => TQueryParamsFor<TContract["features"], TKey>);
  /** Events that re-run the Query: declared in `features[ns].listens`, never empty. */
  readonly on: TOn;
  /** Pure presentation derivation of the result, without business authority (A4.d). */
  readonly select?: (result: TQueryResultFor<TContract["features"], TKey>) => TData;
};

/** Non-empty list of `"ns:event"` keys a binding is re-run by. */
export type TBindingEvents<TContract extends TViewContract> = readonly [
  TFlatListens<TContract["features"]>,
  ...TFlatListens<TContract["features"]>[]
];

/** Static binding: no data, projected once when the View is created. */
export type TStaticBinding = {
  readonly template: TProjectionTemplate<undefined>;
  readonly query?: never;
  readonly on?: never;
};

/** Any binding of a View: static, or fed by one of its declared Queries. */
export type TTemplateBinding<TContract extends TViewContract> =
  | TStaticBinding
  | {
    [Key in TFlatQueries<TContract["features"]> & string]: TQueryBinding<TContract, Key, unknown>;
  }[TFlatQueries<TContract["features"]> & string];

/**
 * Template bindings of a View (ADR-22 modes):
 *   - `null` — mode A, no template (N1 projections through `getUI()` only);
 *   - `{ root }` — mode B, one template covers the whole part;
 *   - `{ [uiKey]: binding }` — mode C, one template per UI key, as islands.
 */
export type TViewTemplates<TContract extends TViewContract> =
  | null
  | { readonly root: TTemplateBinding<TContract> }
  | { readonly [Key in keyof TContract["ui"] & string]?: TTemplateBinding<TContract> };

/** Union of the `"ns:event"` keys cited in the `on` of some bindings. */
export type TTemplateEvents<TTemplates> = TTemplates extends null ? never
  : {
    [Key in keyof TTemplates]: TTemplates[Key] extends { readonly on: readonly (infer EventName)[] }
      ? EventName & string
      : never;
  }[keyof TTemplates];

/**
 * Signatures of the helper returned by `bind<TContract>()`: with `select`, the
 * template receives its output; without, it receives the result of the Query
 * as is, which must therefore be the data of the template.
 */
export type TBind<TContract extends TViewContract> = {
  <
    TKey extends TFlatQueries<TContract["features"]> & string,
    const TOn extends TBindingEvents<TContract>,
    TData
  >(
    binding: TQueryBinding<TContract, TKey, TData, TOn> & {
      readonly select: (result: TQueryResultFor<TContract["features"], TKey>) => TData;
    }
  ): TQueryBinding<TContract, TKey, TData, TOn>;
  <
    TKey extends TFlatQueries<TContract["features"]> & string,
    const TOn extends TBindingEvents<TContract>
  >(
    binding: TQueryBinding<TContract, TKey, TQueryResultFor<TContract["features"], TKey>, TOn> & {
      readonly select?: undefined;
    }
  ): TQueryBinding<TContract, TKey, TQueryResultFor<TContract["features"], TKey>, TOn>;
};

/**
 * Single `implements` clause of a View (ADR-14, I88): the handlers of the
 * Events it listens to and of the host events it declares. With the type of
 * its `templates`, the handler of an Event cited in an `on` becomes optional
 * (I82 amended, ADR-26).
 */
export type TViewCallbacks<TContract extends TViewContract, TTemplates = null> =
  & TEventCallbacks<
    TContract,
    TTemplateEvents<TTemplates>
  >
  & TUICallbacks<TContract["ui"], TContract>;

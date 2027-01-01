import type {
  TContractChannels,
  TFlatListens,
  TFlatQueries,
  TQueryParamsFor,
  TQueryResultFor
} from "@bonsai/feature";
import type {
  TCreatedCallbacks,
  TEventCallbacks,
  TLocalCallbacks,
  TUICallbacks
} from "../handlers/view.handlers.types";
import type { TLocalKey, TLocalValue } from "../local/view.local.types";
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

/** Non-empty list of the local state keys a binding is re-run by (ADR-17). */
export type TBindingLocalKeys<TContract extends TViewContract> = readonly [
  TLocalKey<TContract>,
  ...TLocalKey<TContract>[]
];

/** Parameters of a Query binding: a value, or a function of the creation parameters (A3.d). */
type TQueryParams<TContract extends TViewContract, TKey extends string, TLocalArgument> =
  | TQueryParamsFor<TContractChannels<TContract>, TKey>
  | ((
    viewParams: Readonly<TContract["params"]>,
    ...local: [TLocalArgument] extends [never] ? [] : [local: TLocalArgument]
  ) => TQueryParamsFor<TContractChannels<TContract>, TKey>);

/**
 * Binding fed by a declared Query and re-run by the Events of `on` (ADR-26).
 * Built with `bind<TContract>()(...)` for `select` and the template to be typed by
 * the result of the Query.
 */
export type TQueryBinding<
  TContract extends TViewContract,
  TKey extends TFlatQueries<TContractChannels<TContract>> & string,
  TData = TQueryResultFor<TContractChannels<TContract>, TKey>,
  TOn extends TBindingEvents<TContract> = TBindingEvents<TContract>
> = {
  readonly template: TProjectionTemplate<TData>;
  /** `"ns:query"` key of a Query declared in `features[ns].queries`. */
  readonly query: TKey;
  /** Parameters of the Query: a value, or a function of the View's creation parameters (A3.d). */
  readonly params?: TQueryParams<TContract, TKey, never>;
  /** Events that re-run the Query: declared in `features[ns].listens`, never empty. */
  readonly on: TOn;
  readonly local?: undefined;
  /** Pure presentation derivation of the result, without business authority (A4.d). */
  readonly select?: (result: TQueryResultFor<TContractChannels<TContract>, TKey>) => TData;
};

/**
 * Binding fed by a declared Query and re-run by keys of the local state (ADR-17),
 * and by the Events of `on` if any. `params` and `select` receive the local state.
 */
export type TQueryLocalBinding<
  TContract extends TViewContract,
  TKey extends TFlatQueries<TContractChannels<TContract>> & string,
  TData = TQueryResultFor<TContractChannels<TContract>, TKey>,
  TOn extends TBindingEvents<TContract> | undefined = TBindingEvents<TContract> | undefined
> = {
  readonly template: TProjectionTemplate<TData>;
  readonly query: TKey;
  readonly params?: TQueryParams<TContract, TKey, TLocalValue<TContract>>;
  readonly on?: TOn;
  /** Keys of the local state that re-run the binding at the end of a handler, never empty. */
  readonly local: TBindingLocalKeys<TContract>;
  readonly select?: (
    result: TQueryResultFor<TContractChannels<TContract>, TKey>,
    local: TLocalValue<TContract>
  ) => TData;
};

/**
 * Binding fed by the local state alone (ADR-17): no Query; its data is the
 * local state, or what `select` derives from it.
 */
export type TLocalBinding<TContract extends TViewContract, TData = TLocalValue<TContract>> = {
  readonly template: TProjectionTemplate<TData>;
  readonly query?: never;
  readonly on?: never;
  readonly params?: never;
  readonly local: TBindingLocalKeys<TContract>;
  readonly select?: (local: TLocalValue<TContract>) => TData;
};

/** Non-empty list of `"ns:event"` keys a binding is re-run by. */
export type TBindingEvents<TContract extends TViewContract> = readonly [
  TFlatListens<TContractChannels<TContract>>,
  ...TFlatListens<TContractChannels<TContract>>[]
];

/** Static binding: no data, projected once when the View is created. */
export type TStaticBinding = {
  readonly template: TProjectionTemplate<undefined>;
  readonly query?: never;
  readonly on?: never;
  readonly local?: never;
};

/** Any binding of a View: static, fed by one of its declared Queries, or by its local state. */
export type TTemplateBinding<TContract extends TViewContract> =
  | TStaticBinding
  | TLocalBinding<TContract, unknown>
  | {
    [Key in TFlatQueries<TContractChannels<TContract>> & string]:
      | TQueryBinding<TContract, Key, unknown>
      | TQueryLocalBinding<TContract, Key, unknown>;
  }[TFlatQueries<TContractChannels<TContract>> & string];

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
    [Key in keyof TTemplates]: TTemplates[Key] extends { readonly on?: infer On }
      ? On extends readonly (infer EventName)[] ? EventName & string : never
      : never;
  }[keyof TTemplates];

/**
 * Signatures of the helper returned by `bind<TContract>()`: with `select`, the
 * template receives its output; without, it receives the result of the Query
 * as is, which must therefore be the data of the template.
 */
export type TBind<TContract extends TViewContract> = {
  <
    TKey extends TFlatQueries<TContractChannels<TContract>> & string,
    const TOn extends TBindingEvents<TContract>,
    TData
  >(
    binding: TQueryBinding<TContract, TKey, TData, TOn> & {
      readonly select: (result: TQueryResultFor<TContractChannels<TContract>, TKey>) => TData;
    }
  ): TQueryBinding<TContract, TKey, TData, TOn>;
  <
    TKey extends TFlatQueries<TContractChannels<TContract>> & string,
    const TOn extends TBindingEvents<TContract>
  >(
    binding:
      & TQueryBinding<TContract, TKey, TQueryResultFor<TContractChannels<TContract>, TKey>, TOn>
      & {
        readonly select?: undefined;
      }
  ): TQueryBinding<TContract, TKey, TQueryResultFor<TContractChannels<TContract>, TKey>, TOn>;
};

/**
 * Signatures of the helper returned by `bindLocal<TContract>()` (ADR-17): a
 * binding re-run by keys of the local state. With a Query, `params` and
 * `select` receive the local state and `on` may be left out; without, its
 * data is the local state, or what `select` derives from it.
 */
export type TBindLocal<TContract extends TViewContract> = {
  <
    TKey extends TFlatQueries<TContractChannels<TContract>> & string,
    TData,
    const TOn extends TBindingEvents<TContract> | undefined = undefined
  >(
    binding: TQueryLocalBinding<TContract, TKey, TData, TOn> & {
      readonly select: (
        result: TQueryResultFor<TContractChannels<TContract>, TKey>,
        local: TLocalValue<TContract>
      ) => TData;
    }
  ): TQueryLocalBinding<TContract, TKey, TData, TOn>;
  <
    TKey extends TFlatQueries<TContractChannels<TContract>> & string,
    const TOn extends TBindingEvents<TContract> | undefined = undefined
  >(
    binding:
      & TQueryLocalBinding<
        TContract,
        TKey,
        TQueryResultFor<TContractChannels<TContract>, TKey>,
        TOn
      >
      & { readonly select?: undefined }
  ): TQueryLocalBinding<TContract, TKey, TQueryResultFor<TContractChannels<TContract>, TKey>, TOn>;
  <TData>(
    binding: TLocalBinding<TContract, TData> & {
      readonly select: (local: TLocalValue<TContract>) => TData;
    }
  ): TLocalBinding<TContract, TData>;
  (
    binding: TLocalBinding<TContract> & { readonly select?: undefined }
  ): TLocalBinding<TContract>;
};

/**
 * Single `implements` clause of a View (ADR-14, I88): the handlers of the
 * Events it listens to and of the host events it declares, and the optional
 * N1 callbacks of its local state (ADR-17), and `onCreated` (ADR-47). With the type of its `templates`,
 * the handler of an Event cited in an `on` becomes optional (I82 amended, ADR-26).
 */
export type TViewCallbacks<TContract extends TViewContract, TTemplates = null> =
  & TEventCallbacks<
    TContract,
    TTemplateEvents<TTemplates>
  >
  & TUICallbacks<TContract["ui"], TContract>
  & TLocalCallbacks<TContract>
  & TCreatedCallbacks<TContract>;

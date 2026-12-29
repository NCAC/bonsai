import { BonsaiError } from "@bonsai/error";
import {
  DESCRIBE,
  type Root,
  type TAdapterPart,
  type TAdapterToken,
  type TComponentDeclaration
} from "@bonsai/kernel";
import { assertReservedMembers } from "./adapter.builtin";
import type { TAdapterChannelDefinition } from "./adapter.channel.types";
import type { TValidAdapterDependencies } from "./adapter.dependencies.types";
import type { TAdapterDescription } from "./adapter.description.types";
import { declareAdapter } from "./engine/adapter.declaration";

/** Creation parameters of an adapter: serializable values, never a reference (A3.d). */
export type TAdapterParams = Readonly<Record<string, unknown>>;

/** What a description may read: the host, and the creation parameters of the instance. */
export type TAdapterHost<TParams extends TAdapterParams> = {
  readonly window: Window;
  readonly document: Document;
  readonly params: TParams;
};

/** @internal What the Application gives to an adapter instance to describe it to the kernel. */
export type TAdapterDescribeOptions = {
  readonly namespace: string;
  readonly params: TAdapterParams;
  readonly root: Root;
  readonly document: Document;
  /** Aborted when the Application stops (B.2). */
  readonly signal: AbortSignal;
};

/**
 * AdapterBase — what every adapter of the host shares (ADR-36, annex B).
 *
 * An adapter describes; the base executes. The subclass written by Bonsai
 * gives `describe` (what it reads, observes, does on the host and answers) and
 * `dependencies`; the engine (`declareAdapter`) realises everything that B.4
 * reserves. A specialization written by an application only overrides the
 * extension points its class exposes (pure functions on detached values,
 * declared projections): redefining a reserved member is refused at startup.
 *
 * Type parameters:
 *   - `TPart`         : `"interface"` or `"domain"` (11.1, B.3);
 *   - `TChannel`      : the Channel, with the common trunk (`TAdapterChannel`);
 *   - `TObservation`  : what the adapter has integrated about its source (C.5);
 *   - `TReading`      : what one reading of the host captures;
 *   - `TDependencies` : the Channels it listens to, queries or commands (P2);
 *   - `TParams`       : its creation parameters.
 */
export abstract class AdapterBase<
  TPart extends TAdapterPart,
  TChannel extends TAdapterChannelDefinition,
  TObservation,
  TReading,
  TDependencies extends TValidAdapterDependencies<TPart>,
  TParams extends TAdapterParams
> {
  /** Category of the catalogue (B.3). */
  static readonly category: string;
  /** Part of the model (11.1). */
  static readonly part: TAdapterPart;
  /** One instance per host, whatever the number of roots (B.2): the document, the history. */
  static readonly perHost: boolean = false;

  /** The Channels this adapter interacts with besides its own (P2). Reserved (B.4). */
  abstract get dependencies(): TDependencies;

  /** The description the base executes. Reserved (B.4). */
  protected abstract describe(
    host: TAdapterHost<TParams>
  ): TAdapterDescription<TPart, TChannel, TObservation, TDependencies, TReading>;

  /** @internal Description given to the kernel by the Application. */
  [DESCRIBE](options: TAdapterDescribeOptions): TComponentDeclaration {
    assertReservedMembers(this, AdapterBase.prototype);
    const constructor = this.constructor as typeof AdapterBase;
    const window = options.document.defaultView;
    if (window === null) {
      throw new BonsaiError(
        "HOST_UNAVAILABLE",
        `the document has no window: the adapter "${constructor.category}" cannot reach its source`
      );
    }
    const description = this.describe({
      window,
      document: options.document,
      params: options.params as TParams
    });
    return declareAdapter({
      name: constructor.name,
      part: constructor.part,
      namespace: options.namespace,
      description,
      dependencies: this.dependencies,
      root: options.root,
      window,
      document: options.document,
      signal: options.signal
    });
  }
}

// ── Classes and instances ───────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type TAnyAdapterBase = AdapterBase<any, any, any, any, any, any>;

/** A class of the catalogue, as the Application and the consumers see it. */
export type TAdapterClass = (abstract new () => TAnyAdapterBase) & {
  readonly category: string;
  readonly part: TAdapterPart;
  readonly perHost: boolean;
};

/** The instance type of an adapter class. */
type TInstanceOf<TClass> = TClass extends abstract new () => infer Instance ? Instance : never;

/** The Channel of an adapter class. */
export type TAdapterChannelOf<TClass> = TInstanceOf<TClass> extends // eslint-disable-next-line @typescript-eslint/no-explicit-any
AdapterBase<any, infer Channel, any, any, any, any> ? Channel
  : never;

/** The part of an adapter class. */
export type TAdapterPartOf<TClass> = TInstanceOf<TClass> extends // eslint-disable-next-line @typescript-eslint/no-explicit-any
AdapterBase<infer Part, any, any, any, any, any> ? Part
  : never;

/** The creation parameters of an adapter class. */
export type TAdapterParamsOf<TClass> = TInstanceOf<TClass> extends // eslint-disable-next-line @typescript-eslint/no-explicit-any
AdapterBase<any, any, any, any, any, infer Params> ? Params
  : never;

/**
 * An instance of an adapter declared by an application: `Adapter.with(…)` or
 * `ScopedAdapter.scope(…)` (ADR-36). Its `channel` carries the literal
 * namespace, so that consumers stay typed instance by instance.
 */
export type TAdapterInstance<
  TChannel extends TAdapterChannelDefinition = TAdapterChannelDefinition,
  TNamespace extends string = string,
  TPart extends TAdapterPart = TAdapterPart
> = {
  readonly adapter: TAdapterClass;
  readonly namespace: TNamespace;
  readonly params: TAdapterParams;
  readonly channel: TAdapterToken<TChannel, TNamespace, TPart>;
};

/** What a consumer references: a class of single instance, or a declared instance. */
export type TAdapterReference = {
  readonly channel: TAdapterToken<TAdapterChannelDefinition, string>;
};

/**
 * Adapter — a category of single instance per root (the history, the
 * document, the viewport…). Its namespace is its category; its token is its
 * `static readonly channel`. `with(params)` gives it creation parameters.
 */
export abstract class Adapter<
  TPart extends TAdapterPart,
  TChannel extends TAdapterChannelDefinition,
  TObservation,
  TReading,
  TDependencies extends TValidAdapterDependencies<TPart>,
  TParams extends TAdapterParams
> extends AdapterBase<TPart, TChannel, TObservation, TReading, TDependencies, TParams> {
  /** The typed token of the Channel (ADR-14): its namespace is the category. */
  static readonly channel: TAdapterToken<TAdapterChannelDefinition, string>;

  /** The instance of this category, with creation parameters. */
  static with<
    TClass extends TAdapterClass & {
      readonly channel: TAdapterToken<TAdapterChannelDefinition, string>;
    }
  >(
    this: TClass,
    params: TAdapterParamsOf<TClass>
  ): TAdapterInstance<
    TAdapterChannelOf<TClass>,
    TClass["channel"]["namespace"],
    TAdapterPartOf<TClass>
  > {
    return Object.freeze({
      adapter: this,
      namespace: this.channel.namespace,
      params,
      channel: this.channel
      // The instance carries the Channel, namespace and part TypeScript reads from
      // the class: the record is built from the same values, the type restates them.
    }) as never;
  }
}

/**
 * ScopedAdapter — a category of several instances per root, with disjoint
 * perimeters (local and session storage…). Each instance is declared once by
 * the application with `scope(namespace, params)`; no prefix of one perimeter
 * may extend another (checked at startup).
 */
export abstract class ScopedAdapter<
  TPart extends TAdapterPart,
  TChannel extends TAdapterChannelDefinition,
  TObservation,
  TReading,
  TDependencies extends TValidAdapterDependencies<TPart>,
  TParams extends TAdapterParams
> extends AdapterBase<TPart, TChannel, TObservation, TReading, TDependencies, TParams> {
  /** The perimeter of an instance, from its parameters (a key prefix for a storage). */
  static perimeter(_params: TAdapterParams): string {
    throw new BonsaiError(
      "MISSING_PERIMETER",
      `${this.name} does not declare the perimeter of its instances`
    );
  }

  /** Declares one instance: its namespace, its parameters, hence its perimeter. */
  static scope<TClass extends TAdapterClass, TNamespace extends string>(
    this: TClass,
    namespace: TNamespace,
    params: TAdapterParamsOf<TClass>
  ): TAdapterInstance<TAdapterChannelOf<TClass>, TNamespace, TAdapterPartOf<TClass>> {
    return Object.freeze({
      adapter: this,
      namespace,
      params,
      channel: Object.freeze({ namespace, part: this.part })
      // The instance carries the Channel, namespace and part TypeScript reads from
      // the class: the record is built from the same values, the type restates them.
    }) as never;
  }
}

import type { TChannelDefinition, TChannelToken, TTokenChannel } from "@bonsai/kernel";
import type { TDependencyToken } from "../adapter/adapter.dependencies.types";
import type { TAdapterReaction } from "../adapter/adapter.description.types";
import type { TDocumentChannel, TDocumentObservation } from "./document.channel.types";

/**
 * Projections of the domain onto the document (A4.d, B.5, ADR-37): the only
 * extension point of `DocumentAdapter`. A subclass declares the Channels it
 * listens to and queries, and what each Event projects: the title
 * « (3) Mon panier » from `cart:itemAdded`. The dependencies of the document
 * are derived from it (B.4, ADR-36).
 */

/** What a projection may listen to and query: the Channels of the domain. */
export type TDocumentProjectionDependencies = {
  readonly listens?: readonly TChannelToken<TChannelDefinition, string>[];
  readonly queries?: readonly TChannelToken<TChannelDefinition, string>[];
};

/**
 * What a projection may do: write the document — after validation, as any
 * operation (C.3) — and ask the Queries it declares. It addresses no Command:
 * an Event grants no right to command (D18).
 */
export type TDocumentProjector<TDependencies> = {
  /** The observation of the document integrated so far (C.5). */
  readonly observation: TDocumentObservation;
  setTitle(title: string): void;
  setMeta(name: string, content: string | null): void;
  setRootAttribute(name: string, value: string | null): void;
  readonly query: TAdapterReaction<
    "interface",
    TDocumentChannel,
    TDocumentObservation,
    TDependencies
  >["query"];
};

/** The declared projections: dependencies, then one treatment per Event projected. */
export type TDocumentProjections<
  TDependencies extends TDocumentProjectionDependencies = TDocumentProjectionDependencies
> = {
  readonly dependencies: TDependencies;
  readonly on: {
    readonly [TNamespace in TDependencyToken<TDependencies, "listens">["namespace"]]?: {
      readonly [
        TEvent in keyof TTokenChannel<
          Extract<TDependencyToken<TDependencies, "listens">, { readonly namespace: TNamespace }>
        >["events"]
      ]?: (
        payload: TTokenChannel<
          Extract<TDependencyToken<TDependencies, "listens">, { readonly namespace: TNamespace }>
        >["events"][TEvent],
        document: TDocumentProjector<TDependencies>
      ) => void;
    };
  };
};

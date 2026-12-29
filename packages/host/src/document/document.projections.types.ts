import type { TAdapterReaction } from "../adapter/adapter.description.types";
import type { TProjectionDependencies, TProjections } from "../adapter/engine/adapter.projections";
import type { TDocumentChannel, TDocumentObservation } from "./document.channel.types";

/**
 * Projections of the domain onto the document (A4.d, B.5, ADR-37): the only
 * extension point of `DocumentAdapter`. A subclass declares the Channels it
 * listens to and queries, and what each Event projects: the title
 * « (3) Mon panier » from `cart:itemAdded`. The dependencies of the document
 * are derived from it (B.4, ADR-36).
 */

/** What the projections of a document may listen to, query and — for shortcuts — command. */
export type TDocumentProjectionDependencies = TProjectionDependencies;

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

/**
 * What a declared shortcut may do (D10, D18): the press is an independent fact
 * admitted by the document, so its treatment may address a Command to the
 * Channels declared in `triggers` — as the history relays `router:navigate`.
 */
export type TDocumentRelay<TDependencies> = TDocumentProjector<TDependencies> & {
  readonly trigger: TAdapterReaction<
    "interface",
    TDocumentChannel,
    TDocumentObservation,
    TDependencies
  >["trigger"];
};

/**
 * The declared projections of a document (ADR-37): the common projections
 * (`dependencies`, `on`, `started`), and what each declared shortcut relays.
 */
export type TDocumentProjections<
  TDependencies extends TDocumentProjectionDependencies = TDocumentProjectionDependencies
> = TProjections<TDependencies, TDocumentProjector<TDependencies>> & {
  /** By name of a shortcut declared in the parameters of the document. */
  readonly shortcuts?: {
    readonly [TName in string]?: (document: TDocumentRelay<TDependencies>) => void;
  };
};

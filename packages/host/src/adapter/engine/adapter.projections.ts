import { BonsaiError } from "@bonsai/error";
import type { TChannelDefinition, TChannelToken, TTokenChannel } from "@bonsai/kernel";
import type { TDependencyToken } from "../adapter.dependencies.types";
import type { TBivariantTreatment } from "../adapter.description.types";

/**
 * Projections of the domain onto an adapter of the user interface (A4.d, B.5,
 * ADR-37, ADR-38): the extension point of the document and of the scrolling.
 * A subclass declares the Channels it listens to, queries and — for the
 * relays of independent facts only — commands, then what each Event projects
 * and what is projected once the root has started. The dependencies of the
 * adapter are derived from it (B.4, ADR-36).
 */

/** What projections may listen to, query and command. */
export type TProjectionDependencies = {
  readonly listens?: readonly TChannelToken<TChannelDefinition, string>[];
  readonly queries?: readonly TChannelToken<TChannelDefinition, string>[];
  /** Commanded only by the relay of an independent fact (D18): never on an Event. */
  readonly triggers?: readonly TChannelToken<TChannelDefinition, string>[];
};

/** The Event projected by a treatment, typed by the token of its Channel. */
type TListened<TDependencies, TNamespace> = Extract<
  TDependencyToken<TDependencies, "listens">,
  { readonly namespace: TNamespace }
>;

/**
 * Declared projections, `TProjector` being what a treatment may do on the
 * adapter: its own operations, the Queries it declares.
 */
export type TProjections<TDependencies extends TProjectionDependencies, TProjector> = {
  readonly dependencies: TDependencies;
  /**
   * The initial projection, once the root has started (A5.c): the state of the
   * domain is read by its Queries — an Event emitted during startup reaches
   * only the subscribers present at its emission (D8), not the Composers and
   * Views created afterwards.
   */
  started?(projector: TProjector): void;
  readonly on: {
    readonly [TNamespace in TDependencyToken<TDependencies, "listens">["namespace"]]?: {
      readonly [TEvent in keyof TTokenChannel<TListened<TDependencies, TNamespace>>["events"]]?:
        TBivariantTreatment<
          [
            payload: TTokenChannel<TListened<TDependencies, TNamespace>>["events"][TEvent],
            projector: TProjector
          ],
          void
        >;
    };
  };
};

/** A treatment as the description runs it, on the reaction of the adapter. */
type TListen<TReaction> = Record<
  string,
  Record<string, (payload: unknown, reaction: TReaction) => void>
>;

/**
 * The `listen` and `started` of a description, from declared projections.
 *
 * @throws BonsaiError `UNDECLARED_DEPENDENCY` — an Event projected from a
 *   Channel not listened to (D16).
 * @internal
 */
export function projectionTreatments<TReaction, TProjector>(
  adapter: string,
  projections: TProjections<TProjectionDependencies, TProjector>,
  projectorOf: (reaction: TReaction) => TProjector
): { readonly listen: TListen<TReaction>; readonly started?: (reaction: TReaction) => void } {
  const { dependencies, on, started } = projections;
  const listened = new Set((dependencies.listens ?? []).map((token) => token.namespace));
  const listen: TListen<TReaction> = {};
  for (const [namespace, events] of Object.entries(on as Record<string, Record<string, unknown>>)) {
    if (!listened.has(namespace)) {
      throw new BonsaiError(
        "UNDECLARED_DEPENDENCY",
        `${adapter} projects Events of "${namespace}" without listening to it (D16)`,
        {
          component: adapter,
          suggestion: `Add the token of "${namespace}" to projections.dependencies.listens.`
        }
      );
    }
    const treatments: Record<string, (payload: unknown, reaction: TReaction) => void> = {};
    for (const [event, project] of Object.entries(events)) {
      const treatment = project as (payload: unknown, projector: TProjector) => void;
      treatments[event] = (payload, reaction) => treatment(payload, projectorOf(reaction));
    }
    listen[namespace] = treatments;
  }
  return {
    listen,
    ...(started === undefined
      ? {}
      : { started: (reaction: TReaction) => started(projectorOf(reaction)) })
  };
}

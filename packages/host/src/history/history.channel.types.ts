import type { TNavigationMode } from "@bonsai/router";
import type { TAdapterChannel } from "../adapter/adapter.channel.types";
import type { TNotificationClassification } from "../adapter/adapter.description.types";

/** What the adapter has integrated about the address (C.5). */
export type THistoryObservation = {
  readonly location: string;
  /** How the current entry was reached; `"initial"` before any navigation. */
  readonly mode: "initial" | TNavigationMode;
  /** Counts the integrated observations, so that an unchanged address stays distinguishable. */
  readonly sequence: number;
};

/** Operations of the history on the host, besides the common `refresh`. */
export type THistoryOperation = "push" | "replace" | "back" | "forward";

/** Creation parameters of the history adapter (`HistoryAdapter.with(…)`). */
export type THistoryParams = {
  /** Time after which an engaged traversal that the host did not notify is given up. Default 2000 ms. */
  readonly traversalTimeoutMs?: number;
};

/**
 * Channel `history` (sheet `docs/adaptateurs/historique.md`, rubrics 16 to 18).
 * Commands and Queries are addressed by components of the user interface only (A4.b).
 */
export type THistoryChannel = TAdapterChannel<{
  readonly commands: {
    readonly push: { readonly location: string };
    readonly replace: { readonly location: string };
    readonly back: null;
    readonly forward: null;
  };
  readonly events: {
    readonly navigated: {
      readonly location: string;
      readonly mode: THistoryObservation["mode"];
      readonly classification: TNotificationClassification;
    };
    readonly requestResult: {
      readonly operation: THistoryOperation | "refresh";
      readonly location: string;
    };
  };
  readonly queries: {
    readonly location: { readonly params: null; readonly result: THistoryObservation };
  };
}, { readonly location: string }>;

import type { Root } from "@bonsai/kernel";
import type { TNavigationMode } from "../router.location.types";

/** What the adapter has integrated about the address (C.5). */
export type THistoryObservation = {
  readonly location: string;
  /** How the current entry was reached; `"initial"` before any navigation. */
  readonly mode: "initial" | TNavigationMode;
  /** Counts the integrated observations, so that an unchanged address stays distinguishable. */
  readonly sequence: number;
};

/** Creation parameters given by the Application (never a reference of the model: they are the framework's). */
export type THistoryAdapterOptions = {
  readonly root: Root;
  readonly document: Document;
  /** Removes the host observers when aborted (B.2). */
  readonly signal?: AbortSignal;
  /** Time after which an engaged traversal that the host did not notify is given up. Default 2000 ms. */
  readonly traversalTimeoutMs?: number;
};

import type { TAdapterChannel } from "../adapter/adapter.channel.types";
import type { TNotificationClassification } from "../adapter/adapter.description.types";
import type { TAdapterReaction } from "../adapter/adapter.description.types";
import type { TProjectionDependencies, TProjections } from "../adapter/engine/adapter.projections";

/** A position of the window, in CSS pixels. */
export type TScrollPosition = { readonly x: number; readonly y: number };

/** The restoration of the scrolling by the browser on a traversal of the history. */
export type TScrollRestoration = "auto" | "manual";

/** What the scroll adapter reads of the host: at creation and for `refresh`. */
export type TScrollReading = TScrollPosition & {
  /** `null` when the host has no history to restore from. */
  readonly restoration: TScrollRestoration | null;
};

/**
 * The result of a request: what was asked, and the position observed right
 * after — a request carried out is not a scrolling achieved (sheet, rubric 18):
 * a smooth scrolling goes on after it.
 */
export type TScrollRequestResult =
  | TScrollMoveResult
  | { readonly operation: "restore"; readonly restoration: TScrollRestoration };

/** The result of a move (`to`, `toTop`): the position asked, and the one observed. */
export type TScrollMoveResult = {
  readonly operation: "to" | "toTop";
  readonly requested: TScrollPosition;
  readonly observed: TScrollPosition;
};

/**
 * The Channel of the scroll adapter (sheet `docs/adaptateurs/defilement.md`).
 *
 *   - Commands: `to`, `toTop`, `restore` (mode of restoration), `refresh`.
 *   - Queries: `position`, `restoration` — the integrated observation only.
 *   - Events: `scrolled` (one per frame at most, of unknown antecedent),
 *     `requestResult`, `refreshed`, `failed`.
 */
export type TScrollChannel = TAdapterChannel<{
  readonly commands: {
    readonly to: Partial<TScrollPosition> & { readonly behavior?: "auto" | "smooth" };
    readonly toTop: null;
    readonly restore: { readonly restoration: TScrollRestoration };
  };
  readonly events: {
    readonly scrolled: TScrollPosition & {
      readonly coalesced: number;
      readonly classification: TNotificationClassification;
    };
    readonly requestResult: TScrollRequestResult;
  };
  readonly queries: {
    readonly position: { readonly params: null; readonly result: TScrollPosition };
    readonly restoration: { readonly params: null; readonly result: TScrollRestoration | null };
  };
}, TScrollReading>;

/**
 * What a projection may do on the scrolling (ADR-38): its own operations,
 * engaged after validation, and the Queries it declares. No Command: an Event
 * grants no right to command (D18).
 */
export type TScrollProjector<TDependencies> = {
  readonly observation: TScrollReading;
  to(position: Partial<TScrollPosition>, behavior?: "auto" | "smooth"): void;
  toTop(): void;
  readonly query: TAdapterReaction<
    "interface",
    TScrollChannel,
    TScrollReading,
    TDependencies
  >["query"];
};

/** The declared projections of the scrolling: `router:routeChanged` → `toTop()`. */
export type TScrollProjections<
  TDependencies extends TProjectionDependencies = TProjectionDependencies
> = TProjections<TDependencies, TScrollProjector<TDependencies>>;

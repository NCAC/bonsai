import type { TAdapterChannel } from "../adapter/adapter.channel.types";
import type { TNotificationClassification } from "../adapter/adapter.description.types";

/** The signals of the life of the page the lifecycle adapter admits. */
export type TLifecycleSignal =
  | "hidden"
  | "visible"
  | "focused"
  | "blurred"
  | "frozen"
  | "resumed"
  | "restored"
  | "closing";

/** What the lifecycle adapter reads of the host: at creation and for `refresh`. */
export type TLifecycleReading = {
  readonly visibility: "visible" | "hidden";
  readonly hasFocus: boolean;
};

/**
 * The observation of the lifecycle adapter (sheet, rubric 9): visibility and
 * focus of the window, the exit guard, and the last signal with its sequence.
 * Never a fresh reading of the host (C.5).
 */
export type TLifecycleObservation = TLifecycleReading & {
  readonly frozen: boolean;
  readonly exitGuarded: boolean;
  readonly lastSignal: TLifecycleSignal | null;
  readonly sequence: number;
};

/** The payload of a signal: always of unknown antecedent (C.4). */
type TSignal = { readonly classification: TNotificationClassification };

/**
 * The Channel of the lifecycle adapter (sheet `docs/adaptateurs/cycle-de-vie.md`).
 *
 *   - Commands: `guardExit`, `releaseExit`, and `refresh` (common trunk).
 *   - Queries: `visibility`, `hasFocus` — the integrated observation only.
 *   - Events: one per signal, `guardResult`, `refreshed`, `failed`. No final
 *     Event is guaranteed if the host ends the page before delivery.
 */
export type TLifecycleChannel = TAdapterChannel<{
  readonly commands: {
    readonly guardExit: null;
    readonly releaseExit: null;
  };
  readonly events: { readonly [TName in TLifecycleSignal]: TSignal } & {
    readonly guardResult: { readonly exitGuarded: boolean };
  };
  readonly queries: {
    readonly visibility: { readonly params: null; readonly result: "visible" | "hidden" };
    readonly hasFocus: { readonly params: null; readonly result: boolean };
  };
}, TLifecycleReading>;

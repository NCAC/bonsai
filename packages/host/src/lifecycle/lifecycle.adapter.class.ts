import type { TAdapterToken } from "@bonsai/kernel";
import { builtin } from "../adapter/adapter.builtin";
import { Adapter, type TAdapterHost } from "../adapter/adapter.class";
import type { TNoAdapterDependencies } from "../adapter/adapter.dependencies.types";
import { notification, operation } from "../adapter/adapter.description";
import type {
  TAdapterDescription,
  TAdapterReaction,
  TNotificationDescription
} from "../adapter/adapter.description.types";
import type {
  TLifecycleChannel,
  TLifecycleObservation,
  TLifecycleReading,
  TLifecycleSignal
} from "./lifecycle.channel.types";

type TLifecycleReaction = TAdapterReaction<
  "domain",
  TLifecycleChannel,
  TLifecycleObservation,
  TNoAdapterDependencies
>;

/** Exit guard of the host: asks the browser to confirm leaving the page. */
const confirmExit = (event: Event): void => {
  event.preventDefault();
  (event as BeforeUnloadEvent).returnValue = "";
};

/**
 * LifecycleAdapter — the adapter of the life of the page (sheet
 * `docs/adaptateurs/cycle-de-vie.md`, ADR-37): visibility, focus of the window, freezing, restoration from
 * the back-forward cache, closing, and the exit guard.
 *
 * An adapter of the domain, one per root. Its signals are always of unknown
 * antecedent (C.4): nothing tells whether the user, the system or a script
 * hid the page. They are integrated, then announced; they grant no right to
 * command (D18), and a Feature reacts to them by its own Events.
 *
 *   - Commands `lifecycle:guardExit|releaseExit|refresh`, engaged after validation.
 *   - Queries `lifecycle:visibility|hasFocus`, on the integrated observation only.
 *   - Events `lifecycle:hidden|visible|focused|blurred|frozen|resumed|restored|closing`,
 *     `guardResult`, `refreshed`, `failed`.
 *
 * Known limits (sheet, rubric 30): a closing may end the page before any final
 * delivery; the guard must be set beforehand, and `closing` guarantees neither
 * a veto nor a last save. The focus of an element outside a View is not the
 * focus of the window (18.30).
 */
export class LifecycleAdapter extends Adapter<
  "domain",
  TLifecycleChannel,
  TLifecycleObservation,
  TLifecycleReading,
  TNoAdapterDependencies,
  Readonly<Record<never, never>>
> {
  static override readonly category = "lifecycle";
  static override readonly part = "domain";
  static override readonly channel: TAdapterToken<TLifecycleChannel, "lifecycle", "domain"> = Object
    .freeze({
      namespace: "lifecycle",
      part: "domain"
    });

  get dependencies(): TNoAdapterDependencies {
    return {};
  }

  protected describe(
    host: TAdapterHost<Readonly<Record<never, never>>>
  ): TAdapterDescription<
    "domain",
    TLifecycleChannel,
    TLifecycleObservation,
    TNoAdapterDependencies,
    TLifecycleReading,
    "visibilitychange" | "focus" | "blur" | "freeze" | "resume" | "pageshow" | "pagehide"
  > {
    const { window, document } = host;
    const read = (): TLifecycleReading =>
      Object.freeze({
        visibility: document.visibilityState === "hidden" ? "hidden" : "visible",
        hasFocus: document.hasFocus()
      });
    /** A signal of the host: integrated with what it changes, then announced. */
    const signal = (
      target: "window" | "document",
      type: string,
      named: (event: Event) => TLifecycleSignal,
      admits?: (event: Event) => boolean
    ): TNotificationDescription<TLifecycleReaction, TLifecycleSignal> =>
      notification<TLifecycleReaction, TLifecycleSignal>({
        target,
        type,
        origin: "unknown",
        ...(admits === undefined ? {} : { admits }),
        capture: named,
        react: (
          name,
          reaction,
          classification
        ) => {
          const previous = reaction.observation;
          reaction.observe(Object.freeze({
            ...previous,
            ...(name === "hidden" || name === "visible" ? { visibility: name } : {}),
            ...(name === "focused" || name === "blurred" ? { hasFocus: name === "focused" } : {}),
            ...(name === "frozen" || name === "resumed" ? { frozen: name === "frozen" } : {}),
            lastSignal: name,
            sequence: previous.sequence + 1
          }));
          reaction.emit(name, { classification });
        }
      });
    // The focus events of elements do not bubble: only those of the window itself.
    const ofWindow = (event: Event): boolean => event.target === window;
    const guard = (exitGuarded: boolean) => (_result: null, reaction: TLifecycleReaction): void => {
      reaction.observe(Object.freeze({ ...reaction.observation, exitGuarded }));
      reaction.emit("guardResult", { exitGuarded });
    };

    return {
      read,
      initial: (reading) =>
        Object.freeze({
          ...reading,
          frozen: false,
          exitGuarded: false,
          lastSignal: null,
          sequence: 0
        }),
      refresh: {
        react: (reading, reaction) =>
          reaction.observe(Object.freeze({ ...reaction.observation, ...reading })),
        refreshed: (reading) => reading
      },
      events: {
        hidden: true,
        visible: true,
        focused: true,
        blurred: true,
        frozen: true,
        resumed: true,
        restored: true,
        closing: true,
        guardResult: true
      },
      notifications: {
        visibilitychange: signal(
          "document",
          "visibilitychange",
          () => document.visibilityState === "hidden" ? "hidden" : "visible"
        ),
        focus: signal(
          "window",
          "focus",
          () => "focused",
          ofWindow
        ),
        blur: signal(
          "window",
          "blur",
          () => "blurred",
          ofWindow
        ),
        freeze: signal(
          "document",
          "freeze",
          () => "frozen"
        ),
        resume: signal(
          "document",
          "resume",
          () => "resumed"
        ),
        // Only a page shown again from the back-forward cache is restored.
        pageshow: signal(
          "window",
          "pageshow",
          () => "restored",
          (event) => (event as PageTransitionEvent).persisted
        ),
        pagehide: signal(
          "window",
          "pagehide",
          () => "closing"
        )
      },
      operations: {
        guardExit: operation<TLifecycleReaction, null, null>({
          effect: (_payload, holds) => {
            window.addEventListener("beforeunload", confirmExit);
            holds.hold("exitGuard", () => window.removeEventListener("beforeunload", confirmExit));
            return null;
          },
          react: guard(true)
        }),
        releaseExit: operation<TLifecycleReaction, null, null>({
          effect: (_payload, holds) => {
            holds.release("exitGuard");
            return null;
          },
          react: guard(false)
        })
      },
      queries: {
        visibility: (observation) => observation.visibility,
        hasFocus: (observation) => observation.hasFocus
      }
    };
  }
}

builtin(LifecycleAdapter);

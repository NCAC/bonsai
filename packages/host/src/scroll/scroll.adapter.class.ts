import type { TAdapterToken } from "@bonsai/kernel";
import { builtin } from "../adapter/adapter.builtin";
import { Adapter, type TAdapterHost } from "../adapter/adapter.class";
import type { TAdapterDependencies } from "../adapter/adapter.dependencies.types";
import { notification, operation } from "../adapter/adapter.description";
import type { TAdapterDescription, TAdapterReaction } from "../adapter/adapter.description.types";
import { projectionTreatments } from "../adapter/adapter.projections";
import type {
  TScrollChannel,
  TScrollPosition,
  TScrollProjections,
  TScrollProjector,
  TScrollReading,
  TScrollRestoration
} from "./scroll.channel.types";

/**
 * ScrollAdapter — the scrolling of the window and its restoration (sheet
 * « défilement », ADR-38).
 *
 * An adapter of the user interface, one per host (B.2): the scrolling of a
 * container inside a part belongs to its View (D10). A `scroll` of the host
 * carries no identifier of operation: it is of unknown antecedent, even right
 * after a `scroll:to`, and it is coalesced to one per frame (D19).
 *
 * Its extension point is `projections`, as for the document (ADR-37):
 *
 * ```ts
 * class ShopScroll extends ScrollAdapter {
 *   protected override get projections() {
 *     return scrollProjections({
 *       dependencies: { listens: [RouterFeature.channel] },
 *       on: { router: { routeChanged: ({ mode }, scroll) => mode === "push" && scroll.toTop() } }
 *     });
 *   }
 * }
 * ```
 *
 * The restoration on a traversal of the history stays the browser's
 * (`scroll:restore` sets its mode); remembering a position by entry of the
 * history is out of strate 3c (ADR-38).
 */

type TScrollReaction = TAdapterReaction<
  "interface",
  TScrollChannel,
  TScrollReading,
  TAdapterDependencies
>;

const finite = (value: unknown, fallback: number): number =>
  typeof value === "number" && Number.isFinite(value) ? value : fallback;

export class ScrollAdapter extends Adapter<
  "interface",
  TScrollChannel,
  TScrollReading,
  TScrollReading,
  TAdapterDependencies,
  Readonly<Record<never, never>>
> {
  static override readonly category = "scroll";
  static override readonly part = "interface";
  static override readonly perHost = true;
  static override readonly channel: TAdapterToken<TScrollChannel, "scroll", "interface"> = Object
    .freeze({
      namespace: "scroll",
      part: "interface"
    });

  /** Derived from the projections: a subclass declares them there, never here (B.4). */
  get dependencies(): TAdapterDependencies {
    return this.projections.dependencies as TAdapterDependencies;
  }

  /** The only extension point (A4.d, ADR-38): the Events of the domain the scrolling projects. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  protected get projections(): TScrollProjections<any> {
    return { dependencies: {}, on: {} };
  }

  protected describe(
    host: TAdapterHost<Readonly<Record<never, never>>>
  ): TAdapterDescription<
    "interface",
    TScrollChannel,
    TScrollReading,
    TAdapterDependencies,
    TScrollReading,
    "scroll"
  > {
    const { window } = host;
    const position = (): TScrollPosition => Object.freeze({ x: window.scrollX, y: window.scrollY });
    const restoration = (): TScrollRestoration | null => {
      const mode = window.history?.scrollRestoration;
      return mode === "auto" || mode === "manual" ? mode : null;
    };
    const read = (): TScrollReading => Object.freeze({ ...position(), restoration: restoration() });
    const scrollTo = (
      requested: TScrollPosition,
      behavior: "auto" | "smooth",
      operationName: "to" | "toTop"
    ) => {
      window.scrollTo({ left: requested.x, top: requested.y, behavior });
      return { operation: operationName, requested, observed: position() } as const;
    };
    const requested = (reaction: TScrollReaction, result: ReturnType<typeof scrollTo>): void => {
      reaction.observe(Object.freeze({ ...reaction.observation, ...result.observed }));
      reaction.emit("requestResult", result);
    };

    const projectorOf = (reaction: TScrollReaction): TScrollProjector<TAdapterDependencies> => ({
      get observation() {
        return reaction.observation;
      },
      to: (target, behavior) =>
        reaction.perform("to", { ...target, ...(behavior === undefined ? {} : { behavior }) }),
      toTop: () => reaction.perform("toTop", null),
      query: reaction.query
    });
    const { listen, started } = projectionTreatments(
      this.constructor.name,
      this.projections,
      projectorOf
    );

    return {
      read,
      initial: (reading) => reading,
      ...(started === undefined ? {} : { started }),
      refresh: {
        react: (reading, reaction) => reaction.observe(reading),
        refreshed: (reading) => reading
      },
      events: { scrolled: true, requestResult: true },
      notifications: {
        scroll: notification<TScrollReaction, TScrollPosition>({
          target: "window",
          type: "scroll",
          origin: "unknown",
          coalesce: "frame",
          capture: position,
          react: (
            now,
            reaction,
            classification,
            coalesced
          ) => {
            reaction.observe(Object.freeze({ ...reaction.observation, ...now }));
            reaction.emit("scrolled", { ...now, coalesced, classification });
          }
        })
      },
      operations: {
        to: operation<
          TScrollReaction,
          { readonly x?: number; readonly y?: number; readonly behavior?: "auto" | "smooth" },
          ReturnType<typeof scrollTo>
        >({
          // An absent coordinate keeps the observed one; a non-finite one is refused here (G7).
          prepare: (payload) => {
            for (const axis of ["x", "y"] as const) {
              if (payload[axis] !== undefined && !Number.isFinite(payload[axis])) {
                throw new Error(`the ${axis} of a scrolling must be a finite number`);
              }
            }
            return payload;
          },
          effect: ({ x, y, behavior = "auto" }) => {
            const current = position();
            return scrollTo(
              { x: finite(x, current.x), y: finite(y, current.y) },
              behavior,
              "to"
            );
          },
          react: (result, reaction) => requested(reaction, result)
        }),
        toTop: operation<TScrollReaction, null, ReturnType<typeof scrollTo>>({
          effect: () =>
            scrollTo(
              { x: 0, y: 0 },
              "auto",
              "toTop"
            ),
          react: (result, reaction) => requested(reaction, result)
        }),
        restore: operation<
          TScrollReaction,
          { readonly restoration: TScrollRestoration },
          TScrollRestoration
        >({
          prepare: (payload) => {
            if (payload.restoration !== "auto" && payload.restoration !== "manual") {
              throw new Error(`the restoration of the scrolling is "auto" or "manual"`);
            }
            return payload;
          },
          effect: ({ restoration: mode }) => {
            window.history.scrollRestoration = mode;
            return mode;
          },
          react: (mode, reaction) => {
            reaction.observe(Object.freeze({ ...reaction.observation, restoration: mode }));
            reaction.emit("requestResult", { operation: "restore", restoration: mode });
          }
        })
      },
      queries: {
        position: ({ x, y }) => Object.freeze({ x, y }),
        restoration: (observation) => observation.restoration
      },
      listen: listen as never
    };
  }
}

/** Declares the projections of the scrolling, with their types inferred (ADR-38). */
export function scrollProjections<const TDependencies extends TScrollProjections["dependencies"]>(
  projections: TScrollProjections<TDependencies>
): TScrollProjections<TDependencies> {
  return projections;
}

builtin(ScrollAdapter);

import { BonsaiError } from "@bonsai/error";
import type { TAdapterToken } from "@bonsai/kernel";
import { builtin } from "../adapter/adapter.builtin";
import { Adapter, type TAdapterHost } from "../adapter/adapter.class";
import type { TNoAdapterDependencies } from "../adapter/adapter.dependencies.types";
import { notification } from "../adapter/adapter.description";
import type {
  TAdapterDescription,
  TAdapterReaction,
  TNotificationClassification,
  TNotificationDescription
} from "../adapter/adapter.description.types";
import type {
  TViewportChannel,
  TViewportParams,
  TViewportPreference,
  TViewportReading,
  TViewportSize
} from "./viewport.channel.types";

type TViewportReaction = TAdapterReaction<
  "domain",
  TViewportChannel,
  TViewportReading,
  TNoAdapterDependencies
>;

const PREFERENCES: Readonly<Record<TViewportPreference, string>> = {
  dark: "(prefers-color-scheme: dark)",
  reducedMotion: "(prefers-reduced-motion: reduce)"
};

/**
 * The breakpoints, ordered by minimal width.
 *
 * @throws BonsaiError `INVALID_BREAKPOINTS` — a width that is not a finite
 *   number at least 0, or two breakpoints at the same width.
 */
const orderBreakpoints = (
  declared: Readonly<Record<string, number>>
): ReadonlyArray<readonly [string, number]> => {
  const ordered = Object.entries(declared).sort(([, a], [, b]) => a - b);
  for (const [index, [name, width]] of ordered.entries()) {
    if (!Number.isFinite(width) || width < 0) {
      throw new BonsaiError(
        "INVALID_BREAKPOINTS",
        `The breakpoint "${name}" needs a minimal width of at least 0`
      );
    }
    const previous = ordered[index - 1];
    if (previous !== undefined && previous[1] === width) {
      throw new BonsaiError(
        "INVALID_BREAKPOINTS",
        `The breakpoints "${previous[0]}" and "${name}" have the same minimal width (${width})`
      );
    }
  }
  return ordered;
};

/**
 * ViewportAdapter — dimensions, breakpoints, orientation, preferences of the
 * user and declared media queries (sheet `docs/adaptateurs/viewport.md`, ADR-38).
 *
 * An adapter of the domain, one per root, which changes nothing of the host.
 * Its notifications are of unknown antecedent (C.4): a Feature may integrate
 * them, never treat them as a decision of the user. `resized` is coalesced to
 * one per frame of display (D19).
 */
export class ViewportAdapter extends Adapter<
  "domain",
  TViewportChannel,
  TViewportReading,
  TViewportReading,
  TNoAdapterDependencies,
  TViewportParams
> {
  static override readonly category = "viewport";
  static override readonly part = "domain";
  static override readonly channel: TAdapterToken<TViewportChannel, "viewport", "domain"> = Object
    .freeze({
      namespace: "viewport",
      part: "domain"
    });

  get dependencies(): TNoAdapterDependencies {
    return {};
  }

  protected describe(
    host: TAdapterHost<TViewportParams>
  ): TAdapterDescription<
    "domain",
    TViewportChannel,
    TViewportReading,
    TNoAdapterDependencies,
    TViewportReading,
    string
  > {
    const { window } = host;
    const breakpoints = orderBreakpoints(host.params.breakpoints ?? {});
    const declaredMedia = host.params.media ?? {};
    const matches = (query: string): boolean | null =>
      typeof window.matchMedia === "function" ? window.matchMedia(query).matches : null;
    const sizeOf = (): TViewportSize =>
      Object.freeze({
        width: window.innerWidth,
        height: window.innerHeight,
        devicePixelRatio: window.devicePixelRatio
      });
    const breakpointOf = (width: number): string | null => {
      let current: string | null = null;
      for (const [name, minimal] of breakpoints) if (width >= minimal) current = name;
      return current;
    };
    const orientationOf = ({ width, height }: TViewportSize) =>
      height >= width ? "portrait" as const : "landscape" as const;
    const read = (): TViewportReading => {
      const size = sizeOf();
      return Object.freeze({
        ...size,
        orientation: orientationOf(size),
        breakpoint: breakpointOf(size.width),
        prefersDark: matches(PREFERENCES.dark),
        prefersReducedMotion: matches(PREFERENCES.reducedMotion),
        media: Object.freeze(
          Object.fromEntries(
            Object.entries(declaredMedia).map(([name, query]) => [name, matches(query)])
          )
        )
      });
    };

    /** A change of a media query: its new state, captured from the event of its list. */
    const mediaNotification = (
      query: string,
      react: (
        matches: boolean,
        reaction: TViewportReaction,
        classification: TNotificationClassification
      ) => void
    ): TNotificationDescription<TViewportReaction, boolean> =>
      notification<TViewportReaction, boolean>({
        target: { media: query },
        type: "change",
        origin: "unknown",
        capture: (event) => (event as MediaQueryListEvent).matches,
        react
      });
    const preference = (name: TViewportPreference) =>
      mediaNotification(PREFERENCES[name], (
        now,
        reaction,
        classification
      ) => {
        const key = name === "dark" ? "prefersDark" : "prefersReducedMotion";
        reaction.observe(Object.freeze({ ...reaction.observation, [key]: now }));
        reaction.emit("preferenceChanged", { preference: name, matches: now, classification });
      });
    // Each notification is typed by its own capture; the record holds them
    // side by side, hence `as never` on each entry (the engine reads them erased).
    const notifications: Record<string, TNotificationDescription<TViewportReaction, never>> = {
      resize: notification<TViewportReaction, TViewportSize>({
        target: "window",
        type: "resize",
        origin: "unknown",
        coalesce: "frame",
        capture: sizeOf,
        react: (
          size,
          reaction,
          classification,
          coalesced
        ) => {
          const previous = reaction.observation;
          const orientation = orientationOf(size);
          const breakpoint = breakpointOf(size.width);
          reaction.observe(Object.freeze({ ...previous, ...size, orientation, breakpoint }));
          reaction.emit("resized", { ...size, coalesced, classification });
          if (breakpoint !== previous.breakpoint) {
            reaction.emit("breakpointChanged", {
              breakpoint,
              previous: previous.breakpoint,
              classification
            });
          }
          if (orientation !== previous.orientation) {
            reaction.emit("orientationChanged", { orientation, classification });
          }
        }
      }) as never,
      "preference.dark": preference("dark") as never,
      "preference.reducedMotion": preference("reducedMotion") as never
    };
    for (const [name, query] of Object.entries(declaredMedia)) {
      notifications[`media.${name}`] = mediaNotification(query, (
        now,
        reaction,
        classification
      ) => {
        reaction.observe(
          Object.freeze({
            ...reaction.observation,
            media: Object.freeze({ ...reaction.observation.media, [name]: now })
          })
        );
        reaction.emit("mediaChanged", { name, matches: now, classification });
      }) as never;
    }

    return {
      read,
      initial: (reading) => reading,
      refresh: {
        react: (reading, reaction) => reaction.observe(reading),
        refreshed: (reading) => reading
      },
      events: {
        resized: true,
        breakpointChanged: true,
        orientationChanged: true,
        preferenceChanged: true,
        mediaChanged: true
      },
      notifications,
      operations: {},
      queries: {
        size: ({ width, height, devicePixelRatio }) =>
          Object.freeze({ width, height, devicePixelRatio }),
        orientation: (observation) => observation.orientation,
        breakpoint: (observation) => observation.breakpoint,
        prefersDark: (observation) => observation.prefersDark,
        prefersReducedMotion: (observation) => observation.prefersReducedMotion,
        media: (observation, { name }) => observation.media[name] ?? null
      }
    };
  }
}

builtin(ViewportAdapter);

import type { TAdapterChannel } from "../adapter/adapter.channel.types";
import type { TNotificationClassification } from "../adapter/adapter.description.types";

/** Creation parameters of the viewport adapter (ADR-38): serializable (A3.d). */
export type TViewportParams = {
  /**
   * Breakpoints by minimal width in CSS pixels, mobile-first:
   * `{ sm: 0, md: 768, lg: 1200 }`. The current one is the largest reached.
   */
  readonly breakpoints?: Readonly<Record<string, number>>;
  /** Free media queries, by name: `{ print: "print", wide: "(min-aspect-ratio: 16/9)" }`. */
  readonly media?: Readonly<Record<string, string>>;
};

/** The size of the window, in CSS pixels, with the density of its pixels. */
export type TViewportSize = {
  readonly width: number;
  readonly height: number;
  readonly devicePixelRatio: number;
};

/** The preferences of the user the viewport always observes. */
export type TViewportPreference = "dark" | "reducedMotion";

/**
 * What the viewport knows (sheet, rubric 9): size, orientation, breakpoint,
 * preferences and declared media queries. A preference or a media query the
 * host cannot evaluate is unknown (`null`), never `false`.
 */
export type TViewportReading = TViewportSize & {
  readonly orientation: "portrait" | "landscape";
  readonly breakpoint: string | null;
  readonly prefersDark: boolean | null;
  readonly prefersReducedMotion: boolean | null;
  readonly media: Readonly<Record<string, boolean | null>>;
};

type TObserved = { readonly classification: TNotificationClassification };

/**
 * The Channel of the viewport adapter (sheet `docs/adaptateurs/viewport.md`).
 *
 *   - Commands: `refresh` (common trunk) only: it changes nothing of the host.
 *   - Queries: `size`, `orientation`, `breakpoint`, `prefersDark`,
 *     `prefersReducedMotion`, `media` — the integrated observation only.
 *   - Events: `resized` (one per frame at most, ADR-38), `breakpointChanged`,
 *     `orientationChanged`, `preferenceChanged`, `mediaChanged`, `refreshed`,
 *     `failed`. Their antecedent is unknown: nothing tells who resized.
 */
export type TViewportChannel = TAdapterChannel<{
  readonly commands: Readonly<Record<never, never>>;
  readonly events: {
    readonly resized: TViewportSize & TObserved & { readonly coalesced: number };
    readonly breakpointChanged: TObserved & {
      readonly breakpoint: string | null;
      readonly previous: string | null;
    };
    readonly orientationChanged: TObserved & { readonly orientation: "portrait" | "landscape" };
    readonly preferenceChanged: TObserved & {
      readonly preference: TViewportPreference;
      readonly matches: boolean;
    };
    readonly mediaChanged: TObserved & { readonly name: string; readonly matches: boolean };
  };
  readonly queries: {
    readonly size: { readonly params: null; readonly result: TViewportSize };
    readonly orientation: { readonly params: null; readonly result: "portrait" | "landscape" };
    readonly breakpoint: { readonly params: null; readonly result: string | null };
    readonly prefersDark: { readonly params: null; readonly result: boolean | null };
    readonly prefersReducedMotion: { readonly params: null; readonly result: boolean | null };
    readonly media: { readonly params: { readonly name: string }; readonly result: boolean | null };
  };
}, TViewportReading>;

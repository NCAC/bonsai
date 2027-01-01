import type { TAdapterChannel } from "../adapter/adapter.channel.types";
import type { TNotificationClassification } from "../adapter/adapter.description.types";

/**
 * A global shortcut (D10, ADR-37): keys joined by `+`, the last one being the
 * key itself — `"Mod+K"`, `"Ctrl+Shift+P"`, `"Escape"`. `Mod` is Cmd on macOS,
 * Ctrl elsewhere. `cancelDefault` cancels the action of the browser, by
 * declaration (D20).
 */
export type TShortcutDeclaration = string | {
  readonly keys: string;
  readonly cancelDefault?: boolean;
};

/** Creation parameters of the document adapter: serializable (A3.d). */
export type TDocumentParams = {
  /** Global shortcuts, by name: the name is what `document:shortcut` announces. */
  readonly shortcuts?: Readonly<Record<string, TShortcutDeclaration>>;
};

/** What the document adapter reads of the host: at creation and for `refresh`. */
export type TDocumentReading = {
  readonly title: string;
  /** Content of each `<meta name>` of the head, by name. */
  readonly metas: Readonly<Record<string, string>>;
  /** Attributes of the root element (`lang`, `dir`…), by name. */
  readonly rootAttributes: Readonly<Record<string, string>>;
};

/**
 * The observation of the document adapter (sheet, rubric 9): title, metadata
 * and attributes of the root element as last integrated, and the last global
 * shortcut with its sequence (for repeated presses).
 */
export type TDocumentObservation = TDocumentReading & {
  readonly shortcut: { readonly name: string; readonly sequence: number } | null;
};

/** The projections a document performs: its own operations. */
export type TDocumentOperation = "setTitle" | "setMeta" | "setRootAttribute";

/**
 * The Channel of the document adapter (sheet `docs/adaptateurs/document.md`).
 *
 *   - Commands: `setTitle`, `setMeta`, `setRootAttribute` (a `null` removes),
 *     and `refresh` (common trunk).
 *   - Queries: `title`, `meta`, `rootAttribute` — the integrated observation only.
 *   - Events: `shortcut` (a declared global shortcut, independent fact),
 *     `projectionResult` (what a projection wrote), `refreshed`, `failed`.
 */
export type TDocumentChannel = TAdapterChannel<{
  readonly commands: {
    readonly setTitle: { readonly title: string };
    readonly setMeta: { readonly name: string; readonly content: string | null };
    readonly setRootAttribute: { readonly name: string; readonly value: string | null };
  };
  readonly events: {
    readonly shortcut: {
      readonly name: string;
      readonly sequence: number;
      readonly classification: TNotificationClassification;
    };
    readonly projectionResult: {
      readonly operation: TDocumentOperation;
      readonly name: string | null;
      readonly value: string | null;
    };
  };
  readonly queries: {
    readonly title: { readonly params: null; readonly result: string };
    readonly meta: { readonly params: { readonly name: string }; readonly result: string | null };
    readonly rootAttribute: {
      readonly params: { readonly name: string };
      readonly result: string | null;
    };
  };
}, TDocumentReading>;

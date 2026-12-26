import { BonsaiError } from "@bonsai/error";
import type { TShortcutDeclaration } from "./document.channel.types";

/**
 * Global shortcuts of the document (D10, ADR-37): parsed once at the creation
 * of the adapter, matched against each key press of the document.
 *
 * @internal
 */

/** A declared shortcut, parsed. */
export type TShortcut = {
  readonly name: string;
  readonly key: string;
  readonly ctrl: boolean;
  readonly meta: boolean;
  readonly alt: boolean;
  readonly shift: boolean;
  readonly cancelDefault: boolean;
};

const MODIFIERS = new Set(["mod", "ctrl", "meta", "alt", "shift"]);

/** Single characters compare without case: `K` and `k` are the same key. */
const keyOf = (key: string): string => key.length === 1 ? key.toLowerCase() : key;

/**
 * Parses the declared shortcuts. `Mod` becomes Cmd on macOS, Ctrl elsewhere.
 *
 * @throws BonsaiError `INVALID_SHORTCUT` — no key, an unknown modifier, or two
 *   names for the same keys.
 */
export function parseShortcuts(
  declared: Readonly<Record<string, TShortcutDeclaration>>,
  mac: boolean
): readonly TShortcut[] {
  const shortcuts: TShortcut[] = [];
  const seen = new Map<string, string>();
  for (const [name, declaration] of Object.entries(declared)) {
    const { keys, cancelDefault = false } = typeof declaration === "string"
      ? { keys: declaration }
      : declaration;
    const parts = keys.split("+").map((part) => part.trim());
    const key = parts.pop()!; // a split always gives at least one part
    const modifiers = parts.map((part) => part.toLowerCase());
    const unknown = modifiers.find((modifier) => !MODIFIERS.has(modifier));
    if (key === "" || unknown !== undefined) {
      throw new BonsaiError(
        "INVALID_SHORTCUT",
        `The shortcut "${name}" ("${keys}") is invalid: ` +
          (key === ""
            ? "it has no key"
            : `"${unknown}" is not a modifier (Mod, Ctrl, Meta, Alt, Shift)`)
      );
    }
    const shortcut: TShortcut = Object.freeze({
      name,
      key: keyOf(key),
      ctrl: modifiers.includes("ctrl") || (modifiers.includes("mod") && !mac),
      meta: modifiers.includes("meta") || (modifiers.includes("mod") && mac),
      alt: modifiers.includes("alt"),
      shift: modifiers.includes("shift"),
      cancelDefault
    });
    const signature = JSON.stringify([
      shortcut.key,
      shortcut.ctrl,
      shortcut.meta,
      shortcut.alt,
      shortcut.shift
    ]);
    const other = seen.get(signature);
    if (other !== undefined) {
      throw new BonsaiError(
        "INVALID_SHORTCUT",
        `The shortcuts "${other}" and "${name}" declare the same keys ("${keys}")`
      );
    }
    seen.set(signature, name);
    shortcuts.push(shortcut);
  }
  return Object.freeze(shortcuts);
}

/** The declared shortcut a key press is, if any. */
export function matchShortcut(
  shortcuts: readonly TShortcut[],
  event: Event
): TShortcut | undefined {
  const press = event as KeyboardEvent;
  if (typeof press.key !== "string") return undefined;
  const key = keyOf(press.key);
  return shortcuts.find((shortcut) =>
    shortcut.key === key &&
    shortcut.ctrl === press.ctrlKey &&
    shortcut.meta === press.metaKey &&
    shortcut.alt === press.altKey &&
    shortcut.shift === press.shiftKey
  );
}

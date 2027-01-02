/** What the forms of the steps share: their interface contract and their fields. */
import { type TUIContract, ui } from "@bonsai/core";

// ─── 1. UI: the keys of every step form ────────────────────────────────────

/** A step form: one key for all its fields (`data-field`), its submission, its errors. */
export const formUi = {
  /** Any field; `data-field` tells which one, `value` is captured on each input. */
  field: ui<HTMLInputElement>()(["input"], { data: ["field"], capture: ["value"] }),
  /** The form, whose submission is kept from reloading the page. */
  form: ui<HTMLFormElement>()(["submit"], { cancelDefault: ["submit"] }),
  /** The errors, announced as an alert. */
  errors: ui<HTMLElement>()([])
} satisfies TUIContract;

// ─── 2. Elements: the ROCS classes of a form ───────────────────────────────

/** The elements of a form, designated by the ROCS classes of its block. */
export const formElements = (block: string) => ({
  field: `.${block}-input`,
  form: `.${block}`,
  errors: `.${block}-errors`
});

// ─── 3. Markup of a field ──────────────────────────────────────────────────

/**
 * A field: its label (`Block-field`) and its input (`Block-input`);
 * `data-field` is a handle for the JavaScript.
 */
export const input = (
  block: string,
  field: string,
  label: string
): string =>
  `<label class="${block}-field">${label} ` +
  `<input class="${block}-input" type="text" name="${field}" data-field="${field}"></label>`;

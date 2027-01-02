/**
 * Gate of ADR-46 — the interface: Views that adopt the HTML another server
 * rendered. None has a `markup`: each declares `uiElements.root`, and the
 * Composer designates the element of each instance by its `root`.
 */

import {
  Composer,
  type TComposeContext,
  type TComposerContract,
  type TComposition,
  type TFact,
  type TFactContext,
  type TFeatureContract,
  type TUIContract,
  type TViewCallbacks,
  type TViewContract,
  ui,
  View
} from "@bonsai/core";
import { FieldsFeature } from "./foreign-html.domain";

// ─── 1. An adopted text field ──────────────────────────────────────────────

const textFeatures = {
  fields: {
    feature: FieldsFeature,
    listens: ["changed"] as const,
    triggers: ["edit", "remove"] as const,
    queries: [] as const
  }
} satisfies TFeatureContract;
type TTextFeatures = typeof textFeatures;
/** The field itself, its input, its character count and its remove button. */
const textUi = {
  root: ui<HTMLElement>()(["click"]),
  input: ui<HTMLInputElement>()(["input"], { capture: ["value"] }),
  count: ui<HTMLElement>()([]),
  remove: ui<HTMLButtonElement>()(["click"])
} satisfies TUIContract;
type TTextUi = typeof textUi;
/** The contract, with the identifier of the field as parameter. */
type TTextContract = TViewContract<TTextFeatures, TTextUi, { fieldId: string }>;

/** A text field adopted from the server: counts its characters, removes itself. */
export class TextFieldView extends View<TTextContract> implements TViewCallbacks<TTextContract> {
  get features() {
    return textFeatures;
  }
  get uiEvents() {
    return textUi;
  }
  // `root`: the element rendered by the server; the other keys are looked for inside it.
  get uiElements() {
    return {
      root: ".TextField",
      input: ".TextField-input",
      count: ".TextField-count",
      remove: ".TextField-remove"
    };
  }
  onRootClick(): void {
    this.getUI("root").attribute("data-state", "active");
  }
  onInputInput(fact: TFact<never, "value">, context: TFactContext<TTextContract>): void {
    context.trigger("fields:edit", { id: this.params.fieldId, value: fact.value });
  }
  onRemoveClick(_fact: TFact, context: TFactContext<TTextContract>): void {
    context.trigger("fields:remove", { id: this.params.fieldId });
  }
  onFieldsChangedEvent({ id, value }: { id: string; value: string }): void {
    if (id === this.params.fieldId) this.getUI("count").text(String(value.length));
  }
}

// ─── 2. An adopted media field, without interaction ────────────────────────

type TMediaContract = TViewContract<{}, {}, { fieldId: string }>;

/** A media field adopted from the server, without interaction. */
export class MediaFieldView extends View<TMediaContract> {
  get features() {
    return {};
  }
  get uiEvents() {
    return {};
  }
  get uiElements() {
    return { root: ".MediaField" };
  }
}

// ─── 3. The Composer: one element per field ────────────────────────────────

const fieldsComposerFeatures = {
  fields: { feature: FieldsFeature, listens: ["removed"], queries: ["list"] }
} as const;
type TFieldsComposerFeatures = typeof fieldsComposerFeatures;
/** One View per type of field. */
const fieldViews = { text: TextFieldView, media: MediaFieldView } as const;
type TFieldViews = typeof fieldViews;
/** The contract of the Composer. */
type TFieldsComposerContract = TComposerContract<TFieldsComposerFeatures, TFieldViews>;

/** One entry per field of the domain, each with the `root` of its element. */
export class FieldsComposer extends Composer<TFieldsComposerContract> {
  get features() {
    return fieldsComposerFeatures;
  }
  get views() {
    return fieldViews;
  }
  resolve(
    context: TComposeContext<TFieldsComposerContract>
  ): TComposition<TFieldsComposerContract> {
    return context.query("fields:list", null).map((field) => ({
      view: field.type,
      key: field.id,
      params: { fieldId: field.id },
      root: `[data-field-id="${field.id}"]`
    }));
  }
}

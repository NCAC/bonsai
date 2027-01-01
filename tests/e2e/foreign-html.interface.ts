/**
 * Gate de l'ADR-46 — l'interface : des Views qui adoptent le HTML qu'un autre
 * serveur a rendu. Aucune n'a de `markup` : chacune déclare `uiElements.root`,
 * et le Composer désigne l'élément de chaque instance par son `root`.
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

// ─── Un champ texte adopté ──────────────────────────────────────────────────

const textFeatures = {
  fields: {
    feature: FieldsFeature,
    listens: ["changed"] as const,
    triggers: ["edit", "remove"] as const,
    queries: [] as const
  }
} satisfies TFeatureContract;
const textUi = {
  root: ui<HTMLElement>()(["click"]),
  input: ui<HTMLInputElement>()(["input"], { capture: ["value"] }),
  count: ui<HTMLElement>()([]),
  remove: ui<HTMLButtonElement>()(["click"])
} satisfies TUIContract;
type TTextContract = TViewContract<typeof textFeatures, typeof textUi, { fieldId: string }>;

export class TextFieldView extends View<TTextContract> implements TViewCallbacks<TTextContract> {
  get features() {
    return textFeatures;
  }
  get uiEvents() {
    return textUi;
  }
  // `root` : l'élément rendu par le serveur ; les autres clés sont cherchées dedans.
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

// ─── Un champ média adopté, sans interaction ───────────────────────────────

type TMediaContract = TViewContract<{}, {}, { fieldId: string }>;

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

// ─── Le Composer : un élément par champ ─────────────────────────────────────

const fieldsComposerFeatures = {
  fields: { feature: FieldsFeature, listens: ["removed"], queries: ["list"] }
} as const;
const fieldViews = { text: TextFieldView, media: MediaFieldView } as const;
type TFieldsComposerContract = TComposerContract<typeof fieldsComposerFeatures, typeof fieldViews>;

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

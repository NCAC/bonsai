/**
 * Type tests — the root of a View rendered by another server (ADR-46)
 *
 * `root` is a reserved, optional key of `uiElements`; a composition entry may
 * give a `root` only to a View whose `uiElements` declare it.
 *
 * @jest-environment node
 */

import {
  Composer,
  type TComposeContext,
  type TComposerContract,
  type TComposition
} from "@bonsai/composer";
import { type TUIContract, type TUIElements, type TViewContract, ui, View } from "@bonsai/view";
import { describe, it } from "@jest/globals";

const fieldUi = { input: ui<HTMLInputElement>()([]) } satisfies TUIContract;
type TFieldUi = typeof fieldUi;
type TFieldContract = TViewContract<{}, TFieldUi, { readonly fieldId: string }>;

class AdoptedField extends View<TFieldContract> {
  get features() {
    return {};
  }
  get uiEvents() {
    return fieldUi;
  }
  get uiElements() {
    return { root: ".Field", input: ".Field-input" };
  }
}

class CreatedField extends View<TFieldContract> {
  get features() {
    return {};
  }
  get uiEvents() {
    return fieldUi;
  }
  get uiElements() {
    return { input: ".Field-input" };
  }
  override get markup() {
    return `<input class="Field-input">`;
  }
}

const views = { adopted: AdoptedField, created: CreatedField } as const;
type TViews = typeof views;
type TContract = TComposerContract<{}, TViews>;

describe("ADR-46 — root, types", () => {
  it("root is optional in uiElements, even when it is a UI key", () => {
    const withRootKey = { root: ui<HTMLElement>()(["click"]), input: ui<HTMLInputElement>()([]) };
    type TWithRootKey = typeof withRootKey;
    const without: TUIElements<TWithRootKey> = { input: ".Field-input" };
    const withSelector: TUIElements<TWithRootKey> = { root: ".Field", input: ".Field-input" };
    // @ts-expect-error — every other key still needs its selector
    const missing: TUIElements<TWithRootKey> = { root: ".Field" };
    void [without, withSelector, missing];
  });

  it("an entry gives a root to a View that declares one, and to no other", () => {
    class Fields extends Composer<TContract> {
      get features() {
        return {};
      }
      get views() {
        return views;
      }
      resolve(_context: TComposeContext<TContract>): TComposition<TContract> {
        return [
          { view: "adopted", key: "a", params: { fieldId: "a" }, root: "[data-field-id='a']" },
          { view: "adopted", key: "b", params: { fieldId: "b" } },
          // @ts-expect-error — CreatedField writes its markup: it adopts no element
          { view: "created", key: "c", params: { fieldId: "c" }, root: "[data-field-id='c']" }
        ];
      }
    }
    void Fields;
  });
});

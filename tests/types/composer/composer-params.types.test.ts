/**
 * Type tests — creation params of a composed View are typed by its contract
 * (strate 1d, ADR-18, A3.d)
 *
 * The third parameter of `TViewContract` declares what the View expects; the
 * Composer must give exactly that, and the View reads it typed, in a handler
 * and in the `params` of a template binding.
 *
 * @jest-environment node
 */

import {
  Composer,
  type TComposeContext,
  type TComposerContract,
  type TComposition
} from "@bonsai/composer";
import type { TFeatureContract } from "@bonsai/feature";
import { type TChannelToken } from "@bonsai/kernel";
import {
  bind,
  type TProjectionTemplate,
  type TUIContract,
  type TViewContract,
  type TViewParamsOf,
  ui,
  View
} from "@bonsai/view";
import { describe, it } from "@jest/globals";

type TCatalogChannel = {
  readonly commands: Record<string, never>;
  readonly events: { productsChanged: null };
  readonly queries: {
    ids: { params: null; result: readonly string[] };
    name: { params: { id: string }; result: string };
  };
};
class CatalogFeature {
  static readonly channel: TChannelToken<TCatalogChannel, "catalog"> = { namespace: "catalog" };
}
const features = {
  catalog: {
    feature: CatalogFeature,
    listens: ["productsChanged"] as const,
    triggers: [] as const,
    queries: ["ids", "name"] as const
  }
} satisfies TFeatureContract;
type TFeatures = typeof features;
const uiEvents = { name: ui<HTMLElement>()([]) } satisfies TUIContract;
type TUiEvents = typeof uiEvents;

type TProductContract = TViewContract<
  TFeatures,
  TUiEvents,
  { readonly productId: string }
>;
type TFilterContract = TViewContract<
  TFeatures,
  TUiEvents,
  { readonly query?: string }
>;
type TEmptyContract = TViewContract<TFeatures, TUiEvents>;

declare const NameTemplate: TProjectionTemplate<string>;

class ProductView extends View<TProductContract> {
  get features() {
    return features;
  }
  get uiEvents() {
    return uiEvents;
  }
  get uiElements() {
    return { name: ".name" };
  }
  get markup() {
    return `<span class="name"></span>`;
  }
  override get templates() {
    return {
      name: bind<TProductContract>()({
        template: NameTemplate,
        query: "catalog:name",
        params: (item) => ({ id: item.productId }), // p is typed by the contract
        on: ["catalog:productsChanged"]
      })
    };
  }
  read(): string {
    const id: string = this.params.productId;
    // @ts-expect-error — not declared by the contract
    void this.params.other;
    return id;
  }
}
type TProductViewClass = typeof ProductView;
class FilterView extends View<TFilterContract> {
  get features() {
    return features;
  }
  get uiEvents() {
    return uiEvents;
  }
  get uiElements() {
    return { name: ".name" };
  }
  get markup() {
    return `<span class="name"></span>`;
  }
}
class EmptyView extends View<TEmptyContract> {
  get features() {
    return features;
  }
  get uiEvents() {
    return uiEvents;
  }
  get uiElements() {
    return { name: ".name" };
  }
  get markup() {
    return `<span class="name"></span>`;
  }
}

const views = { product: ProductView, filter: FilterView, empty: EmptyView };
type TSlotContract = TComposerContract<
  {
    catalog: {
      feature: typeof CatalogFeature;
      listens: readonly ["productsChanged"];
      queries: readonly ["ids"];
    };
  },
  typeof views
>;

// The params of a View class are those of its contract.
const _productParams: TViewParamsOf<TProductViewClass> = { productId: "p" };

class _Composer extends Composer<TSlotContract> {
  get features() {
    return {
      catalog: {
        feature: CatalogFeature,
        listens: ["productsChanged"] as const,
        queries: ["ids"] as const
      }
    };
  }
  get views() {
    return views;
  }
  resolve(context: TComposeContext<TSlotContract>): TComposition<TSlotContract> {
    return [
      ...context.query("catalog:ids", null).map((id) => ({
        view: "product" as const,
        key: id,
        params: { productId: id }
      })),
      { view: "filter", key: "f" }, // nothing required: params may be omitted
      { view: "filter", key: "g", params: { query: "a" } },
      { view: "empty", key: "e" }
    ];
  }
}

// @ts-expect-error — the params of ProductView are required
const _missing: TComposition<TSlotContract> = [{ view: "product", key: "p" }];
const _unknown: TComposition<TSlotContract> = [{
  view: "product",
  key: "p",
  // @ts-expect-error — unknown property
  params: { productID: "p" }
}];
const _wrong: TComposition<TSlotContract> = [{
  view: "product",
  key: "p",
  // @ts-expect-error — wrong type
  params: { productId: 42 }
}];
// @ts-expect-error — EmptyView declares no params
const _none: TComposition<TSlotContract> = [{ view: "empty", key: "e", params: { x: 1 } }];

describe("Composition params typed by the View's contract (ADR-18)", () => {
  it("compiles (see the @ts-expect-error directives)", () => undefined);
});

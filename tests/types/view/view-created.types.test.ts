/**
 * Type tests — `onCreated` (ADR-47): optional, typed by the contract, with the
 * context of an Event: `query`, no `trigger` (D18).
 *
 * @jest-environment node
 */

import {
  type TCreatedContext,
  type TUIContract,
  type TViewCallbacks,
  type TViewContract,
  ui,
  View
} from "@bonsai/view";
import { describe, it } from "@jest/globals";
import { CartFeature } from "./view-contract.fixtures";

const features = {
  cart: { feature: CartFeature, listens: [], triggers: ["addItem"], queries: ["count"] }
} as const;
type TFeatures = typeof features;
const cartUi = { count: ui<HTMLElement>()([]) } satisfies TUIContract;
type TCartUi = typeof cartUi;
type TContract = TViewContract<TFeatures, TCartUi>;

describe("ADR-47 — onCreated, types", () => {
  it("is optional in TViewCallbacks", () => {
    class Without extends View<TContract> implements TViewCallbacks<TContract> {
      get features() {
        return features;
      }
      get uiEvents() {
        return cartUi;
      }
      get uiElements() {
        return { count: ".count" };
      }
    }
    void Without;
  });

  it("offers query, and no trigger: a creation is not a fact of the user", () => {
    const created = (context: TCreatedContext<TContract>): void => {
      void context.query;
      // @ts-expect-error — D18: no Command from a creation
      void context.trigger;
    };
    void created;
  });

  it("a wrong signature is refused by the implements clause", () => {
    class Wrong extends View<TContract> implements TViewCallbacks<TContract> {
      get features() {
        return features;
      }
      get uiEvents() {
        return cartUi;
      }
      get uiElements() {
        return { count: ".count" };
      }
      // @ts-expect-error — onCreated receives its context, not a payload
      onCreated(payload: { count: number }): void {
        void payload;
      }
    }
    void Wrong;
  });
});

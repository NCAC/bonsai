/** The Composer of the steps: the current step, the confirmation, or the empty cart notice. */
import {
  Composer,
  type TComposeContext,
  type TComposerContract,
  type TComposition
} from "@bonsai/core";
import { CartFeature } from "../../cart/cart.feature.class";
import { CheckoutFeature } from "../checkout.feature.class";
import { ConfirmationView } from "../steps/checkout.confirmation-view.class";
import { EmptyCartView } from "../steps/checkout.empty-cart-view.class";
import { PaymentStepView } from "../steps/checkout.payment-view.class";
import { ShippingStepView } from "../steps/checkout.shipping-view.class";

// ─── 1. Features: what decides the step shown ──────────────────────────────

/** The step of the checkout, and whether the cart holds anything: each change composes again. */
const stepsFeatures = {
  checkout: {
    feature: CheckoutFeature,
    listens: ["stepChanged"] as const,
    queries: ["step"] as const
  },
  cart: { feature: CartFeature, listens: ["changed"] as const, queries: ["summary"] as const }
};
type TStepsFeatures = typeof stepsFeatures;

// ─── 2. Views of the catalogue ─────────────────────────────────────────────

/** One View per step, and the notice shown instead of the steps when the cart is empty. */
const stepsViews = {
  shipping: ShippingStepView,
  payment: PaymentStepView,
  confirmation: ConfirmationView,
  empty: EmptyCartView
};
type TStepsViews = typeof stepsViews;

// ─── 3. Contract ───────────────────────────────────────────────────────────

type TStepsContract = TComposerContract<TStepsFeatures, TStepsViews>;

// ─── 4. The Composer ───────────────────────────────────────────────────────

/** The confirmation first, since a placed order has emptied the cart; then the empty cart. */
export class CheckoutStepsComposer extends Composer<TStepsContract> {
  // Declarations
  get features() {
    return stepsFeatures;
  }
  get views() {
    return stepsViews;
  }

  // Composition
  resolve(context: TComposeContext<TStepsContract>): TComposition<TStepsContract> {
    const step = context.query("checkout:step", null);
    if (step === "done") return [{ view: "confirmation", key: "confirmation" }];
    if (context.query("cart:summary", null).count === 0) return [{ view: "empty", key: "empty" }];
    return [{ view: step, key: step }];
  }
}

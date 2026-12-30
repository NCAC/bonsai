/** Le Composer des étapes : l'étape courante, la confirmation, ou l'avis d'un panier vide. */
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

const stepsFeatures = {
  checkout: {
    feature: CheckoutFeature,
    listens: ["stepChanged"] as const,
    queries: ["step"] as const
  },
  cart: { feature: CartFeature, listens: ["changed"] as const, queries: ["summary"] as const }
};
const stepsViews = {
  shipping: ShippingStepView,
  payment: PaymentStepView,
  confirmation: ConfirmationView,
  empty: EmptyCartView
};
type TStepsContract = TComposerContract<typeof stepsFeatures, typeof stepsViews>;

export class CheckoutStepsComposer extends Composer<TStepsContract> {
  get features() {
    return stepsFeatures;
  }
  get views() {
    return stepsViews;
  }
  resolve(context: TComposeContext<TStepsContract>): TComposition<TStepsContract> {
    const step = context.query("checkout:step", null);
    if (step === "done") return [{ view: "confirmation", key: "confirmation" }];
    if (context.query("cart:summary", null).count === 0) return [{ view: "empty", key: "empty" }];
    return [{ view: step, key: step }];
  }
}

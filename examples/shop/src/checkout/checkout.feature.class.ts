/**
 * The checkout, in three steps: shipping, payment, confirmation. What is typed
 * lives in the Views; only a validated step crosses the boundary and enters the
 * Entity (forms guide, pattern D). Placing the order emits `orderPlaced`: the
 * cart and the account react to it (D17).
 */
import {
  Feature,
  type TFeatureCallbacks,
  type TFeatureContext,
  type TFeatureDependencies
} from "@bonsai/core";
import { accountChannel } from "../account/account.constants";
import { cartChannel } from "../cart/cart.constants";
import { isCardNumber } from "./checkout.card-number";
import { checkoutChannel } from "./checkout.constants";
import { CheckoutEntity } from "./checkout.entity.class";
import type { TCheckoutChannel, TOrder, TPayment, TShipping, TStep } from "./checkout.types";

// ─── 1. Dependencies ───────────────────────────────────────────────────────

/** The cart, for the summary of the order; the account, to number the order. */
const checkoutDependencies = {
  queries: [cartChannel, accountChannel]
} as const satisfies TFeatureDependencies;
type TCheckoutDependencies = typeof checkoutDependencies;

// ─── 2. Context ────────────────────────────────────────────────────────────

/** What the handlers receive: queries, mutations and emissions typed by the contract. */
type TCheckoutContext = TFeatureContext<TCheckoutChannel, CheckoutEntity, TCheckoutDependencies>;

// ─── 3. The Feature ────────────────────────────────────────────────────────

/** Moves from step to step; each Command checks its own input before changing anything. */
export class CheckoutFeature
  extends Feature<CheckoutEntity, TCheckoutChannel, "checkout", TCheckoutDependencies>
  implements TFeatureCallbacks<TCheckoutChannel, CheckoutEntity, TCheckoutDependencies>
{
  // Declarations
  static readonly channel = checkoutChannel;
  get dependencies() {
    return checkoutDependencies;
  }
  protected get Entity() {
    return CheckoutEntity;
  }

  // Commands
  onSubmitShippingCommand(shipping: TShipping, context: TCheckoutContext): void {
    if (shipping.name === "" || shipping.address === "" || shipping.city === "") return;
    context.mutate("checkout:ship", (draft) => {
      draft.shipping = { ...shipping };
      draft.step = "payment";
    });
    context.emit("stepChanged", { step: "payment" });
  }

  onSubmitPaymentCommand(payment: TPayment, context: TCheckoutContext): void {
    const { shipping } = this.entity.state;
    const summary = context.query(
      cartChannel,
      "summary",
      null
    );
    if (shipping === null || summary.count === 0 || !isCardNumber(payment.card)) return;
    const previous = context.query(
      accountChannel,
      "orders",
      null
    );
    const order: TOrder = {
      id: `CMD-${String(previous.length + 1).padStart(4, "0")}`,
      total: summary.total,
      items: summary.count,
      city: shipping.city
    };
    context.mutate("checkout:place", (draft) => {
      draft.order = order;
      draft.step = "done";
    });
    context.emit("orderPlaced", { order });
    context.emit("stepChanged", { step: "done" });
  }

  onBackCommand(_payload: null, context: TCheckoutContext): void {
    if (this.entity.state.step !== "payment") return;
    context.mutate("checkout:back", (draft) => {
      draft.step = "shipping";
    });
    context.emit("stepChanged", { step: "shipping" });
  }

  onRestartCommand(_payload: null, context: TCheckoutContext): void {
    context.mutate("checkout:restart", (draft) => {
      draft.step = "shipping";
      draft.shipping = null;
      draft.order = null;
    });
    context.emit("stepChanged", { step: "shipping" });
  }

  // Queries
  onStepQuery(): TStep {
    return this.entity.state.step;
  }
  onOrderQuery(): TOrder | null {
    return this.entity.state.order;
  }
}

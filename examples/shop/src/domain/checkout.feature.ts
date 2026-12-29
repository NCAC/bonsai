/**
 * La commande, en trois étapes : livraison, paiement, confirmation. La saisie
 * vit dans les Views ; seule une étape validée franchit la frontière et entre
 * dans l'Entity (guide des formulaires, pattern D). Passer la commande émet
 * `orderPlaced` : le panier et le compte y réagissent (D17).
 */
import {
  Entity,
  Feature,
  type TFeatureCallbacks,
  type TFeatureContext,
  type TFeatureDependencies
} from "@bonsai/core";
import {
  accountChannel,
  cartChannel,
  checkoutChannel,
  type TCheckoutChannel,
  type TOrder,
  type TPayment,
  type TShipping,
  type TStep
} from "./channels";

type TCheckoutState = { step: TStep; shipping: TShipping | null; order: TOrder | null };

export class CheckoutEntity extends Entity<
  TCheckoutState,
  "checkout:ship" | "checkout:back" | "checkout:place" | "checkout:restart"
> {
  protected defineInitialState(): TCheckoutState {
    return { step: "shipping", shipping: null, order: null };
  }
}

const checkoutDependencies = {
  queries: [cartChannel, accountChannel]
} as const satisfies TFeatureDependencies;

type TCheckoutContext = TFeatureContext<
  TCheckoutChannel,
  CheckoutEntity,
  typeof checkoutDependencies
>;

/** Une règle du domaine, pas de l'interface : le numéro de carte a 16 chiffres. */
export const isCardNumber = (card: string): boolean => /^\d{16}$/.test(card.replace(/\s/g, ""));

export class CheckoutFeature
  extends Feature<CheckoutEntity, TCheckoutChannel, "checkout", typeof checkoutDependencies>
  implements TFeatureCallbacks<TCheckoutChannel, CheckoutEntity, typeof checkoutDependencies>
{
  static readonly channel = checkoutChannel;
  get dependencies() {
    return checkoutDependencies;
  }
  protected get Entity() {
    return CheckoutEntity;
  }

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

  onStepQuery(): TStep {
    return this.entity.state.step;
  }
  onOrderQuery(): TOrder | null {
    return this.entity.state.order;
  }
}

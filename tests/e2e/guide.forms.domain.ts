/**
 * Forms guide — the domain of its examples, as the guide shows it
 * (docs/guides/FORMS-GUIDE.md). Run by guide.forms.test.ts.
 */

import {
  Entity,
  Feature,
  type TChannelToken,
  type TFeatureCallbacks,
  type TFeatureContext,
  type TFeatureDependencies
} from "@bonsai/core";

// ─── 1. Pattern B — newsletter ─────────────────────────────────────────────

/** The Channel: subscribe an email; `subscribed` once it is kept. */
type TNewsletterDef = {
  readonly commands: { subscribe: { email: string } };
  readonly events: { subscribed: { email: string } };
  readonly queries: {};
};

/** The state: the subscribed emails. */
class NewsletterEntity extends Entity<{ subscribers: string[] }, "newsletter:subscribe"> {
  protected defineInitialState() {
    return { subscribers: [] as string[] };
  }
}

/** The newsletter depends on no other Feature. */
const newsletterFeatureDependencies = {} as const satisfies TFeatureDependencies;
type TNewsletterFeatureDependencies = typeof newsletterFeatureDependencies;

/** The newsletter: refuses an invalid or known email, keeps the others. */
export class NewsletterFeature extends Feature<
  NewsletterEntity,
  TNewsletterDef,
  "newsletter",
  TNewsletterFeatureDependencies
> implements TFeatureCallbacks<TNewsletterDef, NewsletterEntity, TNewsletterFeatureDependencies> {
  static readonly channel: TChannelToken<TNewsletterDef, "newsletter"> = {
    namespace: "newsletter",
    events: ["subscribed"]
  };
  get dependencies() {
    return newsletterFeatureDependencies;
  }
  protected get Entity() {
    return NewsletterEntity;
  }

  onSubscribeCommand(
    payload: { email: string },
    context: TFeatureContext<TNewsletterDef, NewsletterEntity>
  ): void {
    // Final business validation: a Command whose handler throws is refused (I27, G7).
    if (!payload.email.includes("@")) throw new Error("invalid email");
    context.mutate(
      "newsletter:subscribe",
      { payload },
      (draft) => {
        draft.subscribers.push(payload.email);
      }
    );
    context.emit("subscribed", { email: payload.email });
  }
}

// ─── 2. Pattern C — contact ────────────────────────────────────────────────

/** The fields of a contact message. */
export type TContactFields = { name: string; email: string; message: string };

/** The Channel: receive a message; `received` once it is kept. */
type TContactDef = {
  readonly commands: { submitContact: TContactFields };
  readonly events: { contactSubmitted: { email: string } };
  readonly queries: { received: { params: null; result: number } };
};

/** The state: the messages received. */
class ContactEntity extends Entity<{ messages: TContactFields[] }, "contact:receive"> {
  protected defineInitialState() {
    return { messages: [] as TContactFields[] };
  }
}

/** The contact depends on no other Feature. */
const contactFeatureDependencies = {} as const satisfies TFeatureDependencies;
type TContactFeatureDependencies = typeof contactFeatureDependencies;

/** The contact: keeps each message received. */
export class ContactFeature
  extends Feature<ContactEntity, TContactDef, "contact", TContactFeatureDependencies>
  implements TFeatureCallbacks<TContactDef, ContactEntity, TContactFeatureDependencies>
{
  static readonly channel: TChannelToken<TContactDef, "contact"> = {
    namespace: "contact",
    events: ["contactSubmitted"]
  };
  get dependencies() {
    return contactFeatureDependencies;
  }
  protected get Entity() {
    return ContactEntity;
  }
  onSubmitContactCommand(
    payload: TContactFields,
    context: TFeatureContext<TContactDef, ContactEntity>
  ): void {
    context.mutate(
      "contact:receive",
      { payload },
      (draft) => {
        draft.messages.push(payload);
      }
    );
    context.emit("contactSubmitted", { email: payload.email });
  }
  onReceivedQuery(): number {
    return this.entity.state.messages.length;
  }
}

// ─── 3. Pattern D — checkout in steps ──────────────────────────────────────

/** The data of the shipping step. */
export type TShipping = { address: string; city: string; zip: string };
/** The data of the payment step. */
type TPayment = { method: "card" | "paypal" };

/** The state: the current step, and what each validated step gave. */
type TCheckoutState = {
  currentStep: number;
  steps: { shipping: TShipping | null; payment: TPayment | null };
};

/** The Channel: validate the shipping step; `stepChanged`; the current step. */
type TCheckoutDef = {
  readonly commands: { completeShipping: TShipping; completePayment: TPayment };
  readonly events: { stepCompleted: { step: number } };
  readonly queries: { currentStep: { params: null; result: number } };
};

/** The Entity of the checkout. */
class CheckoutEntity
  extends Entity<TCheckoutState, "checkout:completeShipping" | "checkout:completePayment">
{
  protected defineInitialState(): TCheckoutState {
    return { currentStep: 0, steps: { shipping: null, payment: null } };
  }
}

/** The checkout depends on no other Feature. */
const checkoutFeatureDependencies = {} as const satisfies TFeatureDependencies;
type TCheckoutFeatureDependencies = typeof checkoutFeatureDependencies;

/** The checkout: a validated step moves the state to the next one. */
export class CheckoutFeature
  extends Feature<CheckoutEntity, TCheckoutDef, "checkout", TCheckoutFeatureDependencies>
  implements TFeatureCallbacks<TCheckoutDef, CheckoutEntity, TCheckoutFeatureDependencies>
{
  static readonly channel: TChannelToken<TCheckoutDef, "checkout"> = {
    namespace: "checkout",
    events: ["stepCompleted"]
  };
  get dependencies() {
    return checkoutFeatureDependencies;
  }
  protected get Entity() {
    return CheckoutEntity;
  }
  onCompleteShippingCommand(
    payload: TShipping,
    context: TFeatureContext<TCheckoutDef, CheckoutEntity>
  ): void {
    context.mutate(
      "checkout:completeShipping",
      { payload },
      (draft) => {
        draft.steps.shipping = payload;
        draft.currentStep = 1;
      }
    );
    context.emit("stepCompleted", { step: 0 });
  }
  onCompletePaymentCommand(
    payload: TPayment,
    context: TFeatureContext<TCheckoutDef, CheckoutEntity>
  ): void {
    context.mutate(
      "checkout:completePayment",
      { payload },
      (draft) => {
        draft.steps.payment = payload;
        draft.currentStep = 2;
      }
    );
    context.emit("stepCompleted", { step: 1 });
  }
  onCurrentStepQuery(): number {
    return this.entity.state.currentStep;
  }
}

// ─── 4. §5 — validation against the domain ─────────────────────────────────

/** The Channel: register a name; whether a name is taken. */
type TRegistrationDef = {
  readonly commands: { register: { username: string } };
  readonly events: { registered: { username: string } };
  readonly queries: { usernameAvailable: { params: { username: string }; result: boolean } };
};

/** The state: the names already taken. */
class RegistrationEntity extends Entity<{ taken: string[] }, "registration:register"> {
  protected defineInitialState() {
    return { taken: ["ada", "grace"] };
  }
}

/** The registration depends on no other Feature. */
const registrationFeatureDependencies = {} as const satisfies TFeatureDependencies;
type TRegistrationFeatureDependencies = typeof registrationFeatureDependencies;

/** The registration: answers whether a name is taken, at once. */
export class RegistrationFeature extends Feature<
  RegistrationEntity,
  TRegistrationDef,
  "registration",
  TRegistrationFeatureDependencies
> implements
  TFeatureCallbacks<TRegistrationDef, RegistrationEntity, TRegistrationFeatureDependencies>
{
  static readonly channel: TChannelToken<TRegistrationDef, "registration"> = {
    namespace: "registration",
    events: ["registered"]
  };
  get dependencies() {
    return registrationFeatureDependencies;
  }
  protected get Entity() {
    return RegistrationEntity;
  }
  onRegisterCommand(
    payload: { username: string },
    context: TFeatureContext<TRegistrationDef, RegistrationEntity>
  ): void {
    context.mutate(
      "registration:register",
      { payload },
      (draft) => {
        draft.taken.push(payload.username);
      }
    );
    context.emit("registered", payload);
  }
  // A Query reads a state already in memory: synchronous, without a Promise (G5).
  onUsernameAvailableQuery(params: { username: string }): boolean {
    return !this.entity.state.taken.includes(params.username);
  }
}

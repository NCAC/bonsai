/**
 * Guide des formulaires — le domaine de ses exemples, tel que le guide le
 * montre (docs/guides/FORMS-GUIDE.md). Exécuté par guide.forms.test.ts.
 */

import {
  Entity,
  Feature,
  type TChannelToken,
  type TFeatureCallbacks,
  type TFeatureContext,
  type TFeatureDependencies
} from "@bonsai/core";

// ─── Pattern B — newsletter ─────────────────────────────────────────────────

type TNewsletterDef = {
  readonly commands: { subscribe: { email: string } };
  readonly events: { subscribed: { email: string } };
  readonly queries: {};
};

class NewsletterEntity extends Entity<{ subscribers: string[] }, "newsletter:subscribe"> {
  protected defineInitialState() {
    return { subscribers: [] as string[] };
  }
}

const newsletterFeatureDependencies = {} as const satisfies TFeatureDependencies;

export class NewsletterFeature extends Feature<
  NewsletterEntity,
  TNewsletterDef,
  "newsletter",
  typeof newsletterFeatureDependencies
> implements
  TFeatureCallbacks<TNewsletterDef, NewsletterEntity, typeof newsletterFeatureDependencies>
{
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
    // Validation métier définitive : une Command dont le handler lève est refusée (I27, G7).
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

// ─── Pattern C — contact ────────────────────────────────────────────────────

export type TContactFields = { name: string; email: string; message: string };

type TContactDef = {
  readonly commands: { submitContact: TContactFields };
  readonly events: { contactSubmitted: { email: string } };
  readonly queries: { received: { params: null; result: number } };
};

class ContactEntity extends Entity<{ messages: TContactFields[] }, "contact:receive"> {
  protected defineInitialState() {
    return { messages: [] as TContactFields[] };
  }
}

const contactFeatureDependencies = {} as const satisfies TFeatureDependencies;

export class ContactFeature
  extends Feature<ContactEntity, TContactDef, "contact", typeof contactFeatureDependencies>
  implements TFeatureCallbacks<TContactDef, ContactEntity, typeof contactFeatureDependencies>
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

// ─── Pattern D — checkout en étapes ─────────────────────────────────────────

export type TShipping = { address: string; city: string; zip: string };
type TPayment = { method: "card" | "paypal" };

type TCheckoutState = {
  currentStep: number;
  steps: { shipping: TShipping | null; payment: TPayment | null };
};

type TCheckoutDef = {
  readonly commands: { completeShipping: TShipping; completePayment: TPayment };
  readonly events: { stepCompleted: { step: number } };
  readonly queries: { currentStep: { params: null; result: number } };
};

class CheckoutEntity
  extends Entity<TCheckoutState, "checkout:completeShipping" | "checkout:completePayment">
{
  protected defineInitialState(): TCheckoutState {
    return { currentStep: 0, steps: { shipping: null, payment: null } };
  }
}

const checkoutFeatureDependencies = {} as const satisfies TFeatureDependencies;

export class CheckoutFeature
  extends Feature<CheckoutEntity, TCheckoutDef, "checkout", typeof checkoutFeatureDependencies>
  implements TFeatureCallbacks<TCheckoutDef, CheckoutEntity, typeof checkoutFeatureDependencies>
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

// ─── §5 — validation contre le domaine ──────────────────────────────────────

type TRegistrationDef = {
  readonly commands: { register: { username: string } };
  readonly events: { registered: { username: string } };
  readonly queries: { usernameAvailable: { params: { username: string }; result: boolean } };
};

class RegistrationEntity extends Entity<{ taken: string[] }, "registration:register"> {
  protected defineInitialState() {
    return { taken: ["ada", "grace"] };
  }
}

const registrationFeatureDependencies = {} as const satisfies TFeatureDependencies;

export class RegistrationFeature extends Feature<
  RegistrationEntity,
  TRegistrationDef,
  "registration",
  typeof registrationFeatureDependencies
> implements
  TFeatureCallbacks<TRegistrationDef, RegistrationEntity, typeof registrationFeatureDependencies>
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
  // Une Query lit un état déjà en mémoire : synchrone, sans Promise (G5).
  onUsernameAvailableQuery(params: { username: string }): boolean {
    return !this.entity.state.taken.includes(params.username);
  }
}

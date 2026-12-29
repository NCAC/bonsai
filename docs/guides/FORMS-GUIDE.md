# Guide Pratique — Formulaires dans Bonsai

> **Comment gérer la saisie, la validation et la soumission de formulaires
> dans l'architecture Bonsai : 3 patterns + 1 complément combinable, 1 arbre de décision.**

> 🟢 **Guide exécutable, aligné sur l'API livrée (29 décembre 2026).** Chaque exemple
> est extrait tel quel de la gate `tests/e2e/guide.forms.*.ts`, qui le fait tourner dans
> une Application réelle : état de saisie local ([ADR-17](../adr/ADR-17-local-state.md)),
> valeur capturée avec le fait ([ADR-44](../adr/ADR-44-capture-des-saisies.md)), Behavior
> réutilisable ([ADR-21](../adr/ADR-21-behavior-reutilisation.md)), annulation déclarée
> de l'action par défaut (D20). Les exemples s'importent de `@bonsai/core`.
> En cas d'écart, la [théorie](../theorie.md) prévaut ([règle de confiance](../README.md#règle-de-confiance-et-dalignement)).

---

| Champ | Valeur |
| ----- | ------- |
| **ADR source** | [ADR-25 — Formulaires](../adr/ADR-25-formulaires.md) |
| **Pré-requis** | [ADR-10](../adr/ADR-10-entity-mutation.md) (mutate), [ADR-17](../adr/ADR-17-local-state.md) (localState), [ADR-44](../adr/ADR-44-capture-des-saisies.md) (capture des saisies), [behavior.md](../spec/4-couche-concrete/behavior.md) (Behavior) |
| **Exécuté par** | `tests/e2e/guide.forms.test.ts` |
| **Créé le** | 2026-04-01 |
| **Mis à jour** | 2026-12-29 (exemples exécutables) |

Chaque scénario porte la lettre du pattern d'ADR-25 dont il découle : **B** =
localState (cas simple), **C** = Behavior réutilisable, **D** = Entity + localState par
étape. Il n'y a pas de pattern A : le formulaire entièrement piloté par une
Entity est rejeté par ADR-25. La **validation contre le domaine** (§5) est un complément
combinable avec B, C ou D, sans lettre.

---

## TL;DR

| Situation | Pattern (ADR-25) | Où vit l'état de saisie |
| --- | --- | --- |
| Formulaire simple (contact, login, newsletter) | **B** — localState dans la View | View (`context.updateLocal`) |
| Formulaire réutilisable (adresse sur 3 pages) | **C** — Behavior | Behavior (sa partie de l'état local) |
| Wizard multi-step (checkout) | **D** — Entity + localState par étape | View (saisie) + Entity (étapes validées) |
| Validation contre le domaine (unicité, référence connue) | _(complément)_ Query synchrone dans le handler de saisie | Feature (état en mémoire) |

> **Règle fondamentale** : l'état de saisie (valeurs, erreurs) est de l'**état de
> présentation transitoire** (I30, I42). La valeur d'un champ arrive **avec le fait**
> (`capture: ["value"]`, `fact.value`), jamais relue dans le DOM (C.5, I39). Seule la
> **soumission finale** produit une Command qui franchit la frontière View → Feature,
> depuis le handler d'un fait du DOM (D18).

---

## Table des matières

1. [Arbre de décision](#1-arbre-de-décision)
2. [Pattern B — Formulaire simple (localState)](#2-pattern-b--formulaire-simple-localstate)
3. [Pattern C — Formulaire réutilisable (Behavior)](#3-pattern-c--formulaire-réutilisable-behavior)
4. [Pattern D — Wizard multi-step (Entity + localState)](#4-pattern-d--wizard-multi-step-entity--localstate)
5. [Validation contre le domaine — complément combinable](#5-validation-contre-le-domaine--complément-combinable)
6. [Anti-patterns](#6-anti-patterns)
7. [Checklist formulaire](#7-checklist-formulaire)

---

## 1. Arbre de décision

```text
Le formulaire est-il réutilisé sur plusieurs pages ?
├── OUI → Pattern C (Behavior)
└── NON
    └── L'état de saisie a-t-il une valeur métier persistante ?
        ├── OUI → Pattern D (Entity + localState par étape)
        │         Exemples : wizard checkout, éditeur de document
        └── NON
            └── Faut-il valider contre l'état du domaine (unicité, référence) ?
                ├── OUI → Pattern B + Query synchrone (§5)
                └── NON → Pattern B (localState simple)
```

---

## 2. Pattern B — Formulaire simple (localState)

> **Quand** : formulaire de contact, login, newsletter, feedback — affiché une seule fois, pas de réutilisation.

### Étape 1 — Channel et Feature

Le Channel est **minimal** : seule la soumission est une Command. Aucun message pour la saisie en cours.

```typescript
import {
  Entity,
  Feature,
  type TChannelToken,
  type TFeatureCallbacks,
  type TFeatureContext,
  type TFeatureDependencies
} from "@bonsai/core";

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
    context.mutate("newsletter:subscribe", { payload }, (draft) => {
      draft.subscribers.push(payload.email);
    });
    context.emit("subscribed", { email: payload.email });
  }
}
```

### Étape 2 — View : la saisie dans l'état local

La clé du champ **capture sa valeur** : le fait porte `fact.value`, typé `string`. L'état
local (`TViewContract<…, {}, TLocal>`, `get localState()`) garde la saisie et l'erreur ;
`context.updateLocal()` le change dans l'unité du fait ; `onLocal{Clé}Updated` projette
une fois par clé changée, en fin de traitement.

```typescript
import {
  type TEventContext,
  type TFact,
  type TFactContext,
  type TFeatureContract,
  type TLocalUpdate,
  type TUIContract,
  type TUIElements,
  type TViewCallbacks,
  type TViewContract,
  ui,
  View
} from "@bonsai/core";

const newsletterViewFeatures = {
  newsletter: {
    feature: NewsletterFeature,
    listens: ["subscribed"] as const,
    triggers: ["subscribe"] as const,
    queries: [] as const
  }
} satisfies TFeatureContract;

const newsletterViewUiEvents = {
  emailInput: ui<HTMLInputElement>()(["input"], { capture: ["value"] }), // fact.value (ADR-44)
  form: ui<HTMLFormElement>()(["submit"], { cancelDefault: ["submit"] }), // D20
  errorMsg: ui<HTMLSpanElement>()([]),
  successMsg: ui<HTMLDivElement>()([])
} satisfies TUIContract;

const newsletterViewUiElements = {
  emailInput: "[data-ui='emailInput']",
  form: "[data-ui='form']",
  errorMsg: "[data-ui='errorMsg']",
  successMsg: "[data-ui='successMsg']"
} satisfies TUIElements<typeof newsletterViewUiEvents>;

type TNewsletterLocal = { email: string; error: string | null; isSubmitted: boolean };

type TNewsletterViewContract = TViewContract<
  typeof newsletterViewFeatures,
  typeof newsletterViewUiEvents,
  {}, // paramètres de création : aucun
  TNewsletterLocal // état local (ADR-17)
>;

export class NewsletterView extends View<TNewsletterViewContract>
  implements TViewCallbacks<TNewsletterViewContract>
{
  get features() {
    return newsletterViewFeatures;
  }
  get uiEvents() {
    return newsletterViewUiEvents;
  }
  get uiElements() {
    return newsletterViewUiElements;
  }
  get template() {
    return `<form data-ui="form"><input data-ui="emailInput"><span data-ui="errorMsg"></span>` +
      `<button>Subscribe</button></form><div data-ui="successMsg" style="display: none">Merci !</div>`;
  }
  override get localState(): TNewsletterLocal {
    return { email: "", error: null, isSubmitted: false };
  }

  onEmailInputInput(
    fact: TFact<never, "value">,
    context: TFactContext<TNewsletterViewContract>
  ): void {
    const email = fact.value; // capturée avec le fait, jamais relue dans le DOM (C.5, I39)
    context.updateLocal((draft) => {
      draft.email = email;
      draft.error = email.length > 0 && !email.includes("@") ? "Email invalide" : null;
    });
  }

  onFormSubmit(_fact: TFact, context: TFactContext<TNewsletterViewContract>): void {
    const { email } = context.local;
    if (!email.includes("@")) {
      context.updateLocal((draft) => {
        draft.error = "Email invalide";
      });
      return;
    }
    // Seule la soumission franchit la frontière, depuis le handler d'un fait (D18).
    context.trigger("newsletter:subscribe", { email });
  }

  // N1 : en fin de traitement, une fois par clé de l'état local qui a changé.
  onLocalErrorUpdated({ actual }: TLocalUpdate<string | null>): void {
    this.getUI("errorMsg").text(actual ?? "");
    this.getUI("emailInput").attribute("data-state", actual === null ? "valid" : "invalid");
  }

  onLocalIsSubmittedUpdated({ actual }: TLocalUpdate<boolean>): void {
    this.getUI("successMsg").visible(actual);
  }

  // Un handler d'Event projette et interroge ; il ne commande pas (D18).
  onNewsletterSubscribedEvent(
    _payload: { email: string },
    context: TEventContext<TNewsletterViewContract>
  ): void {
    context.updateLocal((draft) => {
      draft.isSubmitted = true;
    });
  }
}
```

### Points clés

- **Zéro round-trip** pour la saisie : `context.updateLocal()` reste dans l'unité du fait
- **La valeur vient du fait** : `capture: ["value"]` sur la clé, `fact.value` dans le handler (ADR-44) ; pas de `(e.target as HTMLInputElement).value`
- **L'état d'erreur est un `data-*`**, pas une classe (`is-invalid` est interdit, conventions DOM)
- **`visible()` projette `style.display`** : cacher un élément au départ par `style="display: none"`, jamais par l'attribut `hidden`, que `visible(true)` ne retire pas
- **Le Channel ne contient aucun message lié à la saisie**
- **L'action par défaut du `submit`** est annulée par déclaration (D20), jamais par le handler
- **Compile-time** : `implements TFeatureCallbacks<…>` et `implements TViewCallbacks<…>` imposent les handlers des événements déclarés

---

## 3. Pattern C — Formulaire réutilisable (Behavior)

> **Quand** : le même formulaire (adresse, identité, paiement) apparaît sur plusieurs pages.
>
> Un Behavior n'est pas un composant : il n'a ni existence, ni Channel, ni part propres,
> et ses traitements sont inclus dans l'unité de la View qui le porte.

Le Behavior encapsule les clés du formulaire, sa partie de l'état local, la validation et
ses projections. Il déclare ses propres Features et adresse lui-même la Command depuis le
fait de soumission (D18) : la View hôte n'a rien à relayer. Il est paramétré par des
**valeurs** (`with()`, lues par `this.params`), jamais par des fonctions (A3.d). La
validation est une fonction pure du module : un Behavior ne garde aucun champ propre
(I30, I42 ; un champ déclaré est refusé, `AD_HOC_FIELD`).

```typescript
export type TContactFields = { name: string; email: string; message: string };

type TContactDef = {
  readonly commands: { submitContact: TContactFields };
  readonly events: { contactSubmitted: { email: string } };
  readonly queries: { received: { params: null; result: number } };
};

// … ContactFeature : Command submitContact, Event contactSubmitted (voir la gate)

type TField = keyof TContactFields;
const FIELDS = ["name", "email", "message"] as const;

type TContactFormLocal = {
  values: TContactFields;
  errors: Record<TField, string | null>;
};

const contactFormFeatures = {
  contact: {
    feature: ContactFeature,
    listens: [] as const,
    triggers: ["submitContact"] as const,
    queries: [] as const
  }
} satisfies TFeatureContract;

const contactFormUi = {
  contactForm: ui<HTMLFormElement>()(["submit"], { cancelDefault: ["submit"] }),
  nameField: ui<HTMLInputElement>()(["input"], { capture: ["value"] }),
  emailField: ui<HTMLInputElement>()(["input"], { capture: ["value"] }),
  messageField: ui<HTMLTextAreaElement>()(["input"], { capture: ["value"] }),
  nameError: ui<HTMLElement>()([]),
  emailError: ui<HTMLElement>()([]),
  messageError: ui<HTMLElement>()([])
} satisfies TUIContract;

type TContactFormContract = TBehaviorContract<
  typeof contactFormFeatures,
  typeof contactFormUi,
  { minMessage: number }, // paramètres : des valeurs seulement (A3.d)
  TContactFormLocal // sa partie de l'état local de la View
>;

/** Validation pure : une fonction du module, pas un état du Behavior. */
function check(field: TField, value: string, minMessage: number): string | null {
  if (field === "name") return value.length < 2 ? "Nom trop court" : null;
  if (field === "email") return value.includes("@") ? null : "Email invalide";
  return value.length < minMessage ? "Message trop court" : null;
}

export class ContactFormBehavior extends Behavior<TContactFormContract>
  implements TBehaviorCallbacks<TContactFormContract>
{
  get features() {
    return contactFormFeatures;
  }
  get uiEvents() {
    return contactFormUi;
  }
  get uiElements() {
    return {
      contactForm: "[data-ui='contactForm']",
      nameField: "[data-ui='contactName']",
      emailField: "[data-ui='contactEmail']",
      messageField: "[data-ui='contactMessage']",
      nameError: "[data-ui='contactNameError']",
      emailError: "[data-ui='contactEmailError']",
      messageError: "[data-ui='contactMessageError']"
    } satisfies TUIElements<typeof contactFormUi>;
  }
  override get localState(): TContactFormLocal {
    return {
      values: { name: "", email: "", message: "" },
      errors: { name: null, email: null, message: null }
    };
  }

  #input(field: TField, value: string, context: TFactContext<TContactFormContract>): void {
    context.updateLocal((draft) => {
      draft.values[field] = value;
      draft.errors[field] = check(field, value, this.params.minMessage);
    });
  }
  onNameFieldInput(fact: TFact<never, "value">, context: TFactContext<TContactFormContract>): void {
    this.#input("name", fact.value, context);
  }
  onEmailFieldInput(
    fact: TFact<never, "value">,
    context: TFactContext<TContactFormContract>
  ): void {
    this.#input("email", fact.value, context);
  }
  onMessageFieldInput(
    fact: TFact<never, "value">,
    context: TFactContext<TContactFormContract>
  ): void {
    this.#input("message", fact.value, context);
  }

  onContactFormSubmit(_fact: TFact, context: TFactContext<TContactFormContract>): void {
    const { values } = context.local;
    const errors = Object.fromEntries(
      FIELDS.map((field) => [field, check(field, values[field], this.params.minMessage)])
    ) as Record<TField, string | null>;
    context.updateLocal((draft) => {
      draft.errors = errors;
    });
    // Le Behavior commande lui-même, depuis le fait de soumission (D18).
    if (FIELDS.every((field) => errors[field] === null)) {
      context.trigger("contact:submitContact", { ...values });
    }
  }

  onLocalErrorsUpdated({ actual }: TLocalUpdate<Readonly<Record<TField, string | null>>>): void {
    for (const field of FIELDS) this.getUI(`${field}Error`).text(actual[field] ?? "");
  }
}

const contactPageFeatures = {
  contact: {
    feature: ContactFeature,
    listens: ["contactSubmitted"] as const,
    triggers: [] as const,
    queries: [] as const
  }
} satisfies TFeatureContract;
const contactPageUi = { successMsg: ui<HTMLElement>()([]) } satisfies TUIContract;
type TContactPageContract = TViewContract<typeof contactPageFeatures, typeof contactPageUi>;

export class ContactPageView extends View<TContactPageContract>
  implements TViewCallbacks<TContactPageContract>
{
  get features() {
    return contactPageFeatures;
  }
  get uiEvents() {
    return contactPageUi;
  }
  get uiElements() {
    return { successMsg: "[data-ui='successMsg']" };
  }
  get template() {
    return `<form data-ui="contactForm"><input data-ui="contactName"><i data-ui="contactNameError"></i>` +
      `<input data-ui="contactEmail"><i data-ui="contactEmailError"></i>` +
      `<textarea data-ui="contactMessage"></textarea><i data-ui="contactMessageError"></i>` +
      `<button>Send</button></form><p data-ui="successMsg" style="display: none">Envoyé</p>`;
  }
  override get behaviors() {
    return [ContactFormBehavior.with({ minMessage: 10 })] as const;
  }
  // L'Event de confirmation actualise le rendu, sans nouvelle Command (D18).
  onContactContactSubmittedEvent(_payload: { email: string }): void {
    this.getUI("successMsg").visible(true);
  }
}
```

### Points clés

- Le Behavior commande **depuis le fait de soumission** : aucun callback vers la View, aucun contexte transmis hors de son unité (A5.a)
- La View ne lit pas l'état du formulaire, ni le Behavior celui de la View : chaque partie de l'état local est cloisonnée
- Les **clés UI du Behavior** ne doivent pas entrer en collision avec celles de la View hôte (I43, `BEHAVIOR_KEY_COLLISION`)
- Le même `ContactFormBehavior` se branche sur plusieurs Views ; pour deux règles différentes, `with()` change les valeurs, une sous-classe change le code

---

## 4. Pattern D — Wizard multi-step (Entity + localState)

> **Quand** : checkout, inscription multi-step, assistant de configuration — les étapes validées ont une valeur métier.

Chaque **étape** garde sa saisie dans son état local. La **validation de l'étape**
produit une Command qui persiste dans l'Entity ; le Composer affiche l'étape courante en
interrogeant la Feature dans `resolve(context)`.

```text
┌───────────────────────────┐
│  ShippingStepView         │  localState : saisie
│  ✅ → context.trigger(     │
│    "checkout:             │
│     completeShipping")    │
└─────────────┬─────────────┘
              ▼
┌───────────────────────────────────────────────────────┐
│  CheckoutFeature                                      │
│  Entity: { currentStep, steps: { shipping, payment } }│
│  Event stepCompleted → CheckoutComposer.resolve()     │
└───────────────────────────────────────────────────────┘
```

### Feature

```typescript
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
    context.mutate("checkout:completeShipping", { payload }, (draft) => {
      draft.steps.shipping = payload;
      draft.currentStep = 1;
    });
    context.emit("stepCompleted", { step: 0 });
  }
  onCompletePaymentCommand(
    payload: TPayment,
    context: TFeatureContext<TCheckoutDef, CheckoutEntity>
  ): void {
    context.mutate("checkout:completePayment", { payload }, (draft) => {
      draft.steps.payment = payload;
      draft.currentStep = 2;
    });
    context.emit("stepCompleted", { step: 1 });
  }
  onCurrentStepQuery(): number {
    return this.entity.state.currentStep;
  }
}
```

### View d'étape et Composer

```typescript
const shippingStepViewFeatures = {
  checkout: {
    feature: CheckoutFeature,
    listens: [] as const,
    triggers: ["completeShipping"] as const,
    queries: [] as const
  }
} satisfies TFeatureContract;

const shippingStepViewUiEvents = {
  addressField: ui<HTMLInputElement>()(["input"], { capture: ["value"] }),
  cityField: ui<HTMLInputElement>()(["input"], { capture: ["value"] }),
  zipField: ui<HTMLInputElement>()(["input"], { capture: ["value"] }),
  nextBtn: ui<HTMLButtonElement>()(["click"])
} satisfies TUIContract;

type TShippingStepViewContract = TViewContract<
  typeof shippingStepViewFeatures,
  typeof shippingStepViewUiEvents,
  {},
  { values: TShipping }
>;

export class ShippingStepView extends View<TShippingStepViewContract>
  implements TViewCallbacks<TShippingStepViewContract>
{
  get features() {
    return shippingStepViewFeatures;
  }
  get uiEvents() {
    return shippingStepViewUiEvents;
  }
  get uiElements() {
    return {
      addressField: "[name=address]",
      cityField: "[name=city]",
      zipField: "[name=zip]",
      nextBtn: "button"
    };
  }
  get template() {
    return `<input name="address"><input name="city"><input name="zip"><button>Next</button>`;
  }
  override get localState() {
    return { values: { address: "", city: "", zip: "" } };
  }
  onAddressFieldInput(
    fact: TFact<never, "value">,
    context: TFactContext<TShippingStepViewContract>
  ): void {
    context.updateLocal((draft) => {
      draft.values.address = fact.value;
    });
  }
  onCityFieldInput(
    fact: TFact<never, "value">,
    context: TFactContext<TShippingStepViewContract>
  ): void {
    context.updateLocal((draft) => {
      draft.values.city = fact.value;
    });
  }
  onZipFieldInput(
    fact: TFact<never, "value">,
    context: TFactContext<TShippingStepViewContract>
  ): void {
    context.updateLocal((draft) => {
      draft.values.zip = fact.value;
    });
  }
  onNextBtnClick(_fact: TFact, context: TFactContext<TShippingStepViewContract>): void {
    const { values } = context.local;
    // L'étape validée franchit la frontière : Command, puis Entity.
    if (Object.values(values).every((value) => value.length > 0)) {
      context.trigger("checkout:completeShipping", { ...values });
    }
  }
}

/** Les étapes suivantes, réduites ici à leur présence. */
export class PaymentStepView extends View<TViewContract<{}, {}>> {
  get features() {
    return {};
  }
  get uiEvents() {
    return {};
  }
  get uiElements() {
    return {};
  }
  get template() {
    return `<p>Paiement</p>`;
  }
}

const checkoutComposerFeatures = {
  checkout: {
    feature: CheckoutFeature,
    listens: ["stepCompleted"] as const,
    triggers: [] as const,
    queries: ["currentStep"] as const
  }
} satisfies TFeatureContract;
const checkoutComposerViews = { shipping: ShippingStepView, payment: PaymentStepView };
type TCheckoutComposerContract = TComposerContract<
  typeof checkoutComposerFeatures,
  typeof checkoutComposerViews
>;

export class CheckoutComposer extends Composer<TCheckoutComposerContract> {
  get features() {
    return checkoutComposerFeatures;
  }
  get views() {
    return checkoutComposerViews;
  }
  resolve(
    context: TComposeContext<TCheckoutComposerContract>
  ): TComposition<TCheckoutComposerContract> {
    const view = context.query("checkout:currentStep", null) === 0 ? "shipping" : "payment";
    return [{ view, key: view }];
  }
}
```

### Points clés

- L'**Entity stocke les étapes validées** : retour en arrière possible, et un échec de l'unité défait l'étape entière (G7)
- Chaque **View d'étape** a son propre état local, qui disparaît avec elle quand sa clé quitte la composition (I42.5)
- Le **Composer** recalcule la composition à chaque `stepCompleted` : il garde la View dont la clé ne change pas, détruit les autres (I35)

---

## 5. Validation contre le domaine — complément combinable

> **Quand** : vérifier l'unicité d'un username contre l'état d'une Entity, valider un code postal contre une liste connue.

Une Query est **synchrone** (G5) et rend une valeur, jamais une `Promise`. Elle lit un
état déjà en mémoire : elle se fait **directement dans le handler du fait de saisie**,
sans debounce.

```typescript
type TRegistrationDef = {
  readonly commands: { register: { username: string } };
  readonly events: { registered: { username: string } };
  readonly queries: { usernameAvailable: { params: { username: string }; result: boolean } };
};

// … RegistrationFeature : onUsernameAvailableQuery lit l'Entity (voir la gate)

const registrationViewFeatures = {
  registration: {
    feature: RegistrationFeature,
    listens: [] as const,
    triggers: [] as const,
    queries: ["usernameAvailable"] as const
  }
} satisfies TFeatureContract;
const registrationViewUi = {
  usernameInput: ui<HTMLInputElement>()(["input"], { capture: ["value"] }),
  usernameError: ui<HTMLElement>()([])
} satisfies TUIContract;
type TRegistrationViewContract = TViewContract<
  typeof registrationViewFeatures,
  typeof registrationViewUi,
  {},
  { username: string; error: string | null }
>;

export class RegistrationView extends View<TRegistrationViewContract>
  implements TViewCallbacks<TRegistrationViewContract>
{
  get features() {
    return registrationViewFeatures;
  }
  get uiEvents() {
    return registrationViewUi;
  }
  get uiElements() {
    return { usernameInput: "input", usernameError: "em" };
  }
  get template() {
    return `<input><em></em>`;
  }
  override get localState() {
    return { username: "", error: null as string | null };
  }
  onUsernameInputInput(
    fact: TFact<never, "value">,
    context: TFactContext<TRegistrationViewContract>
  ): void {
    const username = fact.value;
    // Query synchrone, dans le handler du fait : aucune minuterie, aucun debounce (G5, A5.a).
    const available = username.length >= 3 &&
      context.query("registration:usernameAvailable", { username });
    context.updateLocal((draft) => {
      draft.username = username;
      draft.error = username.length < 3
        ? "Min. 3 caractères"
        : available
        ? null
        : "Ce nom est déjà pris";
    });
  }
  onLocalErrorUpdated({ actual }: TLocalUpdate<string | null>): void {
    this.getUI("usernameError").text(actual ?? "");
  }
}
```

> ❌ **Pas de `setTimeout` dans une View.** Un callback de minuterie s'exécute hors
> de toute unité : son `context.query` est refusé (`NO_UNIT`, A5.a). Une minuterie est
> une source de l'hôte : elle doit être admise par un adaptateur (D7).
>
> Une vérification qui appelle réellement une API externe n'est pas une Query :
> c'est une opération de la Feature, dont le résultat revient comme un message
> corrélé (C.4). Non couverte par ce guide.

### Points clés

- **`context.query("ns:name", params)`** est typé depuis le contrat `features` (`TFlatQueries<TContract>`)
- **Une Query qui échoue fait échouer l'unité du fait** : ne pas l'entourer d'un `try/catch` (G7, `UNRECOVERABLE`)
- **Pas d'état « en attente réseau »** : la réponse est immédiate

---

## 6. Anti-patterns

| ❌ Interdit | ✅ Correct | Raison |
| --- | --- | --- |
| `this.entity.state.values[field] = value` | `context.mutate("ns:update", { payload }, (draft) => { … })` | ADR-10 |
| `this.entity.mutate(…)`, `this.emit(…)`, `this.trigger(…)` | `context.mutate`, `context.emit`, `context.trigger` (contexte du handler) | A3, A5.a |
| `context.trigger("ns:cmd", …)` dans un handler d'Event | La Command part du handler d'un fait du DOM | D18 |
| `context.trigger("ns:cmd", …)` sans `ns` dans `get features()` | `ns` référencé dans `get features()` avec `triggers: ["cmd"]` | I77, I87 |
| `(e.currentTarget as HTMLInputElement).value` | `capture: ["value"]` sur la clé, `fact.value` | C.5, I39, ADR-44 |
| `event.preventDefault()` dans le handler | `ui()(["submit"], { cancelDefault: ["submit"] })` | D20 |
| `this.getUI("button").prop("disabled", true)` | `this.getUI("button").attribute("disabled", "")` | I41 |
| `toggleClass("is-invalid", …)` | `attribute("data-state", "invalid")` | conventions DOM |
| `<p hidden>` puis `visible(true)` | `<p style="display: none">` : `visible()` projette `style.display` | projection N1 |
| `document.querySelector(".x")` | `this.getUI("x")` | I39 |
| `setTimeout(() => context.query(…))` | Query synchrone dans le handler du fait | A5.a |
| `submitted = false` sur la View ou le Behavior | `localState` (`AD_HOC_FIELD` sinon) | I30, I42, ADR-43 |
| État `touched`/`errors` dans l'Entity | `localState` dans la View ou le Behavior | I30, I42, ADR-25 |
| `static readonly namespace = …` | `static readonly channel: TChannelToken<TChannel, TNamespace>` | I68 |

---

## 7. Checklist formulaire

- [ ] **Pattern choisi** selon l'arbre de décision (§1)
- [ ] **`uiEvents` complet** : champs avec `capture: ["value"]` (ou `["checked"]`), formulaire, zones d'erreur via `ui<TElement>()(events)`, `uiElements` en 1:1
- [ ] **`implements TFeatureCallbacks<…>` / `TViewCallbacks<…>` / `TBehaviorCallbacks<…>`** : pas de handler manquant (erreur compile)
- [ ] **État local typé** (`TViewContract<…, {}, TLocal>`, `get localState()`) et projections `onLocal{Clé}Updated`
- [ ] **Soumission par `context.trigger("ns:cmd", payload)`** depuis le handler d'un fait (D18)
- [ ] **Action par défaut du `submit` annulée par déclaration** (`cancelDefault`, D20)
- [ ] **Feature** : `onXCommand(payload, context)`, mutation par `context.mutate("ns:intent", { payload }, recipe)`, validation métier qui lève si la Command doit être refusée
- [ ] **États dynamiques en `data-*`**, projections par `.attribute()`, `.text()`, `.visible()`
- [ ] **Aucun accès brut au DOM**, aucune minuterie, aucun champ propre dans la View ou le Behavior
- [ ] **Clés `uiElements` du Behavior** sans collision avec la View hôte (I43)

---

## Références

- [ADR-25 — Formulaires](../adr/ADR-25-formulaires.md) — décision architecturale
- [ADR-44 — Capture des saisies](../adr/ADR-44-capture-des-saisies.md) — `fact.value`, `fact.checked`
- [ADR-17 — localState](../adr/ADR-17-local-state.md) — état local de View et de Behavior
- [ADR-21 — Behavior](../adr/ADR-21-behavior-reutilisation.md) — réutilisation, `with()`
- [ADR-15](../adr/ADR-15-evenements-ui.md) — événements DOM par type d'élément ; D20 pour l'action par défaut
- [feature.md](../spec/3-couche-abstraite/feature.md) — Feature et contextes de handler
- [view.md](../spec/4-couche-concrete/view.md) — View, faits du DOM, projections
- [composer.md](../spec/4-couche-concrete/composer.md) — composition par clé
- [behavior.md](../spec/4-couche-concrete/behavior.md) — Behavior

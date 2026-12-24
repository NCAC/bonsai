# Guide Pratique — Formulaires dans Bonsai

> **Comment gérer la saisie, la validation et la soumission de formulaires
> dans l'architecture Bonsai : 3 patterns + 1 complément combinable, 1 arbre de décision.**

> 🟠 **Guide cible, écrit avec l'API livrée (4 novembre 2026).** Les exemples
> utilisent les contextes de handler réels (`context.mutate`, `context.emit`,
> `context.trigger`, `context.query`, `on{Nom}Query`) et le pattern modulaire
> (ADR-08, ADR-09, ADR-14). Ils **ne s'exécutent pas encore**, pour trois raisons :
>
> 1. **`localState`** (`get localState()`, `updateLocal()`, `this.local`,
>    `onLocal{Key}Updated`, `View<TContract, TLocal>`) n'existe pas : strate 2,
>    [ADR-17](../adr/ADR-17-local-state.md). Les patterns B, C et D en dépendent.
> 2. **Behavior** n'existe pas (`@bonsai/behavior`) : strate 2,
>    [ADR-21](../adr/ADR-21-behavior-reutilisation.md). Le pattern C en dépend.
> 3. **La valeur saisie** : un fait du DOM ne transporte aujourd'hui que
>    `{ type, ui }`, et une View ne lit jamais le DOM (I39). La théorie prévoit
>    que les données d'un fait soient capturées avec lui (C.5) ; ni cette
>    capture ni sa forme ne sont fixées. Les exemples écrivent **`fact.value`**
>    pour cette cible : c'est une notation de ce guide, pas une API.
>
> Ce qui fonctionne déjà : déclarer `ui<HTMLInputElement>()(["input", "blur"])`
> ou `ui<HTMLFormElement>()(["submit"])` (ADR-15), annuler l'action par défaut
> d'un `submit` par déclaration (`ui()(events, { cancelDefault })`, D20),
> commander depuis le handler du fait, projeter le retour du domaine.
> En cas d'écart, la [théorie](../theorie.md) prévaut ([règle de confiance](../README.md#règle-de-confiance-et-dalignement)).

---

| Champ | Valeur |
| ----- | ------- |
| **ADR source** | [ADR-25 — Formulaires](../adr/ADR-25-formulaires.md) |
| **Pré-requis** | [ADR-10](../adr/ADR-10-entity-mutation.md) (mutate), [ADR-17](../adr/ADR-17-local-state.md) (localState, cible), [behavior.md](../spec/4-couche-concrete/behavior.md) (Behavior, cible), [ADR-04](../adr/ADR-04-metas-explicites.md) (contexte causal, `context.cause`) |
| **Créé le** | 2026-04-01 |
| **Mis à jour** | 2026-11-04 (API du noyau) |

Chaque scénario porte la lettre du pattern d'ADR-25 dont il découle : **B** =
localState (cas simple), **C** = FormBehavior, **D** = Entity + localState par
étape. Il n'y a pas de pattern A : le formulaire entièrement piloté par une
Entity est rejeté par ADR-25. La **validation différée** (§5) est un complément
combinable avec B, C ou D, sans lettre.

---

## TL;DR

| Situation | Pattern (ADR-25) | Où vit l'état de saisie |
| --- | --- | --- |
| Formulaire simple (contact, login, newsletter) | **B** — localState dans la View | View (`updateLocal`) |
| Formulaire réutilisable (adresse sur 3 pages) | **C** — FormBehavior | Behavior (`updateLocal`) |
| Wizard multi-step (checkout) | **D** — Entity + localState par étape | View (saisie) + Entity (étapes validées) |
| Validation contre le domaine (unicité, référence connue) | _(complément)_ Query synchrone dans le handler de saisie | Feature (état en mémoire) |

> **Règle fondamentale** : l'état de saisie (valeurs, touched, errors, isSubmitting) est
> de l'**état de présentation transitoire** (I30, I42). Seule la **soumission finale**
> produit une Command qui franchit la frontière View → Feature, depuis le handler
> d'un fait du DOM (D18).

---

## Table des matières

1. [Arbre de décision](#1-arbre-de-décision)
2. [Pattern B — Formulaire simple (localState)](#2-pattern-b--formulaire-simple-localstate)
3. [Pattern C — Formulaire réutilisable (FormBehavior)](#3-pattern-c--formulaire-réutilisable-formbehavior)
4. [Pattern D — Wizard multi-step (Entity + localState)](#4-pattern-d--wizard-multi-step-entity--localstate)
5. [Validation contre le domaine — complément combinable](#5-validation-contre-le-domaine--complément-combinable)
6. [Anti-patterns](#6-anti-patterns)
7. [Checklist formulaire](#7-checklist-formulaire)

---

## 1. Arbre de décision

```text
Le formulaire est-il réutilisé sur plusieurs pages ?
├── OUI → Pattern C (FormBehavior)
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

### Étape 1 — Contrat Channel et Feature

Le Channel est **minimal** : seule la soumission est une Command. Aucun message pour la saisie en cours. Cette partie s'exécute déjà.

```typescript
import {
  Entity,
  Feature,
  type TChannelToken,
  type TFeatureCallbacks,
  type TFeatureContext
} from "@bonsai/core";

// ─── Contrat Channel (ADR-14) ──────────────────────────────────────────────

type TNewsletterDef = {
  readonly commands: { subscribe: { email: string } };
  readonly events: { subscribed: { email: string } };
  readonly queries: {};
};

// ─── Entity ───────────────────────────────────────────────────────────────

type TNewsletterState = {
  subscribers: Array<{ email: string; subscribedAt: number }>;
};

class NewsletterEntity extends Entity<TNewsletterState, "newsletter:subscribe"> {
  protected defineInitialState(): TNewsletterState {
    return { subscribers: [] };
  }
}

// ─── Feature ──────────────────────────────────────────────────────────────
// La Feature ne voit que la soumission. Pas de `updateField`, pas de `touchField`.

const newsletterFeatureDependencies = {} as const satisfies TFeatureDependencies;

type TNewsletterFeatureDependencies = typeof newsletterFeatureDependencies;

class NewsletterFeature
  extends Feature<NewsletterEntity, TNewsletterDef, "newsletter", TNewsletterFeatureDependencies>
  implements TFeatureCallbacks<TNewsletterDef, NewsletterEntity, TNewsletterFeatureDependencies>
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
    // Validation métier définitive : une Command dont le handler lève est refusée (I27, G7)
    if (!payload.email.includes("@")) throw new Error("invalid email");
    context.mutate(
      "newsletter:subscribe",
      { payload },
      (draft) => {
        draft.subscribers.push({ email: payload.email, subscribedAt: Date.now() });
      }
    );
    context.emit("subscribed", { email: payload.email });
  }
}
```

> `Date.now()` dans une recette lit l'hôte : la valeur n'est pas rejouable.
> Une heure lue est une valeur transmise (théorie 3.2) : la passer dans le
> payload quand elle compte.

### Étape 2 — View avec localState (⏳ cible)

```typescript
import {
  View, ui,
  type TViewContract, type TViewCallbacks,
  type TUIContract, type TUIElements,
  type TFact, type TFactContext, type TEventContext,
  type TFeatureContract
} from "@bonsai/core";
import type { TLocalUpdate } from "@bonsai/view"; // ⏳ cible ADR-17
import { NewsletterFeature } from "./newsletter.feature";

// ─── Module 1 — TFeatureContract ─────────────────────────────────────────

const newsletterViewFeatures = {
  newsletter: {
    feature:  NewsletterFeature,
    listens:  ["subscribed"] as const,
    triggers: ["subscribe"]  as const,
    queries:  []             as const
  }
} satisfies TFeatureContract;

// ─── Module 2 — TUIContract ───────────────────────────────────────────────

const newsletterViewUiEvents = {
  emailInput:  ui<HTMLInputElement>()(["input"]),
  form:        ui<HTMLFormElement>()(["submit"], { cancelDefault: ["submit"] }), // D20
  errorMsg:    ui<HTMLSpanElement>()([]),
  successMsg:  ui<HTMLDivElement>()([])
} satisfies TUIContract;

// ─── Module 3 — TUIElements ───────────────────────────────────────────────

const newsletterViewUiElements = {
  emailInput:  "[data-ui='emailInput']",
  form:        "[data-ui='form']",
  errorMsg:    "[data-ui='errorMsg']",
  successMsg:  "[data-ui='successMsg']"
} satisfies TUIElements<typeof newsletterViewUiEvents>;

type TNewsletterViewContract = TViewContract<
  typeof newsletterViewFeatures,
  typeof newsletterViewUiEvents
>;

// ─── localState (⏳ ADR-17) ────────────────────────────────────────────────

type TNewsletterLocal = {
  email: string;
  error: string | null;
  isSubmitted: boolean;
};

class NewsletterView
  extends View<TNewsletterViewContract, TNewsletterLocal> // ⏳ second générique : cible
  implements TViewCallbacks<TNewsletterViewContract>
{
  get features()   { return newsletterViewFeatures;   }
  get uiEvents()   { return newsletterViewUiEvents;   }
  get uiElements() { return newsletterViewUiElements; }

  protected get localState(): TNewsletterLocal {
    return { email: "", error: null, isSubmitted: false };
  }

  // ── I48 UI — handlers imposés par uiEvents ────────────────────────────

  onEmailInputInput(fact: TFact, _context: TFactContext<TNewsletterViewContract>): void {
    const value = fact.value; // ⏳ valeur capturée avec le fait (C.5) : notation de ce guide
    this.updateLocal((draft) => {
      draft.email = value;
      draft.error = value.length > 0 && !value.includes("@") ? "Email invalide" : null;
    });
  }

  onFormSubmit(_fact: TFact, context: TFactContext<TNewsletterViewContract>): void {
    const email = this.local.email;
    if (!email.includes("@")) {
      this.updateLocal((draft) => { draft.error = "Email invalide"; });
      return;
    }
    // ✅ Seule la soumission franchit la frontière, depuis le handler d'un fait (D18)
    context.trigger("newsletter:subscribe", { email });
  }

  // ── Projections de l'état local (⏳ ADR-17) ─────────────────────────────

  onLocalErrorUpdated(update: TLocalUpdate<string | null>): void {
    this.getUI("errorMsg").text(update.actual ?? "");
    this.getUI("emailInput").attr("data-state", update.actual === null ? "valid" : "invalid");
  }

  onLocalIsSubmittedUpdated(update: TLocalUpdate<boolean>): void {
    this.getUI("successMsg").visible(update.actual);
  }

  // ── Event écouté — imposé par newsletter.listens: ["subscribed"] ────────
  // Un handler d'Event projette et interroge ; il ne commande pas (D18).

  onNewsletterSubscribedEvent(_payload: { email: string }, _context: TEventContext<TNewsletterViewContract>): void {
    this.updateLocal((draft) => { draft.isSubmitted = true; });
  }
}
```

### Points clés

- **Zéro round-trip** pour la saisie : `updateLocal()` reste dans l'unité du fait
- **L'état d'erreur est un `data-*`**, pas une classe (`is-invalid` est interdit, conventions DOM)
- **`getUI().text()`, `.attr()`, `.visible()`** : pas de `.prop()`, pas de `querySelector` (I39)
- **Le Channel ne contient aucun message lié à la saisie**
- **L'action par défaut du `submit`** est annulée par déclaration (D20), jamais par le handler
- **Compile-time** : `implements TFeatureCallbacks<…>` et `implements TViewCallbacks<…>` imposent tous les handlers ci-dessus

---

## 3. Pattern C — Formulaire réutilisable (FormBehavior)

> **Quand** : le même formulaire (adresse, identité, paiement) apparaît sur plusieurs pages.
>
> ⏳ **Non exécutable** : le Behavior arrive en strate 2b ([behavior.md](../spec/4-couche-concrete/behavior.md), [ADR-21](../adr/ADR-21-behavior-reutilisation.md)), mais la valeur d'une saisie n'est pas encore capturée avec le fait (théorie C.5) et le FormBehavior complet est hors v1 (ADR-31). La forme ci-dessous suit l'API arrêtée.
> Un Behavior n'est pas un composant : il n'a ni existence, ni Channel, ni part propres,
> et ses traitements sont inclus dans l'unité de la View qui le porte.

### Étape 1 — Créer le Behavior

Le Behavior encapsule les clés du formulaire, sa partie de l'état local, la validation et ses projections. Il déclare ses propres Features et adresse lui-même la Command depuis le fait de soumission (D18) : la View hôte n'a rien à relayer. Il est paramétré par des **valeurs** (`with()`), jamais par des fonctions (A3.d).

```typescript
import {
  Behavior, ui,
  type TBehaviorContract, type TBehaviorCallbacks, type TFact, type TFactContext,
  type TFeatureContract, type TLocalUpdate, type TUIContract, type TUIElements
} from "@bonsai/core";

type TContactFields = { name: string; email: string; message: string };
type TField = keyof TContactFields;

type TContactFormLocal = {
  values: TContactFields;
  touched: Record<TField, boolean>;
  errors: Record<TField, string | null>;
};

const contactFormFeatures = {
  contact: { feature: ContactFeature, listens: [] as const,
             triggers: ["submitContact"] as const, queries: [] as const }
} satisfies TFeatureContract;

const contactFormUi = {
  contactForm:  ui<HTMLFormElement>()(["submit"], { cancelDefault: ["submit"] }),
  nameField:    ui<HTMLInputElement>()(["input", "blur"]),
  emailField:   ui<HTMLInputElement>()(["input", "blur"]),
  messageField: ui<HTMLTextAreaElement>()(["input", "blur"]),
  nameError:    ui<HTMLElement>()([]),
  emailError:   ui<HTMLElement>()([]),
  messageError: ui<HTMLElement>()([])
} satisfies TUIContract;

const contactFormElements = {
  contactForm:  "[data-ui='contactForm']",
  nameField:    "[data-ui='contactName']",
  emailField:   "[data-ui='contactEmail']",
  messageField: "[data-ui='contactMessage']",
  nameError:    "[data-ui='contactNameError']",
  emailError:   "[data-ui='contactEmailError']",
  messageError: "[data-ui='contactMessageError']"
} satisfies TUIElements<typeof contactFormUi>;

type TContactFormContract = TBehaviorContract<
  typeof contactFormFeatures,
  typeof contactFormUi,
  { minMessage: number },                 // paramètres : valeurs seulement
  TContactFormLocal                       // sa partie de l'état local de la View
>;

class ContactFormBehavior
  extends Behavior<TContactFormContract>
  implements TBehaviorCallbacks<TContactFormContract>
{
  get features()   { return contactFormFeatures; }
  get uiEvents()   { return contactFormUi; }
  get uiElements() { return contactFormElements; }
  get localState(): TContactFormLocal {
    return {
      values: { name: "", email: "", message: "" },
      touched: { name: false, email: false, message: false },
      errors: { name: null, email: null, message: null }
    };
  }

  #check(field: TField, value: string): string | null {
    if (field === "name") return value.length < 2 ? "Nom trop court" : null;
    if (field === "email") return value.includes("@") ? null : "Email invalide";
    return value.length < this.params.minMessage ? "Message trop court" : null;
  }

  #input(field: TField, fact: TFact, context: TFactContext<TContactFormContract>): void {
    const value = fact.value; // ⏳ valeur capturée avec le fait (C.5)
    context.updateLocal((draft) => {
      draft.values[field] = value;
      draft.errors[field] = this.#check(field, value);
    });
  }

  onNameFieldInput(fact: TFact, context: TFactContext<TContactFormContract>): void { this.#input("name", fact, context); }
  onEmailFieldInput(fact: TFact, context: TFactContext<TContactFormContract>): void { this.#input("email", fact, context); }
  onMessageFieldInput(fact: TFact, context: TFactContext<TContactFormContract>): void { this.#input("message", fact, context); }
  onNameFieldBlur(_fact: TFact, context: TFactContext<TContactFormContract>): void {
    context.updateLocal((draft) => { draft.touched.name = true; });
  }
  onEmailFieldBlur(_fact: TFact, context: TFactContext<TContactFormContract>): void {
    context.updateLocal((draft) => { draft.touched.email = true; });
  }
  onMessageFieldBlur(_fact: TFact, context: TFactContext<TContactFormContract>): void {
    context.updateLocal((draft) => { draft.touched.message = true; });
  }

  onContactFormSubmit(_fact: TFact, context: TFactContext<TContactFormContract>): void {
    const { values } = context.local;
    context.updateLocal((draft) => {
      for (const field of ["name", "email", "message"] as const) {
        draft.errors[field] = this.#check(field, values[field]);
        draft.touched[field] = true;
      }
    });
    const valid = Object.values(context.local.errors).every((error) => error === null);
    if (valid) context.trigger("contact:submitContact", { ...values }); // depuis le fait (D18)
  }

  // N1, en fin de traitement : une fois si `errors` a changé
  onLocalErrorsUpdated(update: TLocalUpdate<Readonly<Record<TField, string | null>>>): void {
    for (const field of ["name", "email", "message"] as const) {
      this.getUI(`${field}Error`).text(update.actual[field] ?? "");
    }
  }
}
```

### Étape 2 — Brancher dans la View hôte

```typescript
class ContactPageView
  extends View<TContactPageViewContract>
  implements TViewCallbacks<TContactPageViewContract>
{
  get features()   { return contactPageViewFeatures;   }
  get uiEvents()   { return contactPageViewUiEvents;   } // pageTitle, successMsg
  get uiElements() { return contactPageViewUiElements; }
  get behaviors()  { return [ContactFormBehavior.with({ minMessage: 10 })] as const; }

  // L'Event de confirmation actualise le rendu, sans nouvelle Command (D18)
  onContactContactSubmittedEvent(): void {
    this.getUI("successMsg").visible(true);
  }
}
```

### Points clés

- Le Behavior adresse la Command **depuis le fait de soumission** : aucun callback vers la View, aucun contexte transmis hors de son unité (A5.a)
- La View ne lit pas l'état du formulaire, ni le Behavior celui de la View : chaque partie de l'état local est cloisonnée
- Les **clés UI du Behavior** ne doivent pas entrer en collision avec celles de la View hôte (I43, `BEHAVIOR_KEY_COLLISION`)
- Le même `ContactFormBehavior` se branche sur plusieurs Views ; pour deux règles différentes, `with()` change les valeurs, une sous-classe change le code

---

## 4. Pattern D — Wizard multi-step (Entity + localState)

> **Quand** : checkout, inscription multi-step, assistant de configuration — les étapes validées ont une valeur métier.

### Principe

Chaque **étape** utilise le localState pour la saisie en cours. La **validation de l'étape** produit une Command qui persiste dans l'Entity. L'Entity conserve la progression globale ; le Composer affiche l'étape courante en interrogeant la Feature dans `resolve(context)`.

```text
┌─────────────────────────┐     ┌─────────────────────────┐
│  ShippingStepView       │     │  PaymentStepView        │
│  localState: saisie     │     │  localState: saisie     │
│  ─────────────────────  │     │  ─────────────────────  │
│  ✅ → context.trigger(      │     │  ✅ → context.trigger(      │
│    "checkout:           │     │    "checkout:           │
│     completeShipping")  │     │     completePayment")   │
└───────────┬─────────────┘     └───────────┬─────────────┘
            │                               │
            ▼                               ▼
┌─────────────────────────────────────────────────────────┐
│  CheckoutFeature                                         │
│  Entity: { currentStep, steps: { shipping, payment } }  │
│  Event stepCompleted → CheckoutComposer.resolve(context)     │
└─────────────────────────────────────────────────────────┘
```

### Feature (s'exécute déjà)

```typescript
type TShipping = { address: string; city: string; zip: string };

type TCheckoutState = {
  currentStep: number;
  steps: {
    shipping: TShipping | null;
    payment: { method: "card" | "paypal"; cardLast4: string | null } | null;
  };
};

type TCheckoutDef = {
  readonly commands: {
    completeShipping: TShipping;
    completePayment: { method: "card" | "paypal"; cardLast4: string | null };
  };
  readonly events: { stepCompleted: { step: number } };
  readonly queries: { currentStep: { params: null; result: number } };
};

const checkoutFeatureDependencies = {} as const satisfies TFeatureDependencies;

type TCheckoutFeatureDependencies = typeof checkoutFeatureDependencies;

class CheckoutFeature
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
    payload: TCheckoutDef["commands"]["completePayment"],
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

  onCurrentStepQuery(_params: null, _context: TFeatureQueryContext): number {
    return this.entity.state.currentStep;
  }
}
```

### View d'étape (⏳ cible : localState, valeur du fait)

```typescript
const shippingStepViewFeatures = {
  checkout: {
    feature:  CheckoutFeature,
    listens:  []                   as const,
    triggers: ["completeShipping"] as const,
    queries:  []                   as const
  }
} satisfies TFeatureContract;

const shippingStepViewUiEvents = {
  addressField: ui<HTMLInputElement>()(["input"]),
  cityField:    ui<HTMLInputElement>()(["input"]),
  zipField:     ui<HTMLInputElement>()(["input"]),
  nextBtn:      ui<HTMLButtonElement>()(["click"])
} satisfies TUIContract;

class ShippingStepView
  extends View<TShippingStepViewContract, { values: TShipping }> // ⏳ localState
  implements TViewCallbacks<TShippingStepViewContract>
{
  // features / uiEvents / uiElements comme au Pattern B
  protected get localState() {
    return { values: { address: "", city: "", zip: "" } };
  }

  onAddressFieldInput(fact: TFact): void {
    this.updateLocal((draft) => { draft.values.address = fact.value; }); // ⏳ C.5
  }
  onCityFieldInput(fact: TFact): void {
    this.updateLocal((draft) => { draft.values.city = fact.value; });
  }
  onZipFieldInput(fact: TFact): void {
    this.updateLocal((draft) => { draft.values.zip = fact.value; });
  }

  onNextBtnClick(_fact: TFact, context: TFactContext<TShippingStepViewContract>): void {
    const { values } = this.local;
    if (Object.values(values).every((v) => v.length > 0)) {
      // ✅ L'étape validée franchit la frontière → Command → Entity
      context.trigger("checkout:completeShipping", { ...values });
    }
  }
}
```

### Composer de l'étape courante (s'exécute déjà)

```typescript
const checkoutComposerFeatures = {
  checkout: { feature: CheckoutFeature, listens: ["stepCompleted"] as const, queries: ["currentStep"] as const }
};
const checkoutComposerViews = { shipping: ShippingStepView, payment: PaymentStepView, summary: SummaryView };

class CheckoutComposer extends Composer<TComposerContract<typeof checkoutComposerFeatures, typeof checkoutComposerViews>> {
  get features() { return checkoutComposerFeatures; }
  get views() { return checkoutComposerViews; }

  resolve(context: TComposeContext<TCheckoutComposerContract>): TComposition<TCheckoutComposerContract> {
    const step = context.query("checkout:currentStep", null);
    const view = (["shipping", "payment", "summary"] as const)[step]!;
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

Une Query est **synchrone** (G5) et rend une valeur, jamais une `Promise` ni un
`null` de substitution. Elle lit un état déjà en mémoire : elle se fait
**directement dans le handler du fait de saisie**, sans debounce.

```typescript
onUsernameInputInput(fact: TFact, context: TFactContext<TRegistrationViewContract>): void {
  const username = fact.value; // ⏳ C.5
  const available = username.length >= 3 && context.query("registration:usernameAvailable", { username });
  this.updateLocal((draft) => { // ⏳ ADR-17
    draft.values.username = username;
    draft.errors.username =
      username.length < 3 ? "Min. 3 caractères" : available ? null : "Ce nom est déjà pris";
  });
}
```

> ❌ **Pas de `setTimeout` dans une View.** Un callback de minuterie s'exécute hors
> de toute unité : son `context.query` est refusé (`NO_UNIT`, A5.a). Une minuterie est
> une source de l'hôte : elle doit être admise par un adaptateur (D7), dont le
> résultat revient comme un message (⏳ non livré).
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
| `(e.currentTarget as HTMLInputElement).value` | La valeur capturée avec le fait (⏳ C.5) | I39 |
| `event.preventDefault()` dans le handler | `ui()(["submit"], { cancelDefault: ["submit"] })` | D20 |
| `this.getUI("button").prop("disabled", true)` | `this.getUI("button").attr("disabled", "")` | I41 |
| `toggleClass("is-invalid", …)` | `attr("data-state", "invalid")` | conventions DOM |
| `document.querySelector(".x")` | `this.getUI("x")` | I39 |
| `setTimeout(() => context.query(…))` | Query synchrone dans le handler du fait | A5.a |
| `onSubmitCommand(payload, metas)` | `onSubmitCommand(payload, context)` ; contexte causal lu par `context.cause` | ADR-04 |
| État `touched`/`errors` dans l'Entity | `localState` dans la View/Behavior (⏳) | I30, I42, ADR-25 |
| `static readonly namespace = …` | `static readonly channel: TChannelToken<TChannel, TNamespace>` | I68 |

---

## 7. Checklist formulaire

- [ ] **Pattern choisi** selon l'arbre de décision (§1)
- [ ] **`uiEvents` complet** : champs, formulaire, zones d'erreur via `ui<TElement>()(events)`, `uiElements` en 1:1
- [ ] **`implements TFeatureCallbacks<…>` / `TViewCallbacks<…>`** : pas de handler manquant (erreur compile)
- [ ] **Soumission par `context.trigger("ns:cmd", payload)`** depuis le handler d'un fait (D18)
- [ ] **Action par défaut du `submit` annulée par déclaration** (`cancelDefault`, D20)
- [ ] **Feature** : `onXCommand(payload, context)`, mutation par `context.mutate("ns:intent", { payload }, recipe)`, validation métier qui lève si la Command doit être refusée
- [ ] **États dynamiques en `data-*`**, projections par `.attr()`, `.text()`, `.visible()`
- [ ] **Aucun accès brut au DOM**, aucune minuterie dans la View
- [ ] **Clés `uiElements` du Behavior** sans collision avec la View hôte (I43)
- [ ] ⏳ **localState typé** et projections `onLocal{Key}Updated` (ADR-17)

---

## Références

- [ADR-25 — Formulaires](../adr/ADR-25-formulaires.md) — décision architecturale
- [feature.md](../spec/3-couche-abstraite/feature.md) — Feature et contextes de handler
- [view.md](../spec/4-couche-concrete/view.md) — View, faits du DOM, projections
- [composer.md](../spec/4-couche-concrete/composer.md) — composition par clé
- [behavior.md](../spec/4-couche-concrete/behavior.md) — Behavior (cible strate 2)
- [ADR-15](../adr/ADR-15-evenements-ui.md) — événements DOM par type d'élément ; D20 pour l'action par défaut
- [ADR-17](../adr/ADR-17-local-state.md) — localState de View et Behavior (cible)
- [ADR-21](../adr/ADR-21-behavior-reutilisation.md) — Behavior et réutilisation (cible)

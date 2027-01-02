# View — Composant de projection et d'interaction

> **Projette le domaine sur la part que son Composer lui a attribuée ; admet les faits de l'hôte dans cette part ; handlers à contexte**

> 🟢 **Aligné sur la théorie V0.9.5 et sur le code livré (relu pour la release, 29 décembre 2026).** L'annexe B (`localState`) est livrée ; l'annexe A garde la conception d'origine des templates, remplacée par [5-rendu.md](../5-rendu.md). En cas d'écart, la [théorie](../../theorie.md) prévaut ([règle de confiance](../../README.md#règle-de-confiance-et-dalignement)).

[<- Retour couche concrète](README.md) | [-> Behavior](behavior.md) | [5-rendu.md (PDR complète)](../5-rendu.md)

---

| Champ | Valeur |
| --- | --- |
| **Composant** | View |
| **Couche** | Concrète (éphémère : créée et détruite par un Composer, D11) |
| **Paquet** | `@bonsai/view` |
| **Décisions** | [ADR-14](../../adr/ADR-14-contrats-types.md) (contrats), [ADR-15](../../adr/ADR-15-evenements-ui.md) (événements), [ADR-16](../../adr/ADR-16-view-scope-projection.md) (projection), [ADR-21](../../adr/ADR-21-behavior-reutilisation.md) (sélecteurs surchargeables), [ADR-17](../../adr/ADR-17-local-state.md) (état local, cible) ; théorie 11.1, A3, A4.d, A5.d, C.3, D10, D11, D17, D18 |

## Table des matières

1. [Rôle](#1-rôle)
2. [Déclarations](#2-déclarations)
3. [Handlers et contextes](#3-handlers-et-contextes)
4. [Projection : `getUI`](#4-projection--getui) · [4.1 `get templates()`](#41-rendu-déclaratif--get-templates) · [4.2 `uiElements.root`](#42-élément-rendu-par-un-autre-serveur--uielementsroot)
5. [Faits de l'hôte](#5-faits-de-lhôte)
6. [Composition : slots et Composers](#6-composition--slots-et-composers)
7. [Contrats typés](#7-contrats-typés)
8. [Cycle de vie](#8-cycle-de-vie)
9. [Limites connues](#9-limites-connues)
10. [Annexe A — conception d'origine des templates](#annexe-a--templates-de-rendu-conception-dorigine) · [Annexe B — `localState`](#annexe-b--localstate)

---

## 1. Rôle

Une View est un composant de l'**interface utilisateur** (11.1). Elle :

- occupe une **part** du document, attribuée par son Composer ; elle est **seule** à admettre les faits de l'hôte survenus dans cette part (A5.d, D10) ;
- **reçoit** les Events des Features qu'elle déclare et **projette** leur effet dans sa part ;
- **adresse des Commands** à ces Features en réaction à un fait de l'hôte (jamais en réaction à un Event, D18) ;
- ne **possède aucun état métier** et n'émet aucun Event (I4) : absent de son type.

Elle est enfant d'un **Composer**, jamais créée directement (D11, I36).

## 2. Déclarations

Lues **une fois**, quand la View est décrite au noyau (par le Composer qui la crée) :

```typescript
class CartView extends View<TCartViewContract> implements TViewCallbacks<TCartViewContract> {
  get features()   { return cartViewFeatures; }    // Features : Events écoutés, Queries, Commands adressées
  get uiEvents()   { return cartViewUiEvents; }    // clés UI, sous-type d'élément, événements hôtes
  get uiElements() { return cartViewUiElements; }  // sélecteur CSS de chaque clé, dans la part
  get markup()     { return `<button data-ui="addButton">Add</button><span data-ui="itemCount"></span>`; }
  get composers()  { return {}; }                  // slots de la part et Composer de chacun (§6)
}
```

| Getter | Obligatoire | Rôle |
| --- | --- | --- |
| `features` | oui | Contrat vers les Features (I81) |
| `adapters` | non | Contrat vers les adaptateurs de l'hôte (ADR-36, strate 3a), même forme que `features` avec `adapter` à la place de `feature` (`TAdapterContract`). Les clés plates (`"history:back"`) sont typées sur les deux réunis ; un namespace déclaré des deux côtés est refusé (`DUPLICATE_CHANNEL`). Seuls les adaptateurs de l'interface acceptent des `triggers` d'une View (A4.b) |
| `uiEvents` | oui | `TUIContract` : clé → `ui<TElement>()([événements])` (I85, I86), avec `{ cancelDefault: [événements] }` en option (§5, D20) |
| `uiElements` | oui | `TUIElements` : clé → sélecteur (ADR-21) ; une clé de `uiEvents` à événements doit y figurer. `root`, réservée et facultative, désigne l'élément de la View ; avec un sélecteur, la View adopte un élément rendu par un autre serveur (§4.2, ADR-46) |
| `markup` | non | HTML statique de la part, écrit une fois à la création : le squelette qui place les clés UI, les slots et les zones des templates ; vide par défaut. Il ne lit ni les paramètres de création ni le domaine : ce qui en dépend passe par `templates`. Une View qui déclare encore `template`, son ancien nom, est refusée au démarrage (`RENAMED_DECLARATION`, ADR-45) |
| `templates` | non | Rendu déclaratif (§4.1) : par clé UI, un template alimenté par une Query et relancé par des Events (`bind`), ou aussi par l'état local (`bindLocal`) ; `null` par défaut |
| `localState` | non | État de présentation initial de la View ([annexe B](#annexe-b--localstate), ADR-17) |
| `composers` | non | Slots de la part (§6) |
| `behaviors` | non | Tuple des Behaviors de la View, `X` ou `X.with(valeurs)`, lu une fois ; ils réagissent après elle, dans cet ordre ([behavior.md](behavior.md)) |

Les paramètres de création que le Composer a donnés sont lisibles dans un handler par le getter protégé `params` (copie gelée, A3.d), typés par le troisième paramètre du contrat (§7).

## 3. Handlers et contextes

Les handlers sont **découverts par leur nom** (I48) et reçoivent un **contexte** (D18) :

| Déclencheur | Handler | Contexte | Offre |
| --- | --- | --- | --- |
| Fait de l'hôte dans la part | `on{Clé}{Événement}(fact, context)` | `TFactContext<TContract>` | `query`, `trigger` |
| Event d'une Feature | `on{Ns}{Event}Event(payload, context)` | `TEventContext<TContract>` | `query` |
| Changement d'une clé de l'état local | `onLocal{Key}Updated(update, context)` | `TLocalContext<TContract>` | `query` |
| Création de la View ou du Behavior | `onCreated(context)`, facultatif ([ADR-47](../../adr/ADR-47-creation-de-la-view.md)) | `TCreatedContext<TContract>` | `query` |

Si le contrat déclare `local` (annexe B), `TFactContext`, `TEventContext` et `TCreatedContext` offrent aussi `local` et `updateLocal`, `TLocalContext` seulement `local` (annexe B).

```typescript
// Donnée, jamais l'événement natif ; `data` : attributs capturés à l'admission (ADR-23) ;
// `value` / `checked` : valeurs du contrôle de formulaire de la clé, si elle les capture (ADR-44)
type TFact<TData extends string = never, TCapture extends string = never> = {
  readonly type: string;
  readonly ui: string | null;
  readonly data: Readonly<Record<TData, string | null>>;
} & ("value" extends TCapture ? { readonly value: string } : unknown)
  & ("checked" extends TCapture ? { readonly checked: boolean } : unknown);

onAddButtonClick(_fact: TFact, context: TFactContext<TCartViewContract>): void {
  context.trigger("cart:addItem", { productId: "p1", quantity: 1, price: 10 });   // livré après validation (G5)
}

onCartItemAddedEvent(payload: { item: TCartItem }, context: TEventContext<TCartViewContract>): void {
  this.getUI("itemCount").text(String(context.query("cart:itemCount", null)));
  // context.trigger : n'existe pas sur TEventContext — erreur de compilation (D18)
}
```

- **Droit de commander (D18).** Un Event, son relais local ou un effet corrélé à lui n'ouvre aucun droit ; un fait de l'hôte **indépendant** (monde fermé, C.4) ou une continuation d'une réaction qui avait le droit l'ouvre. Le type le garantit pour l'Event ; le noyau le vérifie à l'exécution pour le reste (`NOT_AUTHORIZED`).
- **Initialisation.** Elle continue l'unité du créateur. Une View créée par un Composer en réaction à un Event n'a donc aucun droit de Command à l'initialisation : charger les données d'une page vient d'une Feature qui réagit à `router:routeChanged` (D17), non de la View.
- **`onCreated` : la première projection** ([ADR-47](../../adr/ADR-47-creation-de-la-view.md)). Appelé une fois, dans l'initialisation, après le `markup` et les bindings, avant la création des Composers de la part ; la View d'abord, puis ses Behaviors. Il lit l'état du domaine par Query et l'écrit par `getUI` : une View créée pendant la navigation affiche aussitôt la bonne valeur, au lieu du contenu de son `markup` jusqu'au premier Event. Ses écritures sont des effets préparés, engagés après la validation (C.3) : ce n'est pas un hook de montage. Il n'a pas de pendant à la destruction.
- **`context.query`** : synchrone, lecture seule ; l'échec d'une Query fait échouer l'unité (G7).
- Handlers manquants : erreur de compilation par `implements TViewCallbacks<TContract>` (I82, I84, I88) et, à la description, `Missing handler "…"`.
- Supprimés : `this.trigger`, `this.request`, `mount()`, `onAttach()` (remplacé par `onCreated`, sans élément brut), `rootElement`, `TProjectionNode.element()`.

## 4. Projection : `getUI`

`getUI(clé)` rend une projection typée sur l'élément de la clé, dans la part de la View (I39) :

```typescript
this.getUI("itemCount").text("3");
this.getUI("total").attribute("data-state", "ready");
this.getUI("emptyMessage").toggleClass("hidden", true);
this.getUI("emptyMessage").visible(false);
this.getUI("total").style("color", "red");
```

- Chaque appel **prépare un effet** lié à l'unité du handler en cours ; il est **engagé après la validation de l'unité** (C.3). Si l'unité échoue, rien n'est écrit (G7). Une erreur synchrone d'engagement ferme la part de la View : ses écritures suivantes dans la même unité sont non tentées, celles des autres Views restent engagées.
- `getUI` et `params` ne s'utilisent **que dans un handler** ; ailleurs ils lèvent.
- Une clé inconnue ou un sélecteur sans élément dans la part est une erreur.
- **Contenu des slots ([ADR-41](../../adr/ADR-41-exclusion-des-slots.md), I40, I32).** La part de la View ne comprend pas le contenu attribué à ses Composers : `getUI` et les templates désignent le premier élément de la part elle-même, jamais un élément d'une View enfant, même s'il correspond au sélecteur. Un sélecteur qui ne correspond qu'à du contenu attribué est une erreur (`UI_ELEMENT_NOT_FOUND`). L'élément de slot reste à la View : elle en modifie les attributs, les classes, le style et la visibilité. `text()` sur un élément de slot, ou sur un élément qui en contient un, est refusé dans le handler (`ATTRIBUTED_CONTENT`) : l'unité échoue, rien n'est écrit. Une branche de `if` ou un élément de `each` d'un template qui retirerait un slot est refusé à l'engagement, et la zone reste intacte.
- Une View ne lit **jamais** le document : elle écrit des effets préparés. L'élément brut n'est pas exposé.

### 4.1 Rendu déclaratif : `get templates()`

`getUI` écrit depuis un handler (niveau **N1**) : rien n'est projeté avant le premier Event reçu. Pour qu'une zone soit rendue dès la création, puis suive le domaine sans code dans les handlers, la View la **déclare** dans `get templates()` ([5-rendu.md §7](../5-rendu.md#7-intégration-avec-la-view), [ADR-26](../../adr/ADR-26-souscription-view.md)). Le [guide du rendu](../../guides/RENDERING-GUIDE.md) montre les trois niveaux sur un exemple exécuté.

```typescript
const cartTemplates = {
  total: bind<TCartContract>()({
    template: totalText,             // TProjectionTemplate : create, setup, project
    query: "cart:summary",           // déclarée dans features.cart.queries
    params: null,                    // valeur, ou fonction des paramètres de création
    on: ["cart:changed"],            // Events déclarés dans features.cart.listens ; jamais vide
    select: (summary) => summary.total // optionnel : dérivation de présentation pure (A4.d)
  })
} as const;
type TCartTemplates = typeof cartTemplates;

class CartView extends View<TCartContract> implements TViewCallbacks<TCartContract, TCartTemplates> {
  override get templates(): TViewTemplates<TCartContract> { return cartTemplates; }
}
```

- **Forme** (`TViewTemplates<TContract>`) : `null` (aucun rendu déclaré) ; ou un binding par **clé UI**, le template remplissant l'élément de la clé (N2, îlots) ; ou `{ root: … }`, un template pour toute la part (N3). Les deux dernières formes s'excluent.
- **`bind<TContract>()`** construit un binding typé par le contrat : `query` parmi les Queries déclarées, `params` typés par elle, `on` parmi les Events écoutés, `select` qui reçoit le résultat. Le template reçoit le résultat de `select`, à défaut celui de la Query ; sans `query`, il est statique.
- **`bindLocal<TContract>()`** ajoute `local` : les clés de l'état local qui rejouent le binding ; `params` et `select` reçoivent aussi l'état local ([annexe B.5](#b5-réactivité-n2n3--bindings-qui-déclarent-local)).
- **Exécution.** Le framework lit la Query et appelle `create` à la création de la View, puis `project` à chaque Event de `on` (ou changement des clés de `local`), toujours comme un **effet** engagé après la validation de l'unité (C.3). Un handler n'appelle jamais `project` lui-même ([5-rendu.md §2.2](../5-rendu.md#22-template--délégation-totale-du-rendu)).
- **Hydratation ([ADR-39](../../adr/ADR-39-hydratation-mise-en-oeuvre.md)).** Sur une part rendue par le serveur, `setup` adopte les nœuds existants au lieu de `create` ; la première projection n'écrit que ce qui diffère.
- **Templates Pug.** Un template se compile depuis Pug (`tools/pug-compiler`, [5-rendu.md §4-§5](../5-rendu.md#4-principes-de-conception-du-compilateur)) : `each` devient une `ProjectionList` à clés (`data-item-id`), `if` une `ProjectionSwitch` ; l'élément cliqué d'une liste s'identifie par capture (§5, ADR-23).
- **Typage.** `implements TViewCallbacks<TContract, typeof templates>` exige un handler pour chaque Event écouté, sauf ceux qu'un binding cite dans `on` : le binding les traite (I82). La donnée que prépare `select` doit avoir exactement le type du template ; sinon l'erreur cite la dernière surcharge de `bind`, sans pointer la propriété fautive.

### 4.2 Élément rendu par un autre serveur : `uiElements.root`

Une page rendue par un serveur quelconque (PHP, Java, Python…) peut confier certaines régions à
Bonsai ([ADR-46](../../adr/ADR-46-element-racine-de-la-view.md)). La View ne les écrit pas : elle
**adopte** l'élément que le serveur a rendu dans son slot, désigné par `uiElements.root`.

```typescript
const fieldUi = {
  root: ui<HTMLElement>()(["click"]),                           // tout le champ
  input: ui<HTMLInputElement>()(["input"], { capture: ["value"] })
} satisfies TUIContract;
type TFieldUi = typeof fieldUi;
type TFieldContract = TViewContract<TFieldFeatures, TFieldUi, { fieldId: string }>;

class TextFieldView extends View<TFieldContract> {
  get uiEvents()   { return fieldUi; }
  get uiElements() { return { root: ".TextField", input: ".TextField-input" }; }  // pas de markup
  onRootClick(): void { this.getUI("root").attribute("data-state", "active"); }
}
```

| Règle | Comportement |
| --- | --- |
| `root` | Clé réservée du contrat UI : l'élément de la View, comme dans `templates.root`. Facultative dans `uiElements`. |
| Avec un sélecteur | L'élément est cherché **dans le slot attribué par le Composer**, jamais dans le document. Il doit y être unique et libre : ni une part, ni dans la part d'une autre View. Il devient la part de la View, sans enveloppe. |
| Sans sélecteur | `root` désigne l'élément créé par Bonsai. Utile pour les faits de toute la part. |
| `markup` | Exclusif de `uiElements.root` : l'un est le HTML produit par Bonsai, l'autre le HTML produit ailleurs. Les deux ensemble : `INVALID_ROOT`. |
| Faits | `root` désigne toute cible de la part. Il vient **après** les autres clés : un clic sur un bouton de la View va à la clé du bouton, un clic ailleurs à `root`. |
| `getUI("root")` | Écrit sur l'élément de la View (attributs, classes, texte), sous les mêmes gardes (I32). |
| Aucune mutation | Le noyau n'écrit rien sur l'élément adopté, ni sur le slot : l'appartenance est tenue en mémoire (H4). |
| Élément absent | La matérialisation échoue (`ROOT_ELEMENT_NOT_FOUND`), et la View est détruite logiquement (C.3). Une View à `root` n'est jamais créée côté client. |
| Plusieurs instances | Chaque entrée de composition porte son propre `root`, combiné au sélecteur de la View ([composer.md §2](composer.md#2-api)). |
| Behavior | Un Behavior n'a pas d'élément : il peut déclarer la clé `root`, pas lui donner de sélecteur (`INVALID_ROOT`). |

Les zones des templates d'une View à `root` s'hydratent par `setup()`, qui suppose la structure du
template : sur un HTML écrit librement, la View anime son élément par `getUI` et ses handlers (N1).

## 5. Faits de l'hôte

La View déclare à la description chaque événement hôte de `uiEvents` avec les sélecteurs de ses clés. Le noyau pose l'observateur sur sa part, et **seule** la View dont la part possède la cible admet un fait (A5.d) : la part la plus interne, sauf pour l'élément d'un slot, qui appartient à la View qui le porte (I40). L'admission est une donnée `{ type, ui }`, où `ui` est la première clé, dans l'ordre de déclaration, dont le sélecteur correspond à la cible ou à un ancêtre dans la part.

- **Données capturées (ADR-23).** Une clé déclare des noms à capturer : `ui<HTMLButtonElement>()(["click"], { data: ["itemId"] })`. À l'admission, le noyau lit pour chaque nom l'attribut `data-*` correspondant (`itemId` → `data-item-id`) sur l'ancêtre le plus proche de la cible qui le porte, dans la part ; à défaut, `null` (C.5). Le handler reçoit `fact.data.itemId` (`TFact<"itemId">`), une chaîne détachée : il ne relit jamais l'hôte. Une clé sans capture reçoit `data: {}`. Déclarer une capture sur une clé sans événement, ou un nom hors camelCase de lettres, est refusé à la description.
- **Valeurs d'un contrôle de formulaire ([ADR-44](../../adr/ADR-44-capture-des-saisies.md)).** Une clé déclare ce que portent ses faits : `ui<HTMLInputElement>()(["input"], { capture: ["value"] })`, `capture: ["checked"]` pour une case. Les noms permis dépendent de l'élément (`TCaptureFor` : `value` pour un input, un textarea ou un select, `checked` pour un input) ; un autre est refusé à la compilation, et à la description (`INVALID_CAPTURE`). À l'admission, le noyau lit la valeur sur l'élément de la clé : `fact.value` est une chaîne, `fact.checked` un booléen, détachés de l'hôte (C.5, I39). La View ne lit jamais le DOM : il n'y a pas de lecture par `getUI`.

- Un fait sur un élément sans clé, ou dont la clé ne déclare pas cet événement, est ignoré sans échec.
- Un fait survenu hors de la part de la View ne lui parvient pas.
- Le fait est **indépendant** (origine spontanée, droit de commander) s'il n'a pas été produit par une simulation instrumentée du modèle ; sinon il est corrélé et continue la réaction qui l'a simulé (C.4).
- Un raccourci de niveau document ou un clic hors View n'est admis par aucune View (18.30).
- **Action par défaut (D20).** Suivre un lien ou soumettre un formulaire n'est pas un effet de la View : l'hôte l'exécute après la propagation du fait, donc après les effets engagés. Une clé déclare son annulation, pour des événements qu'elle déclare : `ui<HTMLAnchorElement>()(["click"], { cancelDefault: ["click"] })`. Le noyau l'annule à la capture, avant le handler et quelle que soit l'issue de l'unité ; le handler n'en décide pas, il ne reçoit que la donnée `{ type, ui }`. L'annulation vaut pour les faits que la View admet sous cette clé, y compris sur un élément contenu dans celui de la clé, et pour toutes leurs occurrences : un clic avec modificateur (ouverture dans un autre onglet) est annulé aussi (18.36). Annuler l'événement d'une clé qui ne le déclare pas ne compile pas, et la description de la View le refuse.
- Un lien relayé à `router:navigate` **doit** déclarer l'annulation de son clic : sinon l'hôte charge l'adresse du lien après le relais, ce qui met fin à l'application.

## 6. Composition : slots et Composers

Une View peut contenir des emplacements où d'autres Views seront composées. Elle déclare `get composers()` : clé de slot → `{ slot, composer }`.

```typescript
get composers() {
  return {
    main: { slot: "[data-slot='main']", composer: MainComposer },
    side: { slot: "[data-slot='side']", composer: CartPanelComposer }
  } as const;
}
```

- `slot` est un sélecteur qui doit correspondre à **exactement un** élément de la part de la View (celui que produit `markup`) ; cet élément devient la part du Composer. Une clé de slot ne peut pas être une clé UI (D13).
- La View crée des **Composers seulement**, jamais d'autres Views (I36, D11). Le Composer décide quelles Views existent dans le slot ([composer.md](composer.md)).
- Créations, attributions et destructions appartiennent à l'unité qui les produit (G7). Détruire une View détruit ses descendants de bas en haut ; les contenus attribués reviennent au propriétaire du contenant (T3).
- Une projection de la View reçoit la part entière, contenu des slots compris : y écrire est interdit par revue, non par construction (§9).
- Un type unique de Composer par slot peut gérer 0..N Views hétérogènes (I37, ADR-18).

## 7. Contrats typés

Trois modules (ADR-14), puis leur composition :

```typescript
// Module 1 — Features (I81, I87 : clé d'objet = namespace)
const cartViewFeatures = {
  cart: { feature: CartFeature, listens: ["itemAdded"] as const, triggers: ["addItem"] as const, queries: ["itemCount"] as const }
} satisfies TFeatureContract;
type TCartViewFeatures = typeof cartViewFeatures;

// Module 2 — UI : événements (ADR-15) et sous-type d'élément ; helper curryfié (I85), `events` toujours présent (I86)
const cartViewUiEvents = {
  itemCount: ui<HTMLElement>()([]),
  addButton: ui<HTMLButtonElement>()(["click"])
} satisfies TUIContract;
type TCartViewUiEvents = typeof cartViewUiEvents;

// Module 3 — sélecteurs (ADR-21)
const cartViewUiElements = {
  itemCount: "[data-ui='itemCount']",
  addButton: "[data-ui='addButton']"
} satisfies TUIElements<TCartViewUiEvents>;

type TCartViewContract = TViewContract<TCartViewFeatures, TCartViewUiEvents>;

// Paramètres de création (ADR-18, A3.d) : troisième paramètre, facultatif (aucun par défaut)
type TProductFeatures = typeof productFeatures;
type TProductUiEvents = typeof productUiEvents;
type TProductViewContract = TViewContract<TProductFeatures, TProductUiEvents, { readonly productId: string }>;
```

- **Paramètres de création** : le troisième paramètre `TParams` de `TViewContract` déclare ce que la View attend de son Composer. `this.params` et la fonction `params` d'un binding de template le reçoivent typé ; le Composer doit le donner exactement : obligatoire si un champ est requis, interdit si la View n'en déclare pas, propriété inconnue ou de mauvais type refusée (`TViewParamsOf<TView>`, `TComposition`). Rien n'est vérifié à l'exécution : les params viennent d'un Composer, code typé ; un schéma valibot facultatif est une piste (ROADMAP).

- `TViewCallbacks<TContract>` = `TEventCallbacks<TContract>` & `TUICallbacks<TContract["ui"], TContract>` : les handlers requis, signatures comprises (I88). Un événement non listé dans `TEventsFor<TElement>` est rejeté (I89–I91).
- `context.trigger` et `context.query` sont typés par `TFlatTriggers`, `TFlatQueries`, `TCommandPayloadFor`, `TQueryParamsFor`, `TQueryResultFor` : une clé non déclarée, un mauvais payload ou un Event pris pour une Command sont des erreurs de compilation (I77).
- Le Channel n'est jamais manipulé par le consommateur : il nomme des **Features**, pas des jetons (I80).
- `TViewClass` est le type structurel d'une classe de View, utilisé par les Composers.
- `TUIContract` sans argument vaut `TUIEntry<HTMLElement, …>` : seuls les événements communs y sont assignables ; un sous-type d'élément porte ses propres événements via `ui<TElement>()`.

## 8. Cycle de vie

Passif : une View n'a ni `mount()` ni hook de cycle de vie. Elle naît quand son Composer la crée (sa description entre au noyau, son `markup` est projeté, ses Composers sont créés dans l'unité du créateur) et meurt quand le Composer la détruit ou que son parent finit. Ses abonnements, ses observateurs d'hôte et sa part prennent fin avec elle ; sa part est restituée à son contenant.

Une View dont l'élément n'a pas pu être créé (matérialisation de sa part en échec ou non tentée) est **détruite par son Composer**, avec sa descendance : la matérialisation est un effet du Composer (D12), qui en reçoit le bilan (`$effects`, C.3) ; la racine ne la détruit pas à sa place (A1.b). Aucune unité n'échoue ; le prochain Event déclaré du Composer relance `resolve`, qui la recrée ([composer.md](composer.md) §2).

## 9. Limites connues

- Une View dont la part n'a pas été matérialisée n'a jamais d'élément : la matérialisation d'une part n'est préparée qu'une fois, à son attribution, et rien ne la reprend si l'élément apparaît plus tard dans le document.

---

## Annexe A — Templates de rendu (conception d'origine)

> 📜 **Remplacée par le livré.** Le rendu par templates est spécifié dans [5-rendu.md](../5-rendu.md) ([ADR-22](../../adr/ADR-22-pdr.md), [ADR-26](../../adr/ADR-26-souscription-view.md)), qui fait foi. Cette annexe garde la conception d'origine pour son raisonnement ; deux choses y sont abandonnées : `TProjectionRead` — la valeur d'une saisie arrive avec le fait ([ADR-44](../../adr/ADR-44-capture-des-saisies.md)) — et la syntaxe `@ui.xxx` en Pug.

### 4.5 get templates() — Trois modes de rendu

> ⚠️ **Type d'origine, périmé.** Le livré est décrit au [§4.1](#41-rendu-déclaratif--get-templates) : `TViewTemplates<TContract>`, bindings construits par `bind<TContract>()` et `bindLocal<TContract>()`.

La View déclare ses templates de projection via `get templates()`.
Trois modes **mutuellement exclusifs** :

```typescript
/**
 * Mode A : null — pas de template.
 *   La View utilise getUI() manuellement dans ses handlers.
 *
 * Mode B : { root: Binding } — template complet.
 *   La couverture de rendu reste limitée à la part de la View :
 *   contenu des slots attribués exclu, racine non remplaçable (I32).
 *   Aucune autre clé autorisée.
 *
 * Mode C : { [Key in keyof TUI]?: Binding } — fragments (îlots).
 *   Chaque clé est un @ui déclaré dans `uiEvents` (TUIContract, ADR-14).
 *   Le template couvre le contenu INTÉRIEUR autorisé de l'élément @ui,
 *   hors contenu des slots attribués ; aucun transfert d'autorité.
 *   Le reste du DOM serveur est intouché.
 *   La clé `root` est interdite (réservée au Mode B).
 */
// Données d'un template (ADR-26, 5-rendu.md §7) : une Query déclarée,
// relancée par les Events listés dans `on` ; sans `query`, template statique.
type TViewTemplateBinding<TData = unknown> = {
  template: TProjectionTemplate<any, TData>;
  query?: string;                      // "ns:query", déclarée dans features[ns].queries
  params?: unknown;                    // valeur, ou fonction (paramètres de création, état local si `local`)
  on?: readonly string[];              // "ns:event" ⊂ features[ns].listens ; avec `query`, `on` ou `local` non vide
  local?: readonly string[];           // clés de l'état local qui rejouent le binding (annexe B.5)
  select?: (result: unknown, local?: unknown) => TData; // dérivation de présentation pure (A4.d)
};

type TViewTemplates<TUI extends TUIContract = TUIContract> =
  | null                                                 // Mode A
  | { root: TViewTemplateBinding }                       // Mode B
  | { [Key in keyof TUI & string]?: TViewTemplateBinding }; // Mode C
```

> **Regle normative** : des qu'une zone est déclarée dans `get templates()`,
> le rendu de cette zone est delegue au framework via `template.project()`.
> Un handler View ne doit pas appeler `template.project()` manuellement pour
> cette même zone (coherence avec 5-rendu.md §2.2).

### 4.6 TProjectionTemplate

Un template (`TProjectionTemplate`, ✅ strate 1c, lot 2) expose trois fonctions ;
le compilateur Pug les générera (lot 4), elles s'écrivent aujourd'hui à la main :

```typescript
type TProjectionTemplate<TData = unknown, TNodes = unknown> = {
  /** Crée le contenu de la zone depuis les données (SPA) ; inséré dans le conteneur. */
  create(data: TData): Node;

  /** Localise les noeuds dynamiques dans le conteneur ; retourne leurs références. */
  setup(container: HTMLElement): TNodes;

  /** Mutations DOM chirurgicales depuis les données, gardées par noeud. */
  project(nodes: TNodes, data: TData): void;
}
```

Ces fonctions ne s'exécutent qu'à l'engagement, après validation de l'unité
(C.3) : la View ne détient aucun élément de l'hôte pendant ses traitements. Le
conteneur est la part elle-même (`root`) ou l'élément de la clé UI, résolu à
l'engagement. À la création, le framework insère `create(data)` dans le
conteneur puis appelle `setup()` ; les références sont conservées par
conteneur et rétablies par `setup()` si elles manquent. L'adoption d'une part
pré-rendue par `setup()` seul relève de la strate 2c (ADR-24).

### 4.7 Templates partiels Mode C — Syntaxe PugJS `@ui.xxx`

En Mode C, le developpeur ecrit un ou plusieurs **fragments PugJS** qui ciblent
chacun un `@ui` spécifique. Le reste du DOM serveur est intouche.

La syntaxe historique `@ui.xxx` dans le `.pug` délimite une couverture de rendu intérieur, pas un propriétaire distinct. La View reste propriétaire de sa part ; un fragment ne dispose jamais du contenu de slots attribué aux Composers. Avant tout retrait d'un élément slot, la View détruit le Composer concerné et récupère ce contenu (§6), puis prépare la projection physique post-validation.

```pug
_data
  isLogged Boolean
  username String
  itemCount Number

@ui.loginContainer
  if data.isLogged
    p.welcome Bonjour #{data.username}
    button.logout(type="button") Deconnexion
  else
    form.login-form
      input.login-input(type="text" placeholder="Identifiant")
      button.login-submit(type="button") Connexion

@ui.cartBadge
  span.count= data.itemCount
  if data.itemCount > 0
    span.badge-dot
```

Le compilateur génère un fichier `.template.ts` contenant un `TProjectionTemplate`
par `@ui` déclaré, avec l'analyse de dependance sur `data.*` :

- Noeuds **statiques** -> ignores (existent dans le DOM serveur)
- Noeuds **dynamiques** -> inclus dans `setup()` + `project()`
- Noeuds **conditionnels** (`if/else`) -> gestion de bascule de branche

Usage dans la View (pattern modulaire ADR-14) :

```typescript
import {
  View, ui,
  type TViewContract, type TViewCallbacks,
  type TUIContract, type TUIElements,
} from '@bonsai/view';
import type { TFeatureContract } from '@bonsai/feature';
import { AuthFeature } from '../Auth/auth.feature';
import { CartFeature } from '../Cart/cart.feature';
import {
  loginContainerTemplate,
  cartBadgeTemplate,
} from './AccountView.template';

// ═══ Étape 1 — Module Features (channel par Feature) ═══

const accountViewFeatures = {
  auth: {
    feature:  AuthFeature,
    listens:  ['stateChanged']  as const,
    triggers: ['login', 'logout'] as const,
    queries:  ['session']        as const,
  },
  cart: {
    feature:  CartFeature,
    listens:  ['itemAdded', 'itemRemoved'] as const,
    triggers: []                            as const,
    queries:  ['itemCount']                 as const,
  },
} satisfies TFeatureContract;

// ═══ Étape 2 — Module UI events (TUIContract typé via ui<TElement>()) ═══

const accountViewUiEvents = {
  loginContainer: ui<HTMLDivElement>()([]),                    // pas d'event direct — couvert par template
  loginInput:     ui<HTMLInputElement>()(["input"], { capture: ["value"] }), // fact.value (ADR-44)
  loginButton:    ui<HTMLButtonElement>()(['click']),
  logoutButton:   ui<HTMLButtonElement>()(['click']),
  cartBadge:      ui<HTMLSpanElement>()([]),                   // couvert par template
  nav:            ui<HTMLElement>()(['click']),
} satisfies TUIContract;
type TAccountViewUiEvents = typeof accountViewUiEvents;

// ═══ Étape 3 — Module sélecteurs CSS (overridable ADR-21) ═══

const accountViewUiElements = {
  loginContainer: '.AccountView-loginZone',
  loginInput:     '.AccountView-loginInput',
  loginButton:    '.AccountView-loginButton',
  logoutButton:   '.AccountView-logoutButton',
  cartBadge:      '.AccountView-cartBadge',
  nav:            '.AccountView-nav',
} satisfies TUIElements<TAccountViewUiEvents>;

// ═══ Étape 4 — Type composé ═══

type TAccountViewContract = TViewContract<
  typeof accountViewFeatures,
  typeof accountViewUiEvents
>;

// ═══ Étape 5 — Classe (un générique, un implements) ═══

class AccountView
  extends View<TAccountViewContract>
  implements TViewCallbacks<TAccountViewContract>
{
  get features()   { return accountViewFeatures;   }
  get uiEvents()   { return accountViewUiEvents;   }
  get uiElements() { return accountViewUiElements; }

  // Mode C — seules les zones réactives ont un template
  get templates() {
    return {
      loginContainer: {
        template: loginContainerTemplate,
        query: 'auth:session',
        on: ['auth:stateChanged'],
        select: (session) => ({ isLogged: session.isLogged, username: session.username }),
      },
      cartBadge: {
        template: cartBadgeTemplate,
        query: 'cart:itemCount',
        on: ['cart:itemAdded', 'cart:itemRemoved'],
        select: (itemCount) => ({ itemCount }),
      },
      // pas de `nav` → la nav est SSR pur, aucune projection
    };
  }

  // ── Channel handlers : facultatifs ici, chaque Event écouté figure dans le `on`
  //    d'un binding (I82 amendé, ADR-26) ; un handler reste possible pour un effet N1.

  // ── DOM handlers (I48 UI — imposés par TViewCallbacks) ──────────────────
  // loginInput n'a PAS de template → getUI retourne TProjectionNode<HTMLInputElement>
  onLoginButtonClick(_fact: TFact, context: TFactContext<TAccountViewContract>): void {
    // La saisie arrive avec son fait (onLoginInputInput → localState), jamais relue dans le DOM (ADR-44, I39).
    context.trigger('auth:login', { username: context.local.username, password: '' });
  }

  onLogoutButtonClick(_fact: TFact, context: TFactContext<TAccountViewContract>): void {
    context.trigger('auth:logout', null);
  }

  onNavClick(_fact: TFact): void { /* ... */ }

  // loginContainer a un template → getUI('loginContainer').text('...') est refusé (TEMPLATE_OWNED_KEY, I41)
}
```

> **Séparation des responsabilités** :
>
> ```text
> .view.ts      = QUOI    → modules `features` / `uiEvents` / `uiElements`, handlers, templates()
> .template.pug = COMMENT → logique de rendu (projections, conditions, boucles)
> ```
>
> En Mode C, le DOM serveur fournit le support initial de présentation ; il ne détermine ni les existences logiques ni la validité des attributions.
> Les fragments `.pug` ne décrivent que les **îlots réactifs**.
> Le reste du HTML (nav, footer, contenu statique) est 100% SSR, intouché.

---

## Annexe B — `localState`

> ✅ **Livré en strate 2a** — décision : [ADR-17](../../adr/ADR-17-local-state.md). La partie d'un Behavior est livrée en strate 2b. Les bindings qui lisent l'état local s'écrivent avec `bindLocal<TContract>()`.

### B.0 Principe

L'état local est une **ressource interne de la View** (théorie 16.5) : déclaré par
son contrat, initialisé dans l'unité de son créateur (§2.5), modifié pendant tout
traitement autorisé, Event compris (18.28), défait avec l'unité (G7), détruit avec
la View (T3). Il n'est lu ni modifié par aucun autre composant, ne transite par
aucun Channel et n'ouvre aucun droit de Command. L'état utilisé par un Behavior en
est une **partie**, sans propriétaire ni cycle de vie distincts (strate 2b, [behavior.md §2.5](behavior.md#25-localstate)).

Il est manipulé **par le contexte** du handler, jamais par un champ de la classe :
pas de `this.local`, pas de `this.updateLocal`.

### B.1 Arbre de décision : localState vs domain state

```text
Q1. Ce state pourrait-il intéresser un autre composant ?
    |   (autre View, Feature ; un Behavior n'est pas un composant)
    +-- OUI --> domain state (Feature + Entity + Channel) : la View ne diffuse rien (I42.4)
    +-- NON --> Q2

Q2. Ce state doit-il survivre à la destruction de la View ?
    +-- OUI --> domain state
    +-- NON --> localState (ADR-17) : étape d'un wizard, isEditing, erreurs d'un formulaire
```

> **Critère de migration** (I42) : dès qu'un autre composant doit observer la donnée,
> elle **DOIT** migrer vers Feature + Entity.

### B.2 Contrat et déclaration

```typescript
type TViewContract<TFeatures, TUI, TParams = {}, TLocal extends TLocalState = never> = {
  readonly features: TFeatures;
  readonly ui: TUI;
  readonly params: TParams;
  readonly local: TLocal;
};

/** Objet à clés de premier niveau, valeurs sérialisables (Immer, comme l'Entity). */
type TLocalState = Record<string, TJsonSerializable>;
```

- `get localState(): TContract["local"]` renvoie l'état initial. Il est évalué **une fois**, à la création de la View, dans l'unité de son créateur ; aucun callback N1 n'est appelé à l'initialisation.
- Une View dont le contrat ne déclare pas `local` n'a ni `localState`, ni `context.local`, ni `context.updateLocal` : leur usage est une erreur de compilation.

### B.3 Lecture et écriture

| Contexte | `context.local` | `context.updateLocal(recipe)` |
| --- | --- | --- |
| Fait de l'hôte — `TFactContext` | ✅ lecture gelée | ✅ |
| Event d'une Feature — `TEventContext` | ✅ lecture gelée | ✅ (18.28) |
| Callback `onLocal{Key}Updated` — `TLocalContext` | ✅ lecture gelée | ❌ absent du type |

- `updateLocal(recipe)` applique une recipe Immer sur un brouillon de l'état ; `context.local` reflète aussitôt le nouvel état.
- Chaque `updateLocal` est **journalisé dans l'unité** : un échec de l'unité restaure l'état antérieur (G7).
- Une valeur de `context.local` peut être transmise, figée, dans une Command autorisée (D18).

### B.4 Réactivité N1 : `onLocal{Key}Updated`

```typescript
type TLocalUpdate<TValue> = { readonly actual: TValue; readonly previous: TValue };

// TLocalKeyHandlerName<"currentStep"> -> "onLocalCurrentStepUpdated"
type TLocalKeyHandlerName<TKey extends string> = `onLocal${Capitalize<TKey>}Updated`;
```

- Appelé **en fin de handler**, une fois par clé de premier niveau dont la valeur a changé (comparaison par référence entre l'état du début et celui de la fin du handler), avec `{ actual, previous }`.
- Facultatif : une clé sans callback ne déclenche rien en N1.
- Son contexte, `TLocalContext`, offre `local` et `query` ; ni `updateLocal` (pas de boucle) ni `trigger`. Ses projections `getUI()` sont des effets préparés, engagés après validation (C.3).

### B.5 Réactivité N2/N3 : bindings qui déclarent `local`

Un binding de template (§4.5) déclare les clés locales dont il dépend, par une liste typée sur `keyof TContract["local"]` :

```typescript
get templates() {
  return {
    page:  bindLocal<TContract>()({
      template: pageTemplate,
      query:    "catalog:products",
      params:   (viewParams, local) => ({ page: local.page }),
      on:       ["catalog:productsChanged"],
      local:    ["page"],
      select:   (products, local) => ({ products, page: local.page }),
    }),
    steps: bindLocal<TContract>()({ template: stepsTemplate, local: ["step", "errors"] }), // données = état local
  };
}
```

- En fin de handler, après les callbacks N1, chaque binding dont une clé `local` a changé est **rejoué entièrement** : Query (paramètres recalculés), `select`, comparaison superficielle, projection.
- Un binding Query qui déclare `local` reçoit l'état local en second argument de `params` et de `select`. Un binding qui ne le déclare pas ne le reçoit pas et n'est jamais rejoué pour un changement local.
- Un binding Query déclare `on`, `local` ou les deux, l'un au moins non vide.
- Un binding **sans Query** déclare `local` obligatoirement ; ses données sont l'état local, éventuellement dérivé par `select(local)`.
- L'ancien `data.local` injecté dans toutes les données (`NamespacedData`) est abandonné (ADR-26) ; `local` reste une clé réservée (I57).

### B.6 Cycle de vie

| Phase | Comportement |
| --- | --- |
| Création | `localState` évalué dans l'unité du créateur ; une création abandonnée ne publie aucun état |
| Traitement | Modifié par `updateLocal` ; N1 puis N2/N3 en fin de handler |
| Échec de l'unité | Chaque `updateLocal` de l'unité est défait (G7) |
| Destruction annulée | État et occurrence conservés, sans réinitialisation |
| Destruction validée | L'état prend fin avec la View — pas au détachement ; une nouvelle View a un nouvel état |

Le localState **n'est pas** dans le snapshot des Entities ([devtools](../devtools.md)).

### B.7 Exemple

```typescript
type TWizardLocal = { step: number; errors: string[] };
type TWizardFeatures = typeof wizardFeatures;
type TWizardUi = typeof wizardUi;
type TWizardContract = TViewContract<TWizardFeatures, TWizardUi, {}, TWizardLocal>;

class WizardView extends View<TWizardContract> implements TViewCallbacks<TWizardContract> {
  get features()   { return wizardFeatures; }
  get uiEvents()   { return wizardUi; }
  get uiElements() { return wizardUiElements; }
  get localState() { return { step: 0, errors: [] }; }
  get templates()  { return { errorList: { template: errorListTemplate, local: ["errors"] } }; }

  onNextButtonClick(_fact: TFact, context: TFactContext<TWizardContract>): void {
    context.updateLocal(draft => { draft.step += 1; draft.errors = []; });
  }

  onSubmitButtonClick(_fact: TFact, context: TFactContext<TWizardContract>): void {
    context.trigger("wizard:submit", { step: context.local.step });   // valeur figée (D18)
  }

  onWizardSubmitRejectedEvent({ errors }, context: TEventContext<TWizardContract>): void {
    context.updateLocal(draft => { draft.errors = errors; });          // permis sur un Event (18.28)
  }

  onLocalStepUpdated({ actual }: TLocalUpdate<number>, _context: TLocalContext<TWizardContract>): void {
    this.getUI("stepIndicator").attr("data-step", String(actual));
  }
}
```

---

---

## Lecture suivante

→ [Composer](composer.md) — qui crée et détruit les Views · [Foundation](foundation.md)

# Conventions de typage

> 🟢 **Aligné sur le code livré (4 novembre 2026).** Les types cités sont ceux de `packages/*/src`. En cas d'écart, la [théorie](../../theorie.md) prévaut ([règle de confiance](../../README.md#règle-de-confiance-et-dalignement)).


> **Préfixes, contraintes, patterns TypeScript fondamentaux du framework Bonsai**

[← Retour a l'index](../README.md)

---

## 1. Objectifs

> Le cycle de vie des composants, le protocole de transport (racine du noyau) et les metas sont traités
> ailleurs ([feature.md §5](../3-couche-abstraite/feature.md#5-démarrage-et-dépendances),
> [communication.md](../2-architecture/communication.md), [metas.md](../2-architecture/metas.md)).

1. **Definir** la convention de prefixage des types (`T`, quand l'utiliser — §2)
2. **Trancher** `type` vs `interface` dans le code Bonsai (§3)
3. **Enoncer** les contraintes globales de typage (inference, exports — §4)
4. **Documenter** les patterns TypeScript avances utilises pour la validation
   compile-time des handlers (mapped types, template literal types,
   `UnionToIntersection` — §5)
5. **Repertorier** les invariants de contrats TypeScript spécifiques a l'API
   (I46–I56 — §6), complementaires aux invariants architecturaux d'ensemble
   ([reference/invariants.md](../reference/invariants.md))

### Philosophie : Types d'abord, récompense ensuite

Bonsai epouse pleinement les capacites de TypeScript. Le workflow de
developpement repose sur un investissement initial en typage qui se
rembourse integralement en DX — et ce pour **chaque composant** :

```text
+------------------------------------------------------------------+
|  1. DECLARER LES TYPES (le contrat)                              |
|                                                                   |
|     Feature / Entity                                              |
|       -> TChannelDefinition : Commands, Events, Queries types     |
|       -> Entity<TStructure> : etat jsonifiable (TJsonSerializable) |
|                                                                   |
|     View / Behavior (pattern modulaire ADR-14)                  |
|       -> TFeatureContract : map { ns -> { feature, listens, ... }}|
|       -> TUIContract      : map { uiKey -> ui<TElement>()(events) }    |
|       -> TUIElements<TUI> : map { uiKey -> selecteur CSS }        |
|       -> TViewContract<TFeatures, TUI> : { features; ui }           |
|                                                                   |
|  2. IMPLEMENTER LA CLASSE                                         |
|     Feature -> extends Feature<TEntityClass, TChannel, TSelfNamespace>|
|            -> static channel: TChannelToken<TChannel, TSelfNamespace> |
|            -> handlers onXxxCommand/Query auto-decouverts (I48)   |
|     View   -> extends View<TViewContract<TFeatures, TUI>>                   |
|            -> implements TViewCallbacks<TContract>  (I88, ADR-14)     |
|                                                                   |
|  3. RECOMPENSE AUTOMATIQUE                                        |
|     Feature -> handlers onXXXCommand/Event/Query auto-types       |
|            -> payloads types, retours verifies compile-time        |
|     View   -> handlers on{NS}{Event}Event imposes par TContract.features|
|            -> handlers on{UIKey}{DomEvent} imposes par TContract.ui     |
|            -> getUI(k): TProjectionNode<TElement> (TElement extrait du TUIEntry)|
|     Tous   -> Refactoring : renommer un symbole = erreur partout  |
|            -> Zero runtime surprise : tout verifie au build       |
+------------------------------------------------------------------+
```

> **Principe** : de la rigueur et de la discipline au depart, mais a l'arrivee
> le compilateur travaille pour le developpeur — sur _toute_ la surface de l'API.
> Les CSS selectors, les selecteurs DOM, les valeurs d'attribut sont des
> details d'implementation. Les contrats de type sont la source de verite.

---

## 2. Préfixes de types

> **Critère** : ce n'est **pas** « type structurel vs type calculé
> (mapped/conditional) » — `TCommandCallbacks`, `TListenCallbacks`,
> `TChannelCallbacks`, `TFeatureCallbacks` sont des mapped/conditional types et
> portent le préfixe `T`. Le critère est la
> **surface developpeur** : un type que le developpeur ecrit explicitement
> dans son code applicatif (signature de classe, `implements`, annotation)
> porte `T`, même si son implementation est un mapped/conditional type. Un
> type qui n'est que de la plomberie type-level interne — jamais nomme
> directement par le developpeur, seulement compose par d'autres types —
> n'en porte pas.

| Categorie | Préfixe | Regle | Exemples |
| --- | --- | --- | --- |
| **Types de la surface developpeur** — ecrits explicitement dans le code applicatif (signatures, `implements`, payloads, state), qu'ils soient structurels ou calcules (mapped/conditional) | `T` | **DOIT** | `TChannelDefinition`, `TEntityEvent`, `TFeatureCallbacks`, `TCommandCallbacks`, `TListenCallbacks`, `TViewCallbacks` |
| **Types de plomberie type-level** — jamais ecrits directement par le developpeur, uniquement composes en interne par d'autres types exportes | — | **NE DOIT PAS** | `StrictManifest`, `ValidatedManifest`, `CamelCase`, `CamelCaseNamespace`, `UnionToIntersection`, `HasNoDuplicates`, `ExtractElement` |
| **Classes** | — | **NE DOIT PAS** | `Feature`, `Entity`, `Application` |

> **Justification** : le préfixe `T` signale au developpeur « ceci est un
> contrat que vous manipulez directement ». Un type de plomberie interne n'a
> pas besoin de ce signal : le developpeur ne l'ecrit jamais lui-même, il en
> beneficie seulement a travers un type de surface qui le compose (ex.
> `StrictManifest<TManifest>` n'est jamais tape a la main dans une signature de
> Feature — seul `satisfies StrictManifest<AppManifest>` l'invoque une fois,
> au point du manifest).
>
> Il n'y a pas de types « namespace-scoped » (`Cart.Channel`, `Cart.State`) :
> pas de wrapper `namespace` TypeScript (ADR-14 ; voir I73, I74).

---

## 3. `type` plutot que `interface`

Bonsai utilise systematiquement `type` au lieu de `interface` pour toutes
les definitions de types. Raison : un `type` est **clos** — il ne peut pas
être etendu par déclaration merging, ni reouvert accidentellement depuis
un autre fichier. C'est un contrat grave dans le marbre.

```typescript
// ✅ Bonsai — type clos
type TMessageMetas = {
  readonly messageId: string;
  readonly correlationId: string;
};

// ❌ Pas dans Bonsai — interface ouverte
interface IMessageMetas {
  readonly messageId: string;
  readonly correlationId: string;
}
// N'importe quel fichier peut faire :
// interface IMessageMetas { extraField: string; }  <-- extension silencieuse
```

> **Règle** : `interface` n'est jamais utilisé dans le code Bonsai, **y compris
> pour le type-manifest applicatif** : `export type AppManifest = { cart: unknown; user: unknown }`
> (ADR-08).
> Les seules exceptions sont les `implements` sur les classes,
> qui utilisent des `type` (TypeScript le permet nativement).

---

## 4. Contraintes globales

- TypeScript **strict mode** tenu pour le code applicatif : les paquets et les tests compilent sous `strict` (`tsconfig.strict.json`, vérifié en CI, [ADR-14](../../adr/ADR-14-contrats-types.md)). Les traitements des contrats s'écrivent en méthodes, pour rester bivariants sous `strictFunctionTypes`.
- Pas de `any` — `unknown` si nécessaire
- Generiques **contraints** (`extends`) plutot que libres
- **Inference maximale** — le developpeur déclare le minimum, le framework infere le reste
- Les types publics sont exportes, les types internes ne le sont pas

---

## 5. Patterns TypeScript fondamentaux

Le système de types de Bonsai repose sur des patterns TypeScript avances
utilises pour garantir la coherence a la compilation.

### 5.1 Template literal types — extraction de noms de méthodes

Conversion d'un nom de message en nom de méthode handler :

```typescript
/**
 * Convertit un nom de message en nom de methode handler.
 * "addItem" + "Command" -> "onAddItemCommand"
 *
 * Utilise les template literal types pour generer les noms
 * de methodes a partir des 3 suffixes (Command, Event, Query).
 */
type ExtractHandlerName<
  TMessageName extends string,
  TSuffix extends "Command" | "Event" | "Query"
> = `on${Capitalize<TMessageName>}${TSuffix}`;

/**
 * Pour les Events cross-Channel, prefixe le namespace source :
 * "inventory" + "stockUpdated" + "Event" -> "onInventoryStockUpdatedEvent"
 */
type ExtractCrossChannelHandlerName<
  TNamespace extends string,
  TEventName extends string
> = `on${Capitalize<TNamespace>}${Capitalize<TEventName>}Event`;

/**
 * Pour les notifications Entity per-key (ADR-09) :
 * "items" + "EntityUpdated" -> "onItemsEntityUpdated"
 * "total" + "EntityUpdated" -> "onTotalEntityUpdated"
 *
 * Inspire du pattern Marionette.js Model `change:key`,
 * adapte a la convention onXXX auto-decouverte (ADR-09).
 */
type ExtractEntityKeyHandlerName<TKey extends string> =
  `on${Capitalize<TKey>}EntityUpdated`;
```

> Ces alias nomment la construction ; le code livré l'écrit en ligne dans ses
> mapped types. Seul `TChannelHandlerName<TNamespace, TEventName>` est exporté par `@bonsai/feature`.

### 5.2 Mapped types — handlers requis dérivés du contrat (ADR-09, ADR-14)

Le développeur déclare le `TChannelDefinition` ; des mapped types en dérivent
les signatures de handlers attendues, que `implements` impose. Types **exportés
et testés** (`packages/feature/src/handlers/feature.callbacks.types.ts`) :

```typescript
// Handlers Command REQUIS — un par clé de TChannel["commands"] ; reçoivent le contexte de l'unité,
// typé par les dépendances déclarées (P2, I17)
type TCommandCallbacks<TChannel extends TChannelDefinition, TEntity extends TAnyEntity, TDependencies> = {
  [CommandName in keyof TChannel["commands"] & string as `on${Capitalize<CommandName>}Command`]: (
    payload: TChannel["commands"][CommandName],
    context: TFeatureContext<TChannel, TEntity, TDependencies>
  ) => void;
};

// Handlers Query REQUIS — un par clé de TChannel["queries"] ; contexte en lecture seule (A3.g)
type TQueryCallbacks<TChannel extends TChannelDefinition, TDependencies> = {
  [QueryName in keyof TChannel["queries"] & string as `on${Capitalize<QueryName>}Query`]: (
    params: TChannel["queries"][QueryName]["params"],
    context: TFeatureQueryContext<TDependencies>
  ) => TChannel["queries"][QueryName]["result"];
};

// Handlers Event cross-Channel REQUIS — un par (token, event) des `listens` des dépendances.
// UnionToIntersection est OBLIGATOIRE (sans lui, TS produit une union que
// `implements` refuse — TS2422). Tous ces handlers sont requis (pas de
// Partial<>) : `listens` ne déclare que les Channels réellement écoutés.
type TListenCallbacks<TChannel extends TChannelDefinition, TEntity extends TAnyEntity, TDependencies> =
  UnionToIntersection<
    TListenedTokens<TDependencies>[number] extends infer Token
      ? Token extends TChannelToken<infer Definition, infer Namespace>
        ? {
            [EventName in keyof Definition["events"] &
              string as `on${Capitalize<Namespace & string>}${Capitalize<EventName>}Event`]: (
              payload: Definition["events"][EventName],
              context: TFeatureContext<TChannel, TEntity, TDependencies>
            ) => void;
          }
        : never
      : never
  >;

// Le contrat complet d'une Feature concrète (ADR-09, I92) :
type TFeatureCallbacks<TChannel, TEntity = TAnyEntity, TDependencies = TNoFeatureDependencies> =
  & TCommandCallbacks<TChannel, TEntity, TDependencies>
  & TQueryCallbacks<TChannel, TDependencies>
  & TListenCallbacks<TChannel, TEntity, TDependencies>;
```

```typescript
// Fusion d'une union d'objets en intersection (@bonsai/types)
type UnionToIntersection<TUnion> =
  (TUnion extends unknown ? (member: TUnion) => void : never) extends (member: infer Intersection) => void ? Intersection : never;
```

> Le second paramètre est le contexte de l'unité ; il expose le contexte causal en lecture seule, `context.cause` (ADR-04). `TListenCallbacks`
> dérive des `listens` des dépendances renvoyées par `get dependencies()` (I93).
> Les contextes portent un marqueur de type des `queries` déclarées, sans existence à
> l'exécution : les paramètres de méthode étant bivariants, il rend incompatibles deux
> contextes aux `queries` différentes, si bien qu'un handler annoté avec d'autres
> dépendances est refusé par `implements` (TS2416). Les handlers de notification
> Entity `on{Key}EntityUpdated` n'ont pas de type d'imposition : une clé inconnue
> est détectée au bootstrap seulement (I53, I96). Voir
> [feature.md §7](../3-couche-abstraite/feature.md#7-contrats-typés)
> pour l'exemple complet et [reference/invariants.md I92](../reference/invariants.md)
> pour la portée exacte de la garantie (compile-time uniquement).
>
> Côté View, le type frère est `TChannelCallbacks<TContract extends TFeatureContract>`
> (même fichier) — dérive les handlers `on{NS}{Event}Event` requis depuis
> `features[namespace].listens`, en s'appuyant sur `TEventPayloadFor<TContract, TKey>` pour
> typer chaque payload ; `TViewCallbacks<TContract>` (`@bonsai/view`) y ajoute le
> contexte `TEventContext` et les handlers de faits `(fact, context: TFactContext)`.

### 5.3 Infer et conditional types — extraction des payloads

Un consommateur (View, Composer) nomme un message par une clé
namespacée `"ns:nom"`. Quatre extracteurs en déduisent le type depuis son
`TFeatureContract`, en passant par le token de la Feature référencée :

```typescript
// Décompose "ns:nom", lit TChannel via TContract[namespace]["feature"]["channel"], renvoie le type
type TCommandPayloadFor<TContract extends TFeatureContract, TKey extends string>;  // commands[nom]
type TEventPayloadFor<TContract extends TFeatureContract, TKey extends string>;    // events[nom]
type TQueryParamsFor<TContract extends TFeatureContract, TKey extends string>;     // queries[nom]["params"]
type TQueryResultFor<TContract extends TFeatureContract, TKey extends string>;     // queries[nom]["result"]

// Exemple de mécanique (TCommandPayloadFor)
type TCommandPayloadFor<TContract extends TFeatureContract, TKey extends string> =
  TKey extends `${infer Namespace}:${infer CommandName}`
    ? Namespace extends keyof TContract
      ? TContract[Namespace]["feature"]["channel"] extends TChannelToken<infer Definition, Namespace>
        ? CommandName extends keyof Definition["commands"] ? Definition["commands"][CommandName] : never
        : never
      : never
    : never;
```

Une clé hors contrat donne `never` : l'appel `context.trigger(key, payload)` est alors
rejeté à la compilation (I77, I87).

```typescript
/** Forme d'un intent : `ns:verbe` (ADR-12). */
type TIntentForm = `${string}:${string}`;

/** N'importe quelle Entity, quels que soient son état et ses intents (défaut de `Feature`). */
type TAnyEntity = Entity<TJsonSerializable, any>;

/** Structure d'état d'une classe Entity concrète (ADR-09). */
type TEntityState<TEntity extends TAnyEntity> =
  TEntity extends Entity<infer State, any> ? State : never;

/** Liste fermée des intents d'une classe Entity concrète (ADR-12). */
type TEntityIntent<TEntity extends TAnyEntity> =
  TEntity extends Entity<TJsonSerializable, infer Intent> ? Intent : never;

type TCartState = TEntityState<CartEntity>;
```

---

## 6. Invariants de contrats TypeScript (I46–I56)

> Invariants spécifiques à l'API, complémentaires aux invariants architecturaux (I1–I45, I57, I58)
> définis dans [reference/invariants.md](../reference/invariants.md).
>
> Les identifiants sont stables ; un invariant dont la règle a évolué est
> réécrit en place.

| # | Invariant | Principe |
| --- | --- | --- |
| **I46** | `TStructure` d'une Entity est contraint à `TJsonSerializable` — pas de classes, pas de fonctions ; les cycles de valeurs ne sont pas détectables par le type ([registre](../../invariants/P1.yaml), ADR-10) | → [Entity §2](../3-couche-abstraite/entity.md) |
| **I47** | _Fusionné dans I73_ — identifiant conservé comme alias ([registre](../../invariants/P9.yaml)) | → [reference/invariants.md I73](../reference/invariants.md) |
| **I48** | Les handlers sont des méthodes conventionnelles `on<Name><Command\|Event\|Query>` — le framework les découvre et les câble automatiquement (ADR-09) | → [Feature §4](../3-couche-abstraite/feature.md) |
| **I49** | _Fusionné dans I74_ — identifiant conservé comme alias ; précision conservée : pas de wrapper `namespace` TypeScript ([registre](../../invariants/P9.yaml)) | → [reference/invariants.md I74](../reference/invariants.md) |
| **I50** | _Fusionné dans I15_ — identifiant conservé comme alias ([registre](../../invariants/P2.yaml)) | → [reference/invariants.md I15](../reference/invariants.md) |
| **I51** | Les mutations de l'Entity déclenchent des notifications auto-découvertes `on<Key>EntityUpdated` (per-key) et/ou `onAnyEntityUpdated` (catch-all) sur la Feature propriétaire — le framework les câble automatiquement (ADR-09). Mécanisme livré et détaillé par **I96** (`reference/invariants.md`) — dispatch, ordre, isolation des erreurs. | → [Entity §4](../3-couche-abstraite/entity.md), [reference/invariants.md I96](../reference/invariants.md) |
| **I52** | L'Entity peut exposer des **méthodes query** (lecture seule, pures) pour servir les handlers de Query de la Feature — ces méthodes ne modifient jamais `this.state` (ADR-10) | → [Entity §5](../3-couche-abstraite/entity.md) |
| **I53** | Un handler `on<Key>EntityUpdated` où `<Key>` ne correspond pas à une clé de `TStructure` est une erreur. **La détection compile-time via `TEntityKeyHandlers<TStructure>` n'existe pas** (type jamais exporté) — seule la détection **runtime au bootstrap** est livrée (`hardInvariant`, voir **I96** dans `reference/invariants.md`). | → [Entity §6](../3-couche-abstraite/entity.md), [reference/invariants.md I96](../reference/invariants.md) |
| **I54** | **⚠️ Partiel.** L’infrastructure établit et dérive les contextes causaux (livré, G8 : le noyau les crée, les gèle et les conserve pour un résultat corrélé ; une Query rend à l’auteur son contexte) ; le code applicatif les recevrait et les propagerait sans les fabriquer (`context.metas`, ⏳ strate 1b, ADR-04). | → [Registre P4](../../invariants/P4.yaml), [Metas](../2-architecture/metas.md) |
| **I55** | **✅ Livré (G7).** L’erreur technique d’une Query se propage à son auteur ; l’unité englobante échoue, sans réponse de substitution ni récupération locale (`UNRECOVERABLE`). `null` reste possible uniquement comme résultat métier déclaré (I29). | → [Registre P3](../../invariants/P3.yaml), [Théorie G7](../../theorie.md#13-garanties-de-linfrastructure-de-communication) |
| **I56** | `onInit()` de chaque Feature est appelé avant la création des Foundations — la couche abstraite est intégralement active avant la couche concrète (ADR-07, principe d'ordre de bootstrap) | → [Lifecycle](../2-architecture/lifecycle.md) |

---

## Lecture suivante

→ [Validation statique et dynamique](validation.md) — compile-time et runtime checks

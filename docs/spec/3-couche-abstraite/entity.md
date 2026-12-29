# Entity

> **Description de l'état d'une Feature : état initial, invariants, lectures. Le noyau détient l'état.**

> 🟢 **Aligné sur la théorie V0.9.5 et sur le code livré (lot M6.1, 1er novembre 2026).** Hors périmètre : snapshot, Event Sourcing (§7). En cas d'écart, la [théorie](../../theorie.md) prévaut ([règle de confiance](../../README.md#règle-de-confiance-et-dalignement)).

[← Retour à la couche abstraite](README.md) · [Feature](feature.md) · [Application](application.md)

---

| Champ | Valeur |
| --- | --- |
| **Composant** | Entity |
| **Couche** | Abstraite (persistante) |
| **Paquet** | `@bonsai/entity` |
| **Décisions** | [ADR-10](../../adr/ADR-10-entity-mutation.md) (mutation), [ADR-11](../../adr/ADR-11-entity-schema-valibot.md) (schéma), [ADR-12](../../adr/ADR-12-entity-intent-typing.md) (intent), [ADR-04](../../adr/ADR-04-metas-explicites.md) (contexte causal) ; théorie 11.3, A4.a, D4 |

## Table des matières

1. [Rôle](#1-rôle)
2. [Le state](#2-le-state)
3. [Écrire : `context.mutate`](#3-écrire--ctxmutate)
4. [Lire](#4-lire)
5. [Invariants](#5-invariants)
6. [Notifications](#6-notifications)
7. [Non livré](#7-non-livré)

---

## 1. Rôle

L'Entity **décrit** l'état du domaine d'une Feature ; elle ne le détient pas. Le **noyau** crée l'état à partir de `defineInitialState()`, le modifie seulement dans une unité de validation (`context.mutate`), le journalise (G7) et vérifie les invariants à la fin de l'unité (A4.a).

- Une Feature a **exactement une** Entity (D4, I22) ; l'Entity ne connaît pas sa Feature (I6).
- L'Entity ne contient **aucun état mutable** et n'a pas de méthode `mutate` : une mutation hors unité n'est pas exprimable (A5.a).
- L'état est **gelé en profondeur** ; le modifier autrement que par `context.mutate` est impossible.

## 2. Le state

```typescript
type TCartState = { items: TCartItem[]; total: number };   // `type`, pas `interface` (I46)
type TCartIntent = "cart:addItem" | "cart:removeItem";     // liste fermée des intents (ADR-12)

class CartEntity extends Entity<TCartState, TCartIntent> {
  protected defineInitialState(): TCartState {
    return { items: [], total: 0 };
  }
}
```

- `TStructure extends TJsonSerializable` (I46) : chaînes, nombres, booléens, `null`, tableaux et objets simples. Ni classe, ni fonction, ni `Date`, `Map`, `Set`. Une `interface` est rejetée (pas de signature d'index implicite) : déclarer l'état par `type`.
- Limites du type : les cycles ne sont pas détectables à la compilation, et les champs `undefined` ou optionnels, supprimés par `JSON.stringify`, sont à éviter par revue.
- `TEntityState<TEntity>` extrait le type du state d'une classe d'Entity.
- **Intents** (ADR-12, I104) : le second paramètre, obligatoire, est la liste fermée des intents de `context.mutate`, de forme `ns:verbe` (`TIntent extends `${string}:${string}``). La Feature exige que chacun commence par son namespace : `Feature<CartEntity, TCartChannel, "user">` ne compile pas. `TEntityIntent<TEntity>` extrait la liste. Une Entity jamais mutée déclare `never`. Type seul : rien n'existe à l'exécution.
- `initialState` renvoie la copie de l'état initial prise à la construction (ADR-10).

## 3. Écrire : `context.mutate`

Seul un handler de la Feature propriétaire écrit, par son contexte ([feature.md §3](feature.md#3-handlers-et-contextes)) :

```typescript
onAddItemCommand(payload: TCartItem, context: TFeatureContext<TCartChannel, CartEntity>): void {
  const event = context.mutate("cart:addItem", (draft) => {
    draft.items.push(payload);
    draft.total += payload.price * payload.quantity;
  });
  // event : TEntityEvent | null
}
```

- Deux formes : `mutate(intent, recipe)` et `mutate(intent, { payload? }, recipe)` (ADR-10).
- `intent` est typé par `TEntityIntent<TEntity>` : un intent hors de la liste de l'Entity ne compile pas (ADR-12).
- La recette s'applique à un brouillon Immer ; le résultat est un nouvel état gelé.
- **Sans effet** : une recette qui ne change rien renvoie `null`, ne modifie pas l'état et ne notifie personne.
- **Annulation** : si l'unité échoue (une recette qui lève, un invariant violé, un autre handler qui lève), l'état est restauré tel qu'il était (G7) ; l'erreur est celle de la recette.
- Le retour est un `TEntityEvent` :

```typescript
type TEntityEvent<TStructure> = {
  intent: string; payload?: unknown;
  context: TCausalContext;          // contexte causal de l'unité, posé par le noyau (ADR-04)
  changedKeys: string[];
  patches: Patch[]; inversePatches: Patch[];
  previousState: TStructure; nextState: TStructure;
  timestamp: number;
};
```

## 4. Lire

`entity.state` est lisible **seulement pendant un handler de la Feature propriétaire** ; ailleurs il lève une erreur explicite (le state courant s'observe par une Query, G5). Les méthodes de lecture de l'Entity s'appuient sur lui :

```typescript
class CartEntity extends Entity<TCartState, TCartIntent> {
  get query() {
    return {
      total: () => this.state.total,
      itemCount: () => this.state.items.length
    };
  }
}

// dans la Feature
onItemCountQuery(_params: null, _context: TFeatureQueryContext): number {
  return this.entity.query.itemCount();
}
```

Une méthode de lecture est pure et ne retourne que du jsonifiable ou un dérivé de l'état ; elle ne mute rien. Pendant une Query, l'état lu est celui de l'unité en cours si elle l'a modifié (G7), sinon l'état validé.

## 5. Invariants

```typescript
override get invariants() {
  return [{ name: "total-never-negative", check: (s: TCartState) => s.total >= 0 }];
}
```

Chaque invariant `{ name, check(state) }` est vérifié **à la fin de toute unité qui a touché l'état** et à la fin du démarrage. Une violation fait échouer l'unité (`InvariantError`) : tout est annulé. Une violation intermédiaire réparée avant la fin est acceptée.

### Schéma : l'invariant de forme

Le schéma décrit la forme métier de l'état ; il est facultatif (`null` par défaut) ([ADR-11](../../adr/ADR-11-entity-schema-valibot.md)) :

```typescript
import { Valibot as v, type TEntitySchema } from "@bonsai/core";

const cartSchema = v.object({
  items: v.array(v.object({ id: v.string(), quantity: v.pipe(v.number(), v.minValue(1)) })),
  total: v.pipe(v.number(), v.minValue(0))
});

class CartEntity extends Entity<TCartState, TCartIntent> {
  override get schema(): TEntitySchema<TCartState> {
    return cartSchema;
  }
}
```

- Le schéma est un **invariant nommé `"schema"`**, vérifié au même moment que les autres (fin d'unité, fin du démarrage), en développement comme en production. Une violation lève une `InvariantError` dont `issues` liste chaque problème (`{ path, message }`, chemin pointé comme `items.0.quantity`).
- **Il valide, il ne transforme jamais** (I63) : `TEntitySchema<TStructure>` exige des types d'entrée et de sortie égaux à `TStructure`. Un `v.transform()` qui change le type, un défaut dans `v.optional()`, une coercion ou un schéma qui diverge du type de l'état ne compilent pas. Une transformation qui garde le type (`v.trim()`) échappe au compilateur : revue.
- `TEntitySchema` est l'interface Standard Schema v1 (`~standard.validate`) : le noyau ne dépend pas de Valibot. Un schéma asynchrone fait échouer l'unité.
- Règles transverses (total égal à la somme des lignes) : `invariants`. Règles de forme d'un champ : schéma.

## 6. Notifications

Le noyau ne notifie personne directement. Chaque mutation effective envoie à la **Feature** un message local différé (G5, D8), que celle-ci reçoit dans `on<Clé>EntityUpdated(previous, next, patches, context)` puis `onAnyEntityUpdated(event, context)` ([feature.md §4](feature.md#4-lentity-et-ses-notifications)). Aucun autre composant ne s'abonne à une Entity : il écoute l'Event que la Feature décide d'émettre (A3.e).

| Ancien mécanisme | Aujourd'hui |
| --- | --- |
| `entity.mutate(…)` | `context.mutate(…)` |
| `entity.onAnyEntityUpdated(listener)` | handlers de la Feature, message local différé |
| File FIFO de ré-entrance et profondeur maximale (I98) | file différée du noyau, borne causale D9 |
| `MutationError`, `EntityReentrancyError`, `BroadcastError` (supprimées, ADR-05) | l'erreur de la recette ; échec de l'unité ; un handler de notification qui lève échoue seul |

## 7. Non livré

| Élément | Statut |
| --- | --- |
| État initial fourni par le serveur (`start({ serverState })`, [ADR-39](../../adr/ADR-39-hydratation-mise-en-oeuvre.md)) | Livré (strate 2c-1) |
| Snapshot et restauration de l'état (`app.devTools`, [ADR-40](../../adr/ADR-40-devtools.md)) | Livré (strate 2c-2) |
| Event Sourcing (`eventLog`, replay) : `TEntityEvent` porte déjà `patches` et `inversePatches` | Cible |

---

## Lecture suivante

→ [Application](application.md) — démarrage et Manifest

# ADR-47 — `onCreated` : la première projection d'une View

| Champ | Valeur |
| --- | --- |
| **Statut** | 🟢 Accepted |
| **Invariants impactés** | I39, I48, I82, D18 |
| **Livré** | ✅ 1.0.0-rc.2 — gate `tests/e2e/view-created.test.ts`, guide du rendu (N1) |
| **Spec** | [view.md §3](../spec/4-couche-concrete/view.md#3-handlers-et-contextes) |

## Contexte

En N1, une View écrit dans son DOM depuis ses handlers, par `getUI`. Elle n'a pas de hook
d'initialisation : `onAttach()` a été retiré, parce qu'il donnait l'élément brut de la View (contraire
à I39) avant que ses effets puissent être engagés.

Une View créée pendant la navigation, alors que le domaine a déjà un état, garde donc le contenu de
son `markup` jusqu'au premier Event. Ouvrir le panier après trois ajouts affiche « 0,00 € ». Pour
afficher la bonne valeur dès la création, il faut aujourd'hui un binding (N2) et un template écrit à
la main pour un simple texte. La boutique d'exemple en a écrit un, utilisé 8 fois, et le dépôt en
compte 5 autres copies dans ses gates.

## Décision

### 1. `onCreated(context)`, handler facultatif de la View et de ses Behaviors

```typescript
onCreated(context: TCreatedContext<TContract>): void {
  this.#showCount(context.query("cart:summary", null).count);
}
onCartChangedEvent({ count }: { count: number }): void {
  this.#showCount(count);
}
#showCount(count: number): void {
  this.getUI("count").text(String(count));
}
```

- **Moment.** Dans l'initialisation de la View, donc dans l'unité de son créateur (§2.5) : après le
  `markup` et les bindings, avant la création de ses Composers. La View d'abord, puis ses Behaviors
  dans l'ordre de déclaration.
- **DOM.** `getUI` y prépare des effets, engagés après la validation de l'unité (C.3) : aucun élément
  brut n'est exposé (I39). Une unité qui échoue n'écrit rien (G7).
- **Contexte.** `TCreatedContext` offre ce qu'offre le contexte d'un Event : `query`, et `local` et
  `updateLocal` avec un état local (ADR-17). Pas de `trigger` : une création n'est pas un fait de
  l'utilisateur, et une Command de l'interface en exige un (D18).
- **Découverte.** Par son nom, comme les autres handlers (I48). Il est facultatif dans
  `TViewCallbacks` (I82).
- **Nom.** Comme les autres handlers, il nomme ce qui est arrivé à la View : sa création, décidée par
  son Composer. Il s'exécute une seule fois, y compris pour une View qui adopte un élément du serveur
  (ADR-46) : la View est créée, son élément est adopté. Il n'a pas de pendant à la destruction : rien
  ne se projette pendant la cascade.

### 2. `getUI` n'écrit que ce qui change

Sur une page rendue par le serveur, `onCreated` réécrit des valeurs déjà présentes. Pour que l'adoption
reste sans mutation (H4), chaque écriture de `getUI` compare d'abord la valeur en place :

| Opération | N'écrit pas si |
| --- | --- |
| `text(value)` | `textContent` vaut déjà `value` |
| `attribute(name, value)` | l'attribut vaut déjà `value` |
| `toggleClass(name, force)` | la classe est déjà dans l'état demandé |
| `style(property, value)` | la propriété vaut déjà `value` |
| `visible(show)` | `display` est déjà dans l'état demandé |

La règle vaut pour tous les handlers N1, pas seulement pour `onCreated`.

### 3. Place de N1, N2 et N3

- **N1** (`getUI` dans `onCreated` et les handlers) : le texte, les attributs, les classes d'un élément.
- **N2, N3** (bindings et templates) : les listes à clés, les branches et les structures qui se
  créent ou se retirent.

## Alternatives rejetées

- **`textTemplate(format)` fourni par Bonsai** : un binding et un template pour un `textContent`, là
  où `getUI(...).text()` suffit. Il aurait aussi été cantonné au texte ; un attribut aurait demandé un
  second template.
- **Restaurer `onAttach(element)`** : donne l'élément brut, contraire à I39.
- **Autres noms.** `onInit` : celui de la Feature, où il initialise l'état, une fois au démarrage ;
  ici, c'est la projection, à chaque création. `onMount` : exclu par la spec du cycle de vie, et faux
  pour une View adoptée. `onCreate` : impératif, hors de la convention des handlers. `onResolved` :
  laisse croire qu'il revient à chaque `resolve` du Composer, alors qu'une View conservée n'est pas
  recréée.
- **Projeter l'état initial par le payload d'un Event de démarrage** : un Event qui ne correspond à
  aucun changement du domaine, et rien pour une View créée plus tard.

## Conséquences

- La boutique d'exemple remplace ses 8 usages de `textTemplate` par `getUI`, et supprime
  `shop.text-template.ts`.
- Le guide du rendu présente N1 avec `onCreated`, et réserve N2 et N3 aux structures.
- Le même code de View donne la bonne valeur dans les trois cas : création côté client, rendu par le
  serveur, adoption à l'hydratation.

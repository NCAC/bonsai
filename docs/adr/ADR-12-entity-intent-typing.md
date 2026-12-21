# ADR-12 — Typage de l'`intent` de `context.mutate()`

| Champ | Valeur |
| --- | --- |
| **Statut** | 🔵 Tested |
| **Invariants impactés** | I104 |
| **Livré** | ✅ (`tests/types/strate-0/entity-intents.types.test.ts`) |
| **Spec** | [entity.md](../spec/3-couche-abstraite/entity.md) |

## Contexte

`context.mutate(intent, …)` est la seule API à discriminant du framework dont le
discriminant est une `string` libre, alors que les messages d'un Channel sont
typés par `keyof TChannel` (I76) : `"cart:addItm"` compile. L'intent ne sert
pas au dispatch (I96 route sur `changedKeys`), mais il est la clé de l'audit,
des DevTools et de l'undo (ADR-10). La strate 1 a fourni l'usage attendu : une
trentaine d'intents, tous `namespace:verbNoun`, tous préfixés par le namespace
de la Feature qui mute.

## Décision

**Chaque Entity déclare la liste fermée de ses intents**, en deuxième
paramètre de type, sans valeur par défaut : l'oubli ne compile pas.

```ts
class CartEntity extends Entity<TCartState, "cart:addItem" | "cart:removeItem"> { … }

class CartFeature extends Feature<CartEntity, TCartChannel, "cart"> {
  onAddItemCommand(payload: TItem, context: TFeatureContext<TCartChannel, CartEntity>) {
    context.mutate("cart:addItem", { payload }, (draft) => { … }); // "cart:addItm" ne compile pas
  }
}
```

- **Forme** : `TIntent extends `${string}:${string}``. L'Entity ignore son namespace (I6, I22).
- **Namespace** : `Feature<TEntity, TChannel, TSelfNamespace>` exige que chaque intent de `TEntity` commence par `${TSelfNamespace}:`. Une Feature déclarée sans namespace ne vérifie que la forme.
- **Type seul** : la liste n'existe pas à l'exécution, le noyau ne la contrôle pas. L'Entity la porte dans un membre fantôme à clé symbole, invisible à l'exécution et dans IntelliSense.
- `TEntityIntent<TEntity>` extrait la liste ; `context.mutate` est typé par elle. Une Entity jamais mutée déclare `never`.

## Alternatives rejetées

- **`string` libre (statu quo)** — aucune garantie sur une API centrale.
- **Liste facultative (`TIntent = string`)** — une Entity qui ne déclare rien accepte toute chaîne : la faute de frappe repasse en silence.
- **Forme seule (`${namespace}:${string}` sur le contexte)** — vérifie la convention, pas l'existence de l'intent.
- **Liste en valeur (`static intents = [...] as const`)** — deux déclarations pour une même chose ; les DevTools voient déjà l'intent de chaque `TEntityEvent`.

## Conséquences

- Changement cassant : toute Entity déclare ses intents (20 dans le dépôt, dont `RouteEntity`, et les exemples de la documentation) ; entrée au CHANGELOG. La v1 n'étant pas publiée, la contrainte initiale « ne pas casser les Entities existantes » est levée.
- `TAnyEntity` (`Entity<TJsonSerializable, any>`) désigne n'importe quelle Entity et sert de défaut à `Feature` : un défaut ne peut pas dépendre de `TSelfNamespace`, et une liste `any` satisfait toute contrainte de préfixe.
- Un cast (`as never`) contourne la liste : aucun contrôle à l'exécution ne le rattrape.
- La grammaire `verbNoun` reste une convention de revue.

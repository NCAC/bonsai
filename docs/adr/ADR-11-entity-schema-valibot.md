# ADR-11 — Entity : schéma de validation Valibot

| Champ | Valeur |
| --- | --- |
| **Statut** | 🔵 Tested |
| **Invariants impactés** | I63 |
| **Livré** | ✅ (`tests/unit/domain/entity/entity.schema.test.ts`, `tests/types/strate-0/entity-schema.types.test.ts`) · ⏳ hydratation (ADR-24) |
| **Spec** | [entity.md](../spec/3-couche-abstraite/entity.md) · [validation.md](../spec/6-transversal/validation.md) |

## Contexte

`TJsonSerializable` garantit que l'état est sérialisable, pas sa forme métier
(quantité ≥ 1, total ≥ 0, email). Les `invariants` de l'Entity (`{ name, check }`)
couvrent ces règles, vérifiés par le noyau à la fin de chaque unité qui a touché
l'état (A4.a). Mais une règle de forme écrite à la main y duplique le type, et
rien ne garantit qu'elle couvre chaque champ.

## Décision

**Le schéma est un invariant de forme**, facultatif, que le noyau vérifie au même
moment et de la même façon que les `invariants`.

```ts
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

- **Quand** : à la fin de chaque unité qui a touché l'état, et à la fin du démarrage (état initial). Jamais après chaque `mutate()` : un état intermédiaire réparé avant la fin de l'unité reste légal (A4.a). En développement comme en production.
- **Échec** : l'unité échoue et elle est annulée (G7) par une `InvariantError` (`INVARIANT_VIOLATED`), invariant `"schema"`. Les problèmes relevés (chemin, message) sont dans `InvariantError.issues`.
- **Facultatif** : `get schema()` renvoie `null` par défaut, comme `invariants` renvoie `[]`.
- **Le schéma valide, il ne transforme jamais** (I63). `TEntitySchema<TStructure>` exige que ses types d'entrée et de sortie soient tous deux `TStructure` : un `v.transform()` qui change le type, un défaut dans `v.optional()` ou une coercion ne compilent pas, pas plus qu'un schéma qui diverge du type de l'état.
- **Le noyau ignore Valibot** : `TEntitySchema` est l'interface Standard Schema v1 (`~standard.validate`), que Valibot implémente. `describeEntity` traduit le schéma en invariant `"schema"`. Valibot est la bibliothèque de la documentation et du wrapper `@bonsai/valibot`.
- **Tout état entré de l'extérieur passe par le schéma** : l'hydratation (`serverState`, ADR-24) appliquera ce principe à sa conception.

## Alternatives rejetées

- **Validation après chaque `mutate()`, en `__DEV__`** — contredit A4.a, et un état refusé en développement passerait en production.
- **Schéma obligatoire (`return null` pour les Entities triviales)** — une cérémonie de plus, sans garantie : `null` reste toujours possible.
- **`EntityValidationError` dédiée** — un second chemin d'échec pour un même mécanisme d'invariant.
- **`fromJSON()` et `populateFromServer()` nommés ici** — figer des API avant la conception du SSR qui doit les choisir.
- **Zod** — plus lourd, pas de séparation syntaxique nette entre validation et transformation.

## Conséquences

- Coût : une validation de l'état entier de chaque Entity touchée, à la fin de chaque unité. Linéaire en la taille de l'état ; une optimisation viendra si elle se révèle nécessaire.
- Une transformation qui garde le type (`v.trim()`, `string` vers `string`) échappe au contrôle de compilation : I63 reste aussi un sujet de revue.
- Un schéma asynchrone est refusé à l'exécution : une unité de validation est synchrone.
- Les formulaires réutilisent les sous-schémas (`v.safeParse(cartSchema.entries.total, value)`) au lieu de dupliquer les contraintes (ADR-25).

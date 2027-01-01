# ADR-45 — `markup` : le HTML statique d'une View

| Champ | Valeur |
| --- | --- |
| **Statut** | 🟢 Accepted |
| **Livré** | ✅ 1.0.0-rc.2 — `view.declaration-checks.test.ts` |
| **Spec** | [view.md §2](../spec/4-couche-concrete/view.md#2-déclarations) |

## Contexte

Une View déclarait côte à côte `get template()` et `get templates()`. Les deux noms ne diffèrent
que d'une lettre, mais pas leur contenu :

- `template` était une chaîne HTML **statique**, écrite une fois à la création : le squelette qui
  place les clés UI et les slots ;
- `templates` est un objet de **bindings** (ADR-22, ADR-26) : par zone, ce qui projette des données
  de façon répétée.

Le pluriel suggérait « plusieurs `template` », et le mot désignait aussi le champ `template` d'un
binding (le `TProjectionTemplate` ou le template Pug compilé). Un lecteur ne savait pas quoi ranger
où.

## Décision

`get template()` devient **`get markup()`**. `get templates()` garde son nom. « Template » désigne
désormais toujours ce qui projette des données : `get templates()` et le `template` d'un binding.

```typescript
get markup()    { return `<ul data-ui="list"></ul>`; }                     // squelette statique
get templates() { return { list: bind<TContract>()({ template, query, params, on }) }; }
```

La rupture est nette, sans alias : une View qui déclare encore `template` est refusée au démarrage
par `RENAMED_DECLARATION`, qui donne le nouveau nom. Sans ce refus, l'ancien getter serait ignoré et
la part resterait vide sans erreur. Avec `override`, TypeScript le signale déjà à la compilation.

## Alternatives rejetées

- **`markup` + `bindings`** : plus symétrique, mais renomme aussi la déclaration la plus employée,
  pour un gain moindre une fois `template` libéré.
- **`template` + `bindings`** : garde le nom ambigu du HTML statique.
- **Alias déprécié jusqu'à la 1.0** : pas de version stable à protéger ; un alias prolonge l'ambiguïté.

## Conséquences

- Rupture d'API publique, livrée dans la 1.0.0-rc.2.
- Le libellé de l'effet qui écrit le HTML statique devient `markup` dans les traces (`onTrace`,
  DevTools).

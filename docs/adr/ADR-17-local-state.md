# ADR-17 — `localState` de présentation

| Champ | Valeur |
| --- | --- |
| **Statut** | 🟢 Accepted |
| **Invariants impactés** | I42, I45, I57 |
| **Livré** | ⏳ strate 2a — seule la réservation de la clé `local` est livrée (`RESERVED_NAMESPACES`) ; partie des Behaviors en strate 2b |
| **Spec** | [view.md annexe B](../spec/4-couche-concrete/view.md#annexe-b--localstate-cible) · [behavior.md](../spec/4-couche-concrete/behavior.md) |

## Contexte

L'étape courante d'un wizard, les erreurs d'un formulaire, un panneau déplié ne
concernent que la View. Les faire passer par Feature + Entity + Channel est une
cérémonie disproportionnée ; le vrai risque est le state **invisible**
(`this.isOpen = true`). La théorie (16.5) admet un état local propriété de la
View, modifié pendant tout traitement autorisé, Event compris (18.28), confiné,
non diffusé, détruit avec elle (T3) ; celui d'un Behavior en est une partie (16.7).

## Décision

**L'état local est une ressource interne de la View**, déclarée dans son contrat
et manipulée par `ctx`, jamais par un champ de la classe.

```ts
type TWizard = TViewContract<TFeatures, TUI, {}, { step: number; errors: string[] }>;

class WizardView extends View<TWizard> {
  get localState() { return { step: 1, errors: [] }; }

  onNextBtnClick(fact, ctx) {
    ctx.updateLocal(draft => { draft.step = ctx.local.step + 1; }); // Immer, comme mutate()
  }
  onLocalStepUpdated({ actual }: TLocalUpdate<number>, ctx) {        // N1, fin de handler
    this.getUI("stepLabel").text(`Étape ${actual}`);
  }
}
```

- **Type** : `TContract["local"]`, objet de valeurs `TJsonSerializable`. Sans `local`, `ctx.local` et `ctx.updateLocal` n'existent pas (erreur de compilation).
- **Cycle de vie** : `get localState()` est évalué à la création, dans l'unité du créateur (§2.5) ; l'état est détruit avec la View, pas au détachement ; une destruction annulée le conserve.
- **Unité** : chaque `updateLocal` est journalisé ; un échec de l'unité le défait (G7).
- **Écriture** : `ctx.updateLocal(recipe)` dans les handlers de faits du DOM et d'Events ; lecture gelée par `ctx.local`.
- **N1** : en fin de handler, `onLocal{Key}Updated({ actual, previous }, ctx)` une fois par clé de premier niveau changée ; ce `ctx` ne porte ni `updateLocal` ni `trigger`.
- **N2/N3** : un binding déclare `local: [clés]` (typé). Un binding Query est rejoué entièrement quand l'une change ; ses `params` et son `select(result, local)` lisent l'état local. Un binding sans Query prend l'état local pour données et doit déclarer `local`.
- **Behavior** : l'état reste unique et propriété de la View ; un Behavior y contribue une partie (strate 2b).
- `local` est une **clé réservée** (I57) et non un Channel : rien ne transite par le noyau.
- **Critère de migration** : dès qu'un autre composant a besoin de la donnée, elle part dans une Feature.

## Alternatives rejetées

- **I30 strict (tout dans Feature + Entity)** — sur-ingénierie pour un état que personne n'observe.
- **Propriétés libres `this.xxx`** — state invisible, non réactif, non nettoyé, non défait par G7.
- **`this.updateLocal` / `this.local`** — contexte implicite ; `ctx` porte déjà toute donnée contextuelle.
- **Channel `local` scopé** — observable via le noyau : une Feature déguisée.
- **`data.local` injecté dans toutes les données (`NamespacedData`)** — écarté par ADR-26 ; les dépendances d'un binding sont déclarées.
- **Callbacks N1 à chaque `updateLocal`** — appels multiples dans un handler ; une fois en fin de handler suffit.
- **Réutiliser le dernier résultat de Query** — interdit des `params` dépendant de l'état local (pagination, étape).
- **localState propre au Behavior** — contredit la règle d'imputation (16.7) : il n'a pas d'état hors de sa View.

## Conséquences

- La View a une place explicite pour son état, défait avec l'unité et détruit avec elle.
- `TViewContract` gagne un quatrième paramètre `TLocal` ; `TQueryBinding` gagne `local` et `params(viewParams, local)`.
- Le `ctx` d'un callback `onLocal…Updated` est un `ctx` de présentation : lecture, Query, projections.

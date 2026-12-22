# ADR-21 — Behavior et réutilisation de View

| Champ | Valeur |
| --- | --- |
| **Statut** | 🔵 Tested |
| **Invariants impactés** | I43, I44, I45 |
| **Livré** | ✅ strate 2b — `Behavior`, `with()`, `get behaviors()` dans `@bonsai/view` ; gate `strate-2.local-state-behavior` ; I45 partiel (exclusion du contenu des slots attendue avec I40) |
| **Spec** | [behavior.md](../spec/4-couche-concrete/behavior.md) · [view.md](../spec/4-couche-concrete/view.md) |

## Contexte

Deux besoins de réutilisation se présentent : la **même View dans un autre
contexte** (panier pleine page / mini-panier), et une **capacité transverse**
(tracking, info-bulle, défilement infini) à greffer sur des Views sans rapport.
La théorie (16.7, D13) fixe la nature du second : une partie réutilisable du code
d'une View, sans existence, identité ni part, qui ne désigne ni la View ni ses clés.

## Décision

**Behavior** : partie réutilisable et **aveugle** du code d'une View, déclarée par elle.

```ts
class TooltipBehavior extends Behavior<TTooltipContract> implements TBehaviorCallbacks<TTooltipContract> {
  get uiEvents() { return { tip: ui<HTMLElement>()(["mouseenter"]) }; }
  get uiElements() { return { tip: "[data-tip]" }; }
  get localState() { return { shown: 0 }; }
  onTipMouseenter(_fact, context) { context.updateLocal(draft => { draft.shown += 1; }); }
}

class CartView extends View<TCartContract> {
  get behaviors() { return [TooltipBehavior, TrackingBehavior.with({ category: "cart" })] as const; }
}
```

- **Forme** : comme la View (ADR-14) — `features`, `uiEvents`, `uiElements`, `localState`, `templates` en îlots sur ses clés, handlers découverts par leur nom ; ni `template`, ni `composers`, ni `behaviors`. Contrat `TBehaviorContract<TFeatures, TUI, TParams, TLocal>`, classe `Behavior<TContract>` dans `@bonsai/view`.
- **Contextes** : ceux de la View (D18) — `trigger` depuis un fait seulement, `query` partout, jamais `emit`.
- **Aveugle** (I44) : ni `this.view`, ni les clés, l'état ou `getUI()` de la View ; `getUI` et `context.local` ne portent que sur ses clés et sa partie d'état.
- **Déclaration** : `get behaviors()`, tuple lu une fois ; `X.with(valeurs)` pour un Behavior paramétré (`this.params`) ; deux fois le même Behavior est refusé.
- **Clés** (I43) : celles de la View, de ses slots et de chaque Behavior sont disjointes, contrôlées quand la View est décrite ; plusieurs clés peuvent désigner le même élément.
- **Exécution** (I45) : un fait est admis une fois ; la View réagit, puis ses Behaviors dans l'ordre du tuple, dans la même unité. Les callbacks N1 et la passe de bindings suivent toutes les réactions du traitement.
- **État** : une partie de l'état local de la View (ADR-17), défaite et détruite avec lui.
- **Projection** : N1 et N2 sur ses clés, jamais N3 ; une zone couverte par un template n'est écrite que par lui (I41).

**Algorithme de choix** (du plus découplé au plus couplé) :

| Question | Réponse |
| --- | --- |
| Q0 — Sert de base de composition ? | **View** |
| Q1 — Même View, contexte différent ? | **Même View, autres `params`** donnés par le Composer (ADR-18) |
| Q2 — Capacité orthogonale, applicable à des Views sans rapport ? | **Behavior** |
| Q3 — Modifie le template principal ? | **Héritage** (rare, découragé) |
| Q4 — A besoin de ses propres Channels ? | **Behavior** ; sinon une méthode privée |

## Alternatives rejetées

- **Behavior composant, enfant de la View avec sa propre part** — contredit D13 et 16.7.
- **`this.view` accessible depuis le Behavior** — couplage à l'hôte, plus de réutilisation.
- **État du Behavior lisible par la View (ou l'inverse)** — le Behavior cesserait d'être aveugle.
- **`new X({ fonctions })` pour le paramétrer** — des valeurs suffisent (A3.d) ; une fonction est un couplage caché.
- **Behavior avec templates N3** — deviendrait une View.
- **Mixins, décorateurs** — typage fragile, magie implicite.
- **Héritage comme mécanisme par défaut** — couplage total ; anti-pattern « Excessive View Inheritance ».

## Conséquences

- La nature du couplage (nul, partiel, total) choisit l'outil, pas la complexité apparente.
- Un Behavior se teste à travers une View hôte minimale ; un harnais de test autonome attend les helpers de test publics ([ROADMAP](../ROADMAP.md)).
- `describeView` réunit les déclarations de la View et de ses Behaviors : admissions, abonnements, parties d'état, bindings.
- Une base interne commune (`PresentationPart`) porte `getUI`, `params`, la partie d'état et les bindings ; le noyau admet un fait désigné par plusieurs clés une fois, avec `matches`.
- `templates.root` est refusé au Behavior (`UNKNOWN_TEMPLATE_KEY`) et, sur la View, exclusif des templates de ses Behaviors (`ROOT_TEMPLATE_EXCLUSIVE`).

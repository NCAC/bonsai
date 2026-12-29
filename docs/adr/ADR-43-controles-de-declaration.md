# ADR-43 — Contrôles de déclaration fermés avant la v1

| Champ | Valeur |
| --- | --- |
| **Statut** | 🟢 Accepted |
| **Invariants impactés** | I30, I42, I87, I89, I91, I103 |
| **Livré** | ✅ avant la v1 — `view.declaration-checks.test.ts`, `behavior.declarations.test.ts`, `view-contract.ui-events.types.test.ts`, `channel-keys.types.test.ts` |
| **Complète** | [ADR-15](ADR-15-evenements-ui.md), [ADR-17](ADR-17-local-state.md), [ADR-14](ADR-14-contrats-types.md) |

## Contexte

En requalifiant le registre avant la release, quatre écarts réels sont apparus derrière des
statuts « partiel » :

- **I89/I91** : `TUIContract` contraignait chaque entrée aux événements d'un `HTMLElement` générique
  (base et défilement) ; `ui<HTMLInputElement>()(["input"])`, `submit`, `toggle` ou les événements
  média, valides seuls, étaient refusés dans un contrat de View : un formulaire ne pouvait pas être
  déclaré. La branche de repli de `TEventsFor` était inatteignable.
- **I87** : une clé de `TFeatureContract` différente du namespace de la Feature référencée passait à la
  déclaration ; seul l'usage (`trigger`) la rejetait. Un Event écouté mal orthographié passait aussi, et
  n'était jamais reçu.
- **I30/I42** : rien n'empêchait une View ou un Behavior de garder un champ (`this.count`), hors de
  l'état local : invisible, non réactif, non défait par l'échec d'une unité (G7).
- **I103** : une clé de message hors camelCase (`add_item`, `itemAdded2`) compilait.

## Décision

1. **Contrat d'interface.** `TUIContract` est `Record<string, TAnyUIEntry>` : il réunit les entrées de
   tous les éléments. Chacune garde les événements de son élément, contrôlés où `ui<TElement>()` la
   construit (I89). Dans `TEventsFor`, les conteneurs (div, listes, tables) reçoivent base et
   défilement ; `HTMLElement` générique et les éléments non listés, l'union large (I91).

2. **Clés de contrat vérifiées à la description.** La View, le Behavior et le Composer refusent une
   entrée de `features` ou d'`adapters` dont la clé n'est pas le namespace de son Channel
   (`CONTRACT_KEY_MISMATCH`), et un Event écouté que ce Channel n'émet pas (`UNDECLARED_MESSAGE`), avec
   les Events qu'il émet en suggestion (I87, D16).

3. **Parts scellées.** À sa description, une View ou un Behavior qui a une propriété propre (champ
   déclaré) est refusé (`AD_HOC_FIELD`) ; l'instance est ensuite rendue non extensible, si bien que
   `this.x = …` dans un handler lève une erreur et fait échouer l'unité (G7). Un champ `#privé` échappe
   aux deux : la revue reste la seule garde, documentée (I30, I42).

4. **Clés de message en camelCase.** `Feature<TEntity, TChannel extends TChannelDefinition &
   TCamelCaseChannel<TChannel>>` : une clé de Command, d'Event ou de Query hors camelCase plat, lettres
   seules, ne compile pas (I103).

## Alternatives rejetées

- **Vérifier la cohérence des entrées dans `TViewContract`** plutôt qu'à la construction : une entrée
  écrite sans `ui()` n'a pas d'élément connu ; `ui<TElement>()` est l'unique helper (I85).
- **Un `Proxy` autour de la View** pour intercepter `this.x = …` avec une erreur du catalogue : coût à
  chaque accès, identité de l'instance changée ; `Object.preventExtensions` suffit et son erreur nomme
  la propriété.
- **Les écarts déclarés connus de la v1** : un formulaire impossible à déclarer n'est pas un écart
  acceptable, et les trois autres se corrigent sans changer l'API.

## Conséquences

- Nouveaux codes au catalogue : `CONTRACT_KEY_MISMATCH`, `AD_HOC_FIELD`.
- `TAnyUIEntry` est exporté par `@bonsai/view`.
- Une View qui gardait un champ doit passer par `localState` ; une clé de Channel hors camelCase doit
  être renommée.
- I75 reste partiel : il relève de la revue, sans règle de lint outillée.

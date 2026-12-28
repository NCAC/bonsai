# ADR-42 — Catalogue des erreurs

| Champ | Valeur |
| --- | --- |
| **Statut** | 🟢 Accepted |
| **Complète** | [ADR-05](ADR-05-propagation-erreurs.md) (`BonsaiError`, propagation) |
| **Livré** | ✅ avant la v1 — `tests/unit/error/errors.test.ts`, `pnpm errors:check` |
| **Référence** | [catalogue des erreurs](../spec/reference/erreurs.md) (généré) |

## Contexte

La relecture d'avant release ([rapport du 27 décembre 2026](../rapports/relecture-v1-2026-12-27.md), X2)
constate que la remédiation des erreurs est inégale. `BonsaiError` prévoit un champ `suggestion`,
mais seules 8 constructions sur 63 le renseignaient ; le remède figurait tantôt dans le message,
tantôt nulle part (`DUPLICATE_ADAPTER`, `HOST_ALREADY_CLAIMED`, `NOT_STARTED`…). Aucune page ne
recensait les codes, alors que le `code` est l'identifiant stable qu'un développeur compare.

## Décision

1. **Un catalogue central typé.** `@bonsai/error` tient `ERROR_CATALOGUE` : pour chaque code, la règle
   qu'il fait respecter (théorie, invariant ou ADR), le moment où il est levé et son remède. Il est
   réparti par domaine (`catalogue/` : noyau, domaine, hôte, interface).

2. **Le code est typé par le catalogue.** `new BonsaiError(code, …)` n'accepte que
   `TBonsaiErrorCode`, ainsi que les classes dérivées et `invariant()`/`hardInvariant()` : un code
   absent du catalogue est une erreur de compilation.

3. **La suggestion n'est jamais vide.** Sans suggestion au point de levée, l'erreur porte le remède de
   son code. Une suggestion contextuelle, qui nomme ce qui est en cause, reste donnée au point de
   levée et prime. Le message dit ce qui s'est passé ; la suggestion, quoi faire : les remèdes qui
   figuraient dans les messages en sont sortis.

4. **Une page générée et vérifiée.** `pnpm errors` produit `docs/spec/reference/erreurs.md` depuis le
   catalogue, avec les paquets qui lèvent chaque code (relevés dans les sources, commentaires exclus).
   `pnpm errors:check`, en CI et au commit, échoue si la page n'est pas à jour, ou si un code du
   catalogue n'est levé par aucun paquet.

5. **Corrections de codes avant qu'ils ne deviennent stables.** `I96` désignait à tort l'invariant de
   l'ordre des notifications : l'erreur d'une clé inconnue dans `on<Key>EntityUpdated` devient
   `UNKNOWN_ENTITY_KEY` (I53). `NAMESPACE_DUPLICATE`, jamais levé, est retiré.

## Alternatives rejetées

- **La suggestion écrite à chaque point de levée**, contrôlée par un test qui parcourt le code : le
  remède d'un code se répéterait à chacun de ses points de levée, et aucune page ne le réunirait.
- **Une page écrite à la main** : elle dériverait du code, comme la table des invariants l'a fait.

## Conséquences

- Tout message d'erreur se termine par `→ suggestion`.
- `@bonsai/error` exporte `TBonsaiErrorCode` et `TErrorEntry`, ainsi qu'`ERROR_CATALOGUE` (interne).
- Ajouter un code, c'est l'ajouter au catalogue avec sa règle et son remède, puis lancer `pnpm errors`.
- Les codes sont stables à partir de la v1 : en renommer un est un changement cassant.
- Les textes du catalogue sont en anglais, comme les messages qu'ils complètent ; la page qui les
  présente est en français.

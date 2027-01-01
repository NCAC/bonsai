# ADR-41 — Exclusion du contenu des slots

| Champ | Valeur |
| --- | --- |
| **Statut** | 🟢 Accepted |
| **Invariants impactés** | I32, I38, I40, I99 |
| **Livré** | ✅ avant la v1 — `tests/unit/domain/view/view.slot-exclusion.test.ts` |
| **Spec** | [view.md](../spec/4-couche-concrete/view.md) · [composer.md](../spec/4-couche-concrete/composer.md) · [5-rendu.md](../spec/5-rendu.md) |

## Contexte

La relecture d'avant release ([rapport du 27 décembre 2026](../rapports/relecture-v1-2026-12-27.md), S2)
relève le dernier écart des invariants de la part : le contenu qu'une View attribue à ses Composers
n'était pas soustrait à sa part.

- `getUI` résolvait son sélecteur par `querySelector` dans toute la part : une View enfant qui
  utilise la même classe était désignée à la place de l'élément de la View.
- Le conteneur d'un template lié se résolvait de la même façon.
- `text()` sur un élément qui contient un slot effaçait le contenu du Composer, View enfant comprise.
- Une branche de `if` ou un élément de `each` d'un template qui contient un slot le retirait à la
  re-projection.
- Un fait sur l'élément de slot lui-même n'était admis par personne.

## Décision

1. **Appartenance d'un élément.** L'élément de chaque part est marqué : par `data-bonsai-part`
   quand Bonsai l'a créé ou rendu ; en mémoire pour l'élément d'un slot, qui est la part de son
   Composer, et pour un élément adopté par son `root` ([ADR-46](ADR-46-element-racine-de-la-view.md)) :
   le noyau n'écrit rien sur un élément qu'il n'a pas créé. Un élément appartient à la part la plus
   intérieure qui le contient, sauf l'élément d'un slot, qui appartient à la part qui le porte (I40).
   Le noyau enregistre les éléments de slot à leur matérialisation et fournit `ownerPartOf`,
   `partElement` et `holdsAttributedContent`, à usage interne du framework.

2. **Résolution.** `getUI` et le conteneur d'un template lié désignent le premier élément de la part
   elle-même, le contenu des slots exclu. Un sélecteur qui ne correspond qu'à du contenu attribué
   échoue en `UI_ELEMENT_NOT_FOUND`, et la suggestion de l'erreur le dit.

3. **L'élément de slot reste à la View.** Elle en modifie les attributs, les classes, le style et la
   visibilité, et elle admet les faits dont il est la cible.

4. **Écriture destructrice refusée dans le handler.** `text()` sur un élément de slot, ou sur un
   élément qui en contient un, lève `ATTRIBUTED_CONTENT` dès le handler quand la part est déjà
   matérialisée : l'unité échoue et rien n'est engagé (G7). Le contexte d'unité gagne pour cela
   `checkPart(resource, check)`, qui exécute un contrôle du framework sur l'élément de la part au
   moment de la préparation.

5. **Contrôle à l'engagement pour le reste.** L'écriture engagée vérifie à nouveau, car l'élément
   n'existe parfois qu'à ce moment (C.3). Le changement de branche d'un `if` et le retrait d'un
   élément d'un `each` se décident à l'engagement : ils sont vérifiés avant tout déplacement, et un
   refus laisse la zone intacte. L'effet échoue alors avec `ATTRIBUTED_CONTENT`.

6. **I32, restitution avant retrait.** Les Composers d'une View vivent autant qu'elle : en v1, aucun
   retrait d'élément de slot n'a lieu, puisque toute écriture qui le retirerait est refusée. La
   destruction suivie de la restitution ne deviendra un chemin réel qu'avec des slots dynamiques,
   hors v1.

## Alternatives rejetées

- **Refuser seulement à l'engagement** : l'unité serait validée, et la faute signalée comme un
  effet échoué, loin du code qui l'a causée.
- **Laisser le fait sur l'élément de slot à personne** : un élément de la View qui ne lui répondrait
  pas contredit I40.
- **Un attribut distinct pour les slots** (`data-bonsai-slot`) : le serveur devrait le rendre aussi
  (ADR-39), alors que le noyau sait déjà quels éléments sont des slots.
- **Un contrôle du template à la compilation** : un sélecteur CSS de slot ne se rapporte pas de façon
  sûre aux nœuds Pug, et le contrôle à l'engagement couvre tous les cas.

## Conséquences

- `@bonsai/kernel` exporte `ownerPartOf`, `partElement` et `holdsAttributedContent` (internes), et
  `TUnitContext` gagne `checkPart`.
- Nouveau code d'erreur `ATTRIBUTED_CONTENT`. `UI_ELEMENT_NOT_FOUND` porte désormais une suggestion.
- Les opérations d'un Behavior passent par les mêmes chemins que celles de sa View : elles respectent
  la même exclusion.
- I32, I38, I40 et I99 passent à `livre`.

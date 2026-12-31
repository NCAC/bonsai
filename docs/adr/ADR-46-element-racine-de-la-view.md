# ADR-46 — Élément racine d'une View déclaré par sélecteur

| Champ | Valeur |
| --- | --- |
| **Statut** | 🟡 Proposed |
| **Invariants impactés** | I31, I32, T7 (à confirmer) |
| **Livré** | ⏳ |
| **Révise** | [ADR-19](ADR-19-root-element.md) (alternative `rootElement` rejetée), [ADR-39](ADR-39-hydratation-mise-en-oeuvre.md) (H1) |
| **Analyse** | [Réflexion du 31 décembre 2026](../rapports/reflexion-html-externe-2026-12-31.md) |

## Contexte

Une page rendue par un serveur quelconque doit pouvoir confier certaines régions à Bonsai. Le noyau
n'adopte aujourd'hui qu'un enfant direct du slot portant `data-bonsai-part="<clé>"`. Sinon, il crée
un `<div>` à côté du HTML existant, qui se retrouve en double. Toute View est en outre enveloppée
dans un `<div>` sans classe (F19).

## Décision proposée

La View peut déclarer l'élément qui la porte :

```typescript
get elementRoot(): string | null { return "div#header-view"; }  // null par défaut
```

- **`null`** : comportement actuel (ADR-19, H1).
- **Un sélecteur constructible** (type, `id`, classes, attributs ; ni combinateur ni pseudo-classe) :
  - le sélecteur est résolu **dans le slot attribué par le Composer**, jamais dans le document ;
  - un élément trouvé et libre est adopté, et devient la part : `markup` n'est pas écrit ;
  - sinon, l'élément est créé à partir du sélecteur, puis rempli par `markup` ;
  - aucun attribut n'est écrit sur un élément adopté (H4).

Le Composer garde la décision du lieu (slot, clé, ordre). La View ne déclare que la forme de son
élément.

## Points ouverts

1. Plusieurs instances d'une même View dans un slot : appariement par ordre, `id` dérivé de la clé, ou
   `data-bonsai-part` comme discriminant facultatif.
2. Région adoptée seulement : créer l'élément manquant, ou le refuser par une erreur.
3. Nom : `elementRoot`, `rootElement` ou `element`.
4. Hydratation des zones sur un HTML écrit librement : décision séparée (marqueurs dans `setup()`).

## Alternatives à instruire

- **Statu quo documenté** : le serveur écrit `data-bonsai-part` avec la clé du Composer. Rien ne
  change dans le code, mais le contrat reste implicite, et l'enveloppe `<div>` demeure.
- **Sélecteur fourni par le Composer** : déjà rejeté par l'ADR-19, faute de portée.

## Conséquences attendues

- F19 résolu : l'élément de la View est son Bloc ROCS.
- L'ADR-19 est révisé sur un point : `rootElement` est rejeté comme **emplacement**, et admis comme
  **forme** de l'élément.

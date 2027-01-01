# ADR-46 — Élément racine d'une View fourni par le serveur

| Champ | Valeur |
| --- | --- |
| **Statut** | 🟢 Accepted |
| **Invariants impactés** | I31, I32, T3, T7 |
| **Livré** | ✅ 1.0.0-rc.2 — gate `tests/e2e/foreign-html.test.ts` |
| **Révise** | [ADR-19](ADR-19-root-element.md) (sélecteur de racine rejeté), [ADR-39](ADR-39-hydratation-mise-en-oeuvre.md) (H1) |
| **Analyse** | [Réflexion du 31 décembre 2026](../rapports/reflexion-html-externe-2026-12-31.md) |

## Contexte

Une page est rendue côté serveur par une technologie quelconque, et Bonsai doit en animer certaines
régions. Aujourd'hui, le noyau n'adopte qu'un enfant direct du slot portant
`data-bonsai-part="<clé>"` (H1). Sinon, il crée un `<div>` à côté du HTML existant, qui se retrouve
en double. Toute View est en outre enveloppée dans un `<div>` sans classe (F19).

Une même View peut être composée plusieurs fois dans un slot : un formulaire à trois champs texte
donne trois instances de la View `text`, distinguées par leur clé ([FRAMEWORK-STYLE-GUIDE](../guides/FRAMEWORK-STYLE-GUIDE.md),
réconciliation T3). Le HTML du serveur doit pouvoir porter chacune d'elles.

## Décision

### 1. `root`, clé réservée du contrat UI

`root` désigne partout l'élément de la View : `templates.root` le désignait déjà. Le contrat UI le
réserve aussi.

```typescript
get uiElements() { return { root: ".TextField", input: ".TextField-input" } as const; }
get uiEvents()   { return { root: ["click"], input: ["input"] } as const; }
```

- **`uiElements.root` porte un sélecteur** : la View **adopte** un élément rendu par le serveur. Cet
  élément devient sa part, sans enveloppe.
- **`root` sans sélecteur** (présent dans `uiEvents`, absent de `uiElements`) : des événements sur
  l'élément de la View, quelle que soit son origine.

### 2. `markup` et `uiElements.root` sont exclusifs

- **`markup`** : le HTML **produit par Bonsai**, côté client ou par son propre rendu serveur (ADR-39).
- **`uiElements.root`** : le HTML **produit ailleurs**, que la View adopte sans jamais le créer.

Une View qui déclare les deux est refusée à la description.

### 3. Résolution dans le slot

- Le sélecteur est résolu **dans le slot attribué par le Composer**, jamais dans le document.
- Il doit trouver **exactement un élément libre** : ni déjà adopté (T7), ni attribué à un autre
  Composer. Sinon, la View échoue avec `ROOT_ELEMENT_NOT_FOUND`, qui nomme la clé.
- Aucun élément n'est créé : une View à `root` n'a pas de mode SPA. Les autres Views le gardent avec
  `markup`.
- **Zéro mutation à l'adoption** : le noyau n'écrit rien sur l'élément adopté (H4), ni sur
  l'élément du slot qui le contient. Il garde l'appartenance de ces éléments en mémoire
  (ADR-41 révisé : un slot ne porte plus `data-bonsai-part`).
- **`root` est la clé de repli des faits** : elle désigne toute cible de la part, et vient après les
  autres clés. Un clic sur un bouton de la View va à la clé du bouton ; un clic ailleurs, à `root`.

### 4. N instances : `root` dans l'entrée de composition

Quand le Composer compose plusieurs instances d'une View à `root`, chaque entrée désigne son
élément :

```typescript
resolve(context) {
  return context.query("nodeEdit:fields", null).map((field) => ({
    view: field.type,
    key: field.id,
    params: { fieldId: field.id },
    root: `[data-field-id="${field.id}"]`
  }));
}
```

- Le champ `root` est **à côté de `params`**, pas dedans : `params` porte les valeurs du domaine que
  la View utilise, typées par son contrat (A3.d), et `root` ne sert qu'au placement.
- Il n'est admis, **par le type**, que pour une View qui déclare `uiElements.root`.
- L'élément retenu doit satisfaire **les deux sélecteurs** : `uiElements.root` en décrit la forme,
  `root` de l'entrée en identifie l'instance. Une View `text` ne peut donc pas adopter un champ média.
- Une View à `root` composée plusieurs fois, dont une entrée n'a pas de `root`, fait échouer l'unité
  du Composer : l'appariement serait ambigu.
- **Réconciliation (T3)** : un `root` qui change recrée l'instance, comme un changement de `params`.

### 5. Destruction

Une View adoptée est détruite comme toute autre : son élément est retiré du slot avec elle.

## Alternatives rejetées

- **`get elementRoot()`, un getter dédié** : un nom de plus, alors que `root` désigne déjà l'élément
  de la View dans `templates`. Il exigeait aussi un sélecteur « constructible », pour créer l'élément
  absent.
- **Appariement par ordre** des éléments trouvés et des entrées : si le serveur et le domaine ne
  trient pas de la même façon, les champs sont mal associés, sans erreur.
- **`data-bonsai-part="<clé>"` exigé du serveur** : fiable, mais impose un attribut propre à Bonsai
  au HTML d'un autre serveur.
- **Sélecteur dans `params`** : mêle le placement aux valeurs du domaine typées par la View.
- **Interdire de composer plusieurs fois une même View** : supprimerait le cas des champs de même
  type, que la réconciliation par clé permet.

## Conséquences

- L'ADR-41 est révisé : l'élément d'un slot est reconnu en mémoire, et ne porte plus
  `data-bonsai-part`.
- L'ADR-19 est révisé : il rejetait un sélecteur de racine résolu **dans le document**. Résolu dans
  le slot, il ne peut plus prendre l'élément d'un autre composant.
- F19 est résolu pour les Views à `root`. L'enveloppe des Views à `markup` reste une question à part.
- L'hydratation des **zones** des templates sur un HTML écrit librement fera l'objet d'une décision
  séparée (marqueurs lus par `setup()`, réflexion §4). Tant qu'elle n'est pas prise, une View à
  `root` anime son élément par `getUI` et ses handlers (N1).

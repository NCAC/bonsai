# Guide de style du code Bonsai

> **Nommage, organisation des fichiers et mise en forme : règles normatives, avec leur raison**

---

| Champ | Valeur |
| --- | --- |
| **Périmètre** | Code TypeScript de `packages/*/src`, `core/`, `tools/`, `lib/`, `tests/` et `examples/` |
| **Complète** | [FRAMEWORK-STYLE-GUIDE](FRAMEWORK-STYLE-GUIDE.md) (patterns d'API, DOM) et [BUILD-CODING-STYLE](BUILD-CODING-STYLE.md) (pipeline de build) |
| **Statut** | 🟢 Adopté : code migré, S8 et S9 vérifiés par `pnpm format:check` en pre-commit et en CI |
| **Créé le** | 2026-11-07 |
| **Mis à jour** | 2027-01-01 (S10 programmation lettrée, S11 langue du code) |

## 1. Objet et portée

Ce guide fixe le style du code TypeScript de Bonsai. Il s'adresse aux personnes qui écrivent ou relisent ce code, humaines ou non.

Les règles emploient le vocabulaire normatif de la RFC 2119 :

- **MUST** / **MUST NOT** : obligation ; un écart bloque la relecture.
- **SHOULD** / **SHOULD NOT** : règle par défaut ; un écart se justifie en commentaire.
- **MAY** : liberté laissée à l'auteur.

Chaque règle porte un identifiant stable (`S1`, `S2`…) pour pouvoir la citer en relecture.

Chaque règle est suivie d'un **Pourquoi** qui en donne la raison. Une règle se discute sur sa raison, pas sur l'habitude. La forme reprend celle de l'ancien guide de style d'Angular, issu du travail de John Papa (Do / Consider / Avoid / Why).

## 2. Lisibilité humaine

**S1 — Un nom MUST s'écrire en mots entiers.** Les abréviations, acronymes, troncatures et lettres isolées sont proscrits dans les identifiants : variables, paramètres, fonctions, propriétés, types.

Pourquoi : le code est écrit pour des humains. Un nom abrégé oblige le lecteur à le décoder à chaque lecture. Le gain se fait à l'écriture, une seule fois.

Occurrences relevées dans `packages/*/src` (branche `develop`, 6 novembre 2026) :

| Avant | Après | Occurrences |
| --- | --- | --- |
| `c` | `context` | 76 |
| `ctx` | `context` | 28 |
| `el` | `element` | 21 |
| `ns` | `namespace` | 20 |
| `k` | `key` | 17 |
| `req` | `request` | 7 |
| `e` | `event` | 7 |
| `idx` | `index` | 5 |
| `v` | `value` | 5 |
| `obj` | `object` | 5 |
| `prev` | `previous` | 2 |
| `fn` | `function` (ou mieux : son rôle, `apply`, `handler`) | 2 |

Quand le mot entier est ambigu, le nom SHOULD dire le rôle plutôt que la nature : `handler` plutôt que `fn`, `part` plutôt que `el`.

### Cas limites de S1

- **Paramètres de type.** Ils suivent la convention `T` + PascalCase et s'écrivent en mots entiers : `TContract`, `TElement`, `TEvents`, `TKey`. Un paramètre ne porte jamais le nom du type qu'il contraint : `TContract extends TViewContract`, pas `TViewContract extends TViewContract`. Une lettre seule est interdite, y compris `T` dans un utilitaire. Les préfixes `T` (type structurel) et `I` (interface) sont des conventions de nommage, pas des abréviations.
- **Variables de type locales.** La clé d'un mapped type et la variable d'un `infer` sont des identifiants : elles suivent S1 sans préfixe `T`, en PascalCase. On écrit `[Key in keyof TManifest]` et `infer EventName`, pas `[K in keyof M]` ni `infer E`.
- **Paramètres du contrat Feature (ADR-09).** `TChannelDef` devient `TChannel`, `TSelfNS` devient `TSelfNamespace` : `Feature<TEntity, TChannel, TSelfNamespace>`. Leurs équivalents internes `TDef` et `TNS` deviennent `TChannel` et `TNamespace`. Renommage de paramètres de type seulement : aucun appelant n'est cassé.
- **`params` et `args`.** Deux exceptions : ils se comprennent immédiatement, et `params` nomme une propriété publique de l'API (`binding.params`, `params` d'une composition, `View.params`).
- **Acronymes de la plateforme.** Liste fermée d'exceptions : `DOM`, `CSS`, `HTML`, `URL`, `ID`, et les formats de fichier `JS`, `DTS` (déclarations `.d.ts`), `JSON`. Ils nomment des standards ; les développer (`DocumentObjectModel`) nuirait à la lecture.
- **`id` et `ui`.** Deux exceptions de plus, hors liste d'acronymes : `id` est universel, et `ui` est le nom d'une API publique (`getUI`).
- **Code généré.** Les modules `*.template.ts` et les identifiants préfixés `$` que le compilateur Pug y émet ne se migrent pas : ils sont régénérés par `pnpm pug` et jamais édités à la main. Les noms viennent du générateur (`tools/pug-compiler/src/generate/`), qui lui, suit S1. Le code qu'il émet garde des noms courts (`$p0`, `$n`, `v`) : il est régénéré et ne se lit pas à la main.
- **Code porté d'une bibliothèque tierce.** `tools/pug-compiler/src/pug/` (lexer et parser Pug) garde ses noms d'origine : les conserver permet de comparer le code à l'amont et d'y reporter les corrections.
- **Noms publics documentés.** Ils suivent S1 comme le reste, mais un renommage est un changement cassant : il se décide explicitement et se trace dans le CHANGELOG, la spec et les ADR qui le citent (`keyAttr` devenu `keyAttribute`, `TFeatureRef` devenu `TFeatureReference`).
- **Références de la théorie.** `I39`, `ADR-14`, `D18`, `G7` sont admis en commentaire, jamais dans un identifiant : ce sont des références, pas des noms.
- **Indices de boucle.** `i` est interdit : on écrit `index`, ou un `for…of`.

### Migration de `ctx`

`ctx` est le nom le plus répété de l'API documentée (`ctx.trigger`, `ctx.mutate`, `ctx.cause`). Il n'est pas une exception : il devient `context` partout, documentation et théorie comprises. L'ordre suit « théorie → docs → code » : `docs/theorie.md`, le reste de `docs/` hors `docs/archive/`, puis `packages/` (suivi de `pnpm run build:no-watch`, ADR-30), puis `tests/`. Un commit par étape.

**S10 — Le code MUST se lire comme un texte (programmation lettrée).** Chaque étape d'une construction porte un nom, et un commentaire d'intention la précède.

- **Nommer chaque étape.** Une construction en plusieurs temps (un contrat, une configuration, un calcul) passe par des variables et des types intermédiaires nommés, dans l'ordre où le lecteur en a besoin. Un type composé n'inline pas ses composants.
- **Nommer avant d'employer un `typeof`.** Un `typeof` MUST NOT apparaître dans un argument de type : on écrit `type TCartFeatures = typeof cartFeatures;`, puis `TViewContract<TCartFeatures, …>`.
- **Commenter l'intention.** Chaque déclaration de premier niveau SHOULD être précédée d'un commentaire qui dit ce qu'elle apporte et pourquoi, jamais ce que le code dit déjà. Un commentaire qui paraphrase le code est proscrit.
- **Découper en sections.** Un fichier qui enchaîne plusieurs étapes les sépare par des titres numérotés (`// ─── 1. Features: what the View listens to and queries ───`), dans un ordre fixe par genre de fichier. L'ordre des composants de Bonsai est au [guide du framework, §1.1](FRAMEWORK-STYLE-GUIDE.md#11-ordre-canonique-dun-fichier-de-composant-s10).

```ts
// ✅
// ─── 1. Features: what the cart page listens to, triggers and queries ──────

/** The cart, for its lines and its total; the page edits quantities. */
const cartFeatures = {
  cart: { feature: CartFeature, listens: ["changed"], triggers: ["setQuantity"], queries: ["lines"] }
} as const satisfies TFeatureContract;
type TCartFeatures = typeof cartFeatures;

// ─── 2. UI: the elements the View writes or listens to ─────────────────────

const cartUi = {
  /** The total, written at creation and on each change of the cart. */
  total: ui<HTMLElement>()([])
} satisfies TUIContract;
type TCartUi = typeof cartUi;

// ─── 3. Contract ───────────────────────────────────────────────────────────

type TCartContract = TViewContract<TCartFeatures, TCartUi>;

// ❌
type TCartContract = TViewContract<typeof cartFeatures, typeof cartUi>;
```

Pourquoi : un composant se lit bien plus souvent qu'il ne s'écrit, et souvent par quelqu'un qui ne l'a pas écrit. Une construction nommée étape par étape se lit de haut en bas, sans reconstituer de tête une expression imbriquée ; chaque nom sert aussi d'ancre à l'autocomplétion et aux messages du compilateur, qui citent `TCartFeatures` plutôt qu'un type littéral déplié. C'est l'idée de la programmation lettrée de Donald Knuth : écrire d'abord pour le lecteur, l'ordre du texte suivant celui de l'explication.

**S11 — Les commentaires, les titres de tests et les messages affichés par le code MUST être écrits en anglais international et technique** ([ADR-34](../adr/ADR-34-documentation-francais.md), étendu aux titres de tests et aux messages des outils). Phrases courtes, vocabulaire du domaine, sans idiomes ni jeux de mots. Les termes de Bonsai gardent leur forme (*part*, *slot*, *binding*, *Feature*) ; les références de la théorie (`I39`, `D18`, `ADR-47`) restent telles quelles.

Restent en français : la documentation (`docs/`, READMEs), les ADR, les messages de commit, et les **exemples écrits dans la documentation**, dont les commentaires accompagnent un texte français. Le code **extrait d'une gate** pour figurer dans un guide garde ses commentaires anglais : c'est du code du dépôt, cité tel quel.

Pourquoi : les identifiants, les types et les messages d'erreur sont en anglais ; un commentaire dans une autre langue coupe la lecture au milieu d'une ligne. L'anglais technique se lit partout, y compris par qui ne lit pas la documentation en français, et ne laisse qu'une forme à chaque terme. Les titres de tests et les messages des outils suivent la même règle : Jest et la console les affichent avec les messages d'erreur. Un exemple écrit pour la documentation, lui, fait partie du texte qu'il illustre.

## 3. Organisation des fichiers

Cette section applique les quatre principes **LIFT** du guide d'Angular, dans cet ordre de priorité :

1. **Locate** : trouver le code doit être rapide et intuitif.
2. **Identify** : on sait ce que contient un fichier dès qu'on lit son nom.
3. **Flat** : l'arborescence reste aussi plate que possible ; un sous-dossier ne se crée que s'il apporte une valeur claire.
4. **Try to stay DRY** : on évite la répétition, sauf si cela dégrade les trois premiers principes.

**S2 — La liste des fichiers d'un dossier MUST suffire à comprendre de quoi se compose l'unité logique qu'il contient**, sans ouvrir un seul fichier. Le dossier sert de table des matières : chaque fichier en est une entrée.

Pourquoi : *Locate* et *Identify*. Ouvrir un fichier pour savoir ce qu'il contient coûte une lecture ; un nom juste la rend inutile.

**S3 — Un fichier MUST porter une seule responsabilité, et son nom MUST la nommer.** Les fichiers monolithiques sont proscrits : un fichier qui couvre plusieurs responsabilités se découpe en autant de fichiers.

Le segment responsabilité dit ce que le fichier exporte et ne peut pas se confondre avec celui d'un fichier voisin : dans `ui/`, `view.ui-builder.ts` (la fonction `ui()`) et `view.ui-contract.types.ts` (ses types) se distinguent sans ouverture.

Pourquoi : un fichier à responsabilité unique se lit, se teste et se relit en entier. Ses dépendances disent ce dont cette responsabilité a besoin, et rien d'autre. C'est la *Rule of One* d'Angular (Style 01-01).

**S4 — Un nom de fichier MUST suivre la forme `unité.responsabilité[.catégorie].ts`**, d'après la nomenclature de John Papa. Le point sépare les segments ; le tiret sépare les mots à l'intérieur d'un segment (`ui-builder`). Chaque segment s'écrit en mots entiers (S1).

- **unité** : l'unité logique à laquelle le fichier appartient (`view`, `router`, `kernel`).
- **responsabilité** : la partie de l'unité que le fichier porte (`dom-events`, `render`). Absente pour le fichier qui porte l'unité elle-même (`view.class.ts`).
- **catégorie** : la nature du contenu, uniquement pour une liste fermée. Un module de fonctions n'a pas de catégorie : sa responsabilité suffit à le nommer.

| Catégorie | Contenu |
| --- | --- |
| `class` | une seule classe |
| `types` | uniquement des types |
| `constants` | uniquement des constantes |
| `errors` | des classes d'erreur |

Il n'existe pas de catégorie `base` : l'abstraction d'une classe se lit dans le code, pas dans le nom. Les fichiers de test portent le suffixe `.test` et vivent dans `tests/`.

Exception unique : le **point d'entrée** d'un package reste `src/bonsai-<nom>.ts` (`bonsai-view.ts`), nom attendu par le build et par chaque `package.json`. Il ne ré-exporte que la surface publique.

Pourquoi : le regroupement suit l'unité logique, pas la nature du code (Style 04-07 d'Angular, *folders-by-feature*). L'unité en tête regroupe ses fichiers dans tout listing, même hors de leur dossier (onglet d'éditeur, trace d'erreur, recherche). La catégorie, quand elle existe, dit avant toute ouverture si le fichier contient des types, une classe ou des erreurs (Style 02-01, `hero-list.component.ts`). Elle reste limitée à une liste fermée : les frameworks à modules nomment le fichier par l'unité et la responsabilité, sans catégorie.

**S5 — La frontière entre public et interne MUST se lire dans le point d'entrée seul.** Le point d'entrée ne ré-exporte que la surface consommatrice (I80) ; ce qui n'en fait pas partie mais reste exporté porte `@internal`. Le nom d'un fichier n'exprime jamais la visibilité.

Pourquoi : un nom de fichier qui porte la visibilité change à chaque promotion ou déclassement d'un symbole. Le point d'entrée est déjà l'unique surface du package.

**S6 — Un sous-dossier SHOULD se créer au-delà de 7 fichiers dans un dossier, et le fichier garde son nom complet.** (John Papa : envisager un sous-dossier entre 3 et 7 fichiers.)

Pourquoi : le nom complet (`view.template-check.ts`) reste lisible et retrouvable hors de son dossier, dans un onglet d'éditeur ou une trace d'erreur.

**S7 — Un fichier SHOULD NOT dépasser 400 lignes.** Au-delà, la relecture vérifie S3. Exception : les modules `*.template.ts`, générés par `pnpm pug` et jamais édités à la main.

Pourquoi : Angular recommande d'envisager 400 lignes au plus par fichier (*Consider*, Style 01-01). Un SHOULD, pas un MUST : un fichier de types cohérent peut légitimement être long.

### Exemple

Le paquet `view`, avant et après son découpage (branche `code-style`). Le fichier d'entrée de 1148 lignes devient 118 lignes de ré-exports.

```text
view/src/                        view/src/
  bonsai-view.ts   (1148 l.)       bonsai-view.ts                       point d'entrée, ré-exports
  projection-list.ts               view.class.ts                        classe View
  projection-switch.ts             view.contract.types.ts               TViewContract, paramètres
                                   view.description.ts                  description au noyau (I48)
                                   view.dom-admission.ts                admissions DOM (I84, D20, ADR-23)
                                   view.namespaced-key.ts               clé « espace:nom »
                                   handlers/
                                     view.handlers.types.ts             faits, contextes, callbacks (D18)
                                     view.handler-contexts.ts           contextes donnés aux handlers
                                     view.handler-names.ts              noms de handlers (I48)
                                   ui/
                                     view.dom-events.types.ts           événements DOM admis (ADR-15)
                                     view.ui-contract.types.ts          clés UI, sélecteurs (ADR-14)
                                     view.ui-builder.ts                 ui()
                                   render/
                                     view.template-bindings.types.ts    bindings de templates (ADR-26)
                                     view.template-bind.ts              bind()
                                     view.template-check.types.ts       binding vérifié
                                     view.template-check.ts             vérifications des bindings
                                     view.template-project.ts           projection des bindings
                                   projection/
                                     view.projection.types.ts           projection sur une clé UI
                                     view.projection-list.types.ts      options de la liste
                                     view.projection-list.class.ts      ProjectionList
                                     view.projection-switch.types.ts    branches conditionnelles
                                     view.projection-switch.class.ts    ProjectionSwitch
```

Le nom de fichier prime sur le nom de dossier : `render`, `handlers` ou `contract` seuls ne disent pas à quelle unité ils appartiennent.

## 4. Mise en forme

**S8 — Le code MUST être mis en forme par dprint, configuré par `dprint.json` à la racine.** Largeur de ligne 100, indentation de 2 espaces, guillemets doubles, points-virgules, pas de virgule finale, opérateur binaire en fin de ligne quand une expression se coupe (`a &&` puis `b` à la ligne), espace après `new` dans un type constructeur (`new () => T`). `pnpm format` met en forme ; `pnpm format:check` échoue sur un fichier non conforme, en pre-commit et en CI. Les modules `*.template.ts` générés et le portage Pug (`tools/pug-compiler/src/pug/`) en sont exclus, comme pour S1.

Pourquoi : une mise en forme appliquée par un outil ne se discute plus en relecture. dprint plutôt que Prettier : Prettier recolle sur une ligne des paramètres coupés à la main dès qu'ils tiennent dans la largeur, ce qui rend S9 impossible ; dprint garde les retours à la ligne de l'auteur.

**S9 — Au-delà de deux paramètres ou de deux arguments, chacun MUST être sur sa propre ligne.** La règle vaut pour les déclarations (fonction, méthode, constructeur, fonction fléchée, signature de type) comme pour les appels (`f(…)`, `new C(…)`). `pnpm format:check` vérifie S9 ; `pnpm format` coupe la liste après la parenthèse ouvrante et dprint place un élément par ligne.

```ts
// ✅
context.mutate(
  "cart:addItem",
  { payload },
  (draft) => {
    draft.items.push(payload);
  }
);
emit("itemAdded", { item });

// ❌
context.mutate("cart:addItem", { payload }, (draft) => {
  draft.items.push(payload);
});
```

Pourquoi : à partir de trois éléments, une liste sur une ligne se lit mal et se compare mal ; un élément par ligne rend chacun visible, et un ajout ou un retrait ne touche qu'une ligne du diff. La largeur seule ne suffit pas : une liste courte de trois éléments tient sur une ligne sans en devenir plus lisible.

## Sources

- [Angular App Structuring Guidelines](https://johnpapa.net/angular-app-structuring-guidelines/), John Papa : LIFT, seuil de 3 à 7 fichiers par dossier.
- [Ancien guide de style officiel d'Angular](https://v18.angular.dev/style-guide) : Rule of One et 400 lignes (Style 01-01), nommage (Style 02), folders-by-feature (Style 04-07), vocabulaire Do / Consider / Avoid / Why.
- [Guide actuel, angular.dev](https://angular.dev/style-guide).
- Donald E. Knuth, « Literate Programming », *The Computer Journal*, 27(2), 1984 : S10.

# Distribution : mode IIFE et mode ESM modulaire

> 🟢 **Aligné sur le code livré, statuts relus contre la théorie V0.9.5 (29 décembre 2026)** pour les bundles et la topologie (§2, §4) ; le mode ESM modulaire (§3) est une cible strate 2+. En cas d'écart, la [théorie](../../theorie.md) prévaut ([règle de confiance](../../README.md#règle-de-confiance-et-dalignement)).

> **Deux modes de distribution, `BonsaiRegistry`, topologie des packages**

[← Retour à l'architecture](README.md)

---

> Décisions : [ADR-27](../../adr/ADR-27-mode-esm-modulaire.md) (modes de distribution),
> [ADR-28](../../adr/ADR-28-monorepo-packages.md) (topologie), [ADR-29](../../adr/ADR-29-toolchain-build.md) (build).
>
> ## ⏳ Périmètre d'implémentation
>
> **Livré** : un runtime `core/dist/bonsai.js` (développement), `bonsai.prod.js`
> (production, `__DEV__` à `false`, ADR-06, minifié avec les noms de classes
> et de fonctions conservés) et `bonsai.d.ts`, format ES, autonomes : aucun
> import à l'exécution (ADR-29), budget gzip du bundle de production contrôlé par
> `tests/integration/bundles-dev-prod.test.ts` ; consommés comme une application
> monolithique (§2). **Non livré** (strate 2+, hors v1) :
> `BonsaiRegistry`, modules `*.esm.js` par composant, bundle IIFE, CLI `bonsai build`.

## 1. Deux modes de distribution

| Aspect | Mode IIFE (bundle) | Mode ESM modulaire (cible) |
| --- | --- | --- |
| **Livraison** | un fichier (`bonsai.iife.js` + code applicatif) | runtime `bonsai.esm.js` + un module `*.esm.js` par composant |
| **Chargement** | `<script>` classique | `<script type="module">` |
| **Résolution** | au build (bundler) | au runtime (navigateur) |
| **`BonsaiRegistry`** | inutile | obligatoire |
| **Types** | `bonsai.d.ts` | un `*.d.ts` par module, toujours livré avec son `.esm.js` |
| **Cas d'usage** | application monolithique fermée | CMS, back-offices, modules livrés par des équipes différentes |

## 2. Bootstrap monolithique

Tous les composants sont connus au build. C'est le mode livré aujourd'hui.

```typescript
import { Application, type StrictManifest } from "@bonsai/core";
import { AppFoundation } from "./app.foundation";
import { CartFeature } from "./Cart/cart.feature";
import { UserFeature } from "./User/user.feature";

export type AppManifest = { cart: unknown; user: unknown };

const features = {
  cart: CartFeature,   // clé = namespace (ADR-08)
  user: UserFeature,
} satisfies StrictManifest<AppManifest>;

new Application({ foundation: AppFoundation, features, document }).start();
```

## 3. Mode ESM modulaire — `BonsaiRegistry`

> ⏳ Cible, non livré.

Les composants sont des modules ES natifs chargés par le navigateur. Chaque
module déclare ses composants auprès du `BonsaiRegistry` au chargement ; le
bootstrap collecte ces déclarations pour **alimenter le manifest applicatif**,
puis démarre l'Application exactement comme en §2.

```html
<!-- 1. Runtime -->
<script type="module" src="/bonsai/bonsai.esm.js"></script>
<!-- 2. Modules métier : l'ordre HTML est l'ordre d'exécution -->
<script type="module" src="/modules/cart/cart.feature.esm.js"></script>
<script type="module" src="/modules/user/user.feature.esm.js"></script>
<!-- 3. Bootstrap, en dernier -->
<script type="module" src="/app/bootstrap.esm.js"></script>
```

Contraintes du registry :

- le **namespace reste la clé du manifest** (ADR-08) : le registry ne l'invente pas et ne le lit pas sur la classe ;
- l'API publique reste `new Application({ foundation, features })` : pas de `app.register()` ;
- `collect()` rend un instantané immuable et **verrouille** le registry ; un enregistrement après `collect()` est une erreur en mode strict, ignoré sinon ;
- déclarer deux fois le même namespace est une erreur (I21) ;
- `reset()` n'existe que pour les tests ;
- c'est un singleton runtime, contrairement à la racine du noyau, propre à chaque Application.

> **Point ouvert** (ADR-27) : un manifest alimenté au runtime ne bénéficie plus
> de `satisfies StrictManifest` pour les modules chargés tard ; seul le filet
> runtime de `start()` (I21) s'applique. La forme exacte de l'API de
> déclaration sera fixée avec ce point.

---

## 4. Topologie des packages (ADR-28)

Un package pnpm par composant. Dépendances `@bonsai/*` **déclarées** aujourd'hui
dans les `package.json` :

```text
@bonsai/types      @bonsai/immer    @bonsai/rxjs    @bonsai/valibot   (feuilles)
@bonsai/error      → types
@bonsai/kernel     → types, immer      (noyau d'exécution, hors composants)
@bonsai/entity     → error, immer
@bonsai/feature    → entity, error, kernel, types
@bonsai/view       → kernel
@bonsai/composer   → error, feature, view
@bonsai/foundation → composer
@bonsai/router     → entity, kernel, feature
@bonsai/host       → error, kernel, router   (adaptateurs de l'hôte, ADR-36)
@bonsai/application→ error, kernel, feature, foundation, router, host
@bonsai/core       → barrel : ré-exporte les packages de composant
```

Le graphe est un DAG. Le Behavior vit dans `@bonsai/view` (ADR-21). `@bonsai/host` dépend de `@bonsai/router` : l'adaptateur historique écoute et commande la Feature de navigation.

> ⚠️ **Frontières non imposées** : TypeScript et Jest résolvent `@bonsai/*` par
> alias de chemins, sans consulter les `dependencies`. `view` importe
> `@bonsai/feature`, `@bonsai/composer` et `@bonsai/types` sans les déclarer ;
> `composer` importe `@bonsai/kernel`, `foundation`
> importe `@bonsai/kernel`, sans les déclarer non plus (des imports de types
> pour la plupart), et cela compile. Voir
> ADR-28 (références de projet ou règle de lint à mettre en place).

### Convention d'import — deux audiences, deux règles

**Développeur d'application** (consommateur du framework) :

```typescript
// ✅ Un seul import à connaître
import { Application, Feature, Entity, View, Composer } from "@bonsai/core";

// ❌ Interdit — imports internes réservés au framework
import { Entity } from "@bonsai/entity";
```

**Développeur framework** (code inter-packages) :

```typescript
// ✅ Import depuis le package du composant — dépendance explicite
import { Entity } from "@bonsai/entity";
import { Feature } from "@bonsai/feature";
import { Root } from "@bonsai/kernel"; // noyau d'exécution

// ❌ Interdit — crée des dépendances circulaires et masque le DAG
import { Entity } from "@bonsai/core";
```

**Tests — l'import dépend du niveau :**

| Niveau | Import | Objectif |
| --- | --- | --- |
| **Unit** (`tests/unit/`) | `from "@bonsai/entity"` | Prouve l'isolation, charge le minimum |
| **Intégration** (`tests/integration/`) | `from "@bonsai/core"` | Teste comme un consommateur |
| **E2E** (`tests/e2e/`) | `from "@bonsai/application"` et la fixture partagée (`@bonsai/entity`, `@bonsai/feature`, `@bonsai/view`…) | Imports directs hérités ; `@bonsai/core` couvre aussi ces composants (ADR-28) |

### Structure d'un package composant

```text
packages/{name}/
  package.json          → "@bonsai/{name}", dépendances @bonsai/* nécessaires uniquement
  tsconfig.json         → extends tsconfig.base.json (présent sur error, immer, kernel, rxjs, types, valibot seulement)
  src/
    bonsai-{name}.ts    ← point d'entrée : ré-exports de la surface publique seulement (S5)
    {name}.{responsabilité}[.catégorie].ts ← un fichier par responsabilité (S3, S4 du guide de style)
  dist/                 → artefact versionné (ADR-30)
```

`@bonsai/core` (dans `core/`) est le seul méta-package : barrel pur, sans code
propre, qui ré-exporte la surface publique des composants, sauf la racine du
noyau (`Root`), interne (I15) ; `tests/integration/core-barrel.test.ts` le vérifie
sur la source et sur les deux bundles.

---

## Lecture suivante

→ [Erreurs](erreurs.md) — catégories d'erreurs, unité de validation, diagnostics

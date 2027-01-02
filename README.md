[![🇬🇧 English documentation](https://img.shields.io/badge/docs-english-blue)](./README-EN.md)
[![Version](https://img.shields.io/badge/version-0.2.0-informational)](CHANGELOG.md)
[![Tests](https://img.shields.io/badge/tests-696%20passed-brightgreen)]()
[![Coverage](https://img.shields.io/badge/coverage-100%25%20lignes%20%C2%B7%2098%25%20branches-brightgreen)]()
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue)]()

# Framework Bonsai

> 🧪 **Release candidate** — version `1.0.0-rc.1` (décembre 2026) : toutes les strates de la v1 (ADR-31) sont livrées. L'API est candidate à la stabilité ; elle peut encore changer avant la `1.0.0` (ADR-33).

Framework TypeScript pour applications frontend opinionées — architecture événementielle, flux de données strictement unidirectionnel, sécurité au compile-time, et une philosophie « le type EST le contrat ».

---

## Pourquoi Bonsai

La plupart des frameworks frontend te _laissent_ structurer une app. Bonsai te **force** à la structurer correctement — le type system rejette de lui-même les architectures qui violent le flux unidirectionnel.

- **Une seule direction, sans exception** : `View → Command → Feature → Event → View`. Les Views n'émettent jamais. Les Features ne touchent jamais le DOM. Le compilateur l'impose.
- **State encapsulé** : chaque Feature possède exactement une Entity. La mutation passe par une unique méthode `mutate(intent, recipe)` (Immer en interne), dont l'intent appartient à la liste fermée que déclare l'Entity. Pas de setters, pas de proxies réactifs qui fuient.
- **Traitements transactionnels** : chaque traitement s'exécute dans une unité de validation. Un échec la défait entièrement — état et messages — et aucun de ses effets sur le DOM n'est engagé : ils ne le sont qu'après validation.
- **TypeScript DX-first** : les handlers sont auto-découverts par leur nom (`onAddItemCommand`, `onCartItemAddedEvent`). Pas de boilerplate d'enregistrement, pas de décorateurs, IntelliSense complète.
- **Dépendances déclarées** : une Feature déclare d'un bloc les Channels qu'elle écoute et interroge (`get dependencies()`) ; une Query vers un Channel non déclaré ne compile pas, et le noyau la refuse en filet.
- **DOM chirurgical** : les vues se mettent à jour par projections N1 (`getUI("total").text("9.99")`) et par templates Pug compilés (N2/N3) alimentés par Query — pas de virtual DOM, pas de diffing.

## Statut

| Composant | Rôle | Statut |
| --- | --- | --- |
| `@bonsai/kernel` | Noyau d'exécution : `Root`, unités de validation, file différée, Queries, parts, effets | 🟢 Livré |
| `@bonsai/application` | Bootstrap depuis le manifest applicatif, une racine par Application | 🟢 Livré |
| `@bonsai/feature` · `@bonsai/entity` | Logique métier et état (strate 1a : patches, handlers par clé) | 🟢 Livré |
| `@bonsai/foundation` · `@bonsai/composer` · `@bonsai/view` | Layout, composition des Views, projections DOM N1, templates Pug, état local, Behaviors | 🟢 Livré |
| `@bonsai/router` | Feature `router` (navigation) | 🟢 Livré |
| `@bonsai/host` | Adaptateurs de l'hôte : socle déclaratif (`Adapter`, `ScopedAdapter`), historique, document, stockages local et de session, cycle de vie, viewport, défilement, connectivité, environnement ; `get adapters()` chez les consommateurs | 🟢 Strate 3 livrée |

Strates ([ADR-31](docs/adr/ADR-31-strates-perimetre-v1.md)) : strate 0 ✅ · 1a à 1d ✅ · 2a (état local) ✅ · 2b (Behavior) ✅ · 3a (socle des adaptateurs) ✅ · 3b (adaptateurs de premier jour) ✅ · 3c (catalogue synchrone) ✅ · 2c-1 (hydratation SSR) ✅ · 2c-2 (DevTools) ✅.

**Gates E2E** verts, sans aucun mock, dans un vrai DOM (jsdom) :

- [`strate-0.cart-round-trip.test.ts`](tests/e2e/strate-0.cart-round-trip.test.ts) — clic → Command → mutation → Event → projection ;
- [`navigation-round-trip.test.ts`](tests/e2e/navigation-round-trip.test.ts) — clic sur un lien → route → adresse → retour arrière de l'utilisateur ;
- [`strate-1.catalog-cart-stock.test.ts`](tests/e2e/strate-1.catalog-cart-stock.test.ts) — trois Features chorégraphiées, Queries et templates ;
- [`strate-2.local-state-behavior.test.ts`](tests/e2e/strate-2.local-state-behavior.test.ts) — état local de la View et Behavior ;
- [`strate-3b.persisted-cart-title.test.ts`](tests/e2e/strate-3b.persisted-cart-title.test.ts) — panier persisté dans le stockage local et restauré après rechargement, titre projeté depuis le domaine, raccourci global relayé ;
- [`strate-2c.hydration.test.ts`](tests/e2e/strate-2c.hydration.test.ts) — page rendue par le serveur adoptée sans être réécrite, `serverState`, SSR et SPA dans un même slot ;
- [`strate-2c.devtools.test.ts`](tests/e2e/strate-2c.devtools.test.ts) — registre, chaîne causale, erreurs, snapshot et restauration, trace bornée ;
- [`strate-3c.synchronous-catalogue.test.ts`](tests/e2e/strate-3c.synchronous-catalogue.test.ts) — point de rupture affiché, retour en haut sur changement de route, passage hors ligne, langue de l'environnement.

## Aperçu rapide

```ts
// Entity — l'état d'une Feature, modifié uniquement par des recettes Immer.
class CartEntity extends Entity<TCartState, "cart:addItem"> {
  protected defineInitialState(): TCartState {
    return { items: [], total: 0 };
  }
}

// Feature — possède l'Entity, traite les Commands, émet les Events, répond aux Queries.
// Le namespace vient de la clé du manifest applicatif (ADR-08) — pas de `static namespace`.
const cartFeatureDependencies = {} as const satisfies TFeatureDependencies; // listens, queries, dependsOn
type TCartFeatureDependencies = typeof cartFeatureDependencies;

class CartFeature
  extends Feature<CartEntity, TCartDef, "cart", TCartFeatureDependencies>
  implements TFeatureCallbacks<TCartDef, CartEntity, TCartFeatureDependencies>
{
  static readonly channel: TChannelToken<TCartDef, "cart"> = { namespace: "cart", events: ["itemAdded"] };
  get dependencies() { return cartFeatureDependencies; }
  protected get Entity() { return CartEntity; }

  onAddItemCommand(payload: TCartItem, context: TFeatureContext<TCartDef, CartEntity>): void {
    context.mutate("cart:addItem", (draft) => {
      draft.items.push(payload);
      draft.total += payload.price * payload.quantity;
    });
    context.emit("itemAdded", { item: payload });
  }

  onTotalQuery(_params: null, _context: TFeatureQueryContext): number {
    return this.entity.state.total;
  }
}

// View — contrat modulaire (ADR-14) : features + uiEvents + uiElements.
const features = {
  cart: { feature: CartFeature, listens: ["itemAdded"] as const,
          triggers: ["addItem"] as const, queries: ["total"] as const },
} satisfies TFeatureContract;
type TFeatures = typeof features;

const uiEvents = {
  addButton: ui<HTMLButtonElement>()(["click"]),
  total: ui<HTMLSpanElement>()([]),
} satisfies TUIContract;
type TUiEvents = typeof uiEvents;

const uiElements = {
  addButton: "[data-ui='addButton']",
  total: "[data-ui='total']",
} satisfies TUIElements<TUiEvents>;

type TCartViewContract = TViewContract<TFeatures, TUiEvents>;

class CartView extends View<TCartViewContract> implements TViewCallbacks<TCartViewContract> {
  get features()   { return features; }
  get uiEvents()   { return uiEvents; }
  get uiElements() { return uiElements; }
  get markup()     { return `<button data-ui="addButton">Ajouter</button> <span data-ui="total">0.00</span>`; }

  // Imposé par `events: ["click"]` sur addButton (vérifié au compile-time).
  onAddButtonClick(_fact: TFact, context: TFactContext<TCartViewContract>): void {
    context.trigger("cart:addItem", { productId: "p1", quantity: 1, price: 9.99 });
  }

  // Imposé par `listens: ["itemAdded"]` ; un handler d'Event peut interroger, jamais commander.
  onCartItemAddedEvent(_payload: { item: TCartItem }, context: TEventContext<TCartViewContract>): void {
    this.getUI("total").text(context.query("cart:total", null).toFixed(2));
  }
}

// Composer — décide quelles Views occupent son slot ; Foundation — le layout de la page.
class MainComposer extends Composer<TComposerContract<Record<string, never>, { cart: typeof CartView }>> {
  get features() { return {}; }
  get views() { return { cart: CartView }; }
  resolve() { return [{ view: "cart" as const, key: "cart" }]; }
}
class AppFoundation extends Foundation {
  get composers() { return { main: { slot: "#main", composer: MainComposer } } as const; }
}

// Bootstrap — manifest applicatif typé (ADR-08).
new Application({
  features: { cart: CartFeature } satisfies StrictManifest<{ cart: unknown }>,
  foundation: AppFoundation,
  document,
}).start();
```

Exemple complet avec ses imports, vérifié par la gate E2E : [`tests/fixtures/cart-feature.fixture.ts`](tests/fixtures/cart-feature.fixture.ts).

**Une application entière** : [`examples/shop`](examples/shop/README.md), une boutique écrite comme un projet extérieur (`@bonsai/core` seul, `strict`), rendue par le serveur puis hydratée, et vérifiée dans Chromium par Playwright.

## Architecture en 30 secondes

```text
┌─────────────────────────────────────┐
│             Application             │  ← manifest, bootstrap
└─────────────────────────────────────┘
        │                       │
        ▼                       ▼
┌──────────────┐        ┌──────────────┐
│  Foundation  │        │   Features   │  ← possèdent l'état (Entity),
│   (slots)    │        │              │     traitent Commands et Queries
└──────────────┘        └──────────────┘
        │                    ▲      │
        ▼                    │      │
┌──────────────┐    Commands │      │ Events,
│   Composer   │     Queries │      │ réponses
│  (resolve)   │             │      ▼
└──────────────┘        ┌──────────────┐
        │               │     Root     │  ← racine du noyau,
        ▼               │   (kernel)   │     une par Application
┌──────────────┐ ─────▶ │              │
│     View     │ ◀───── │              │
│  (DOM N1)    │        └──────────────┘
└──────────────┘
```

- **Foundation** possède le layout de la page : un point d'ancrage (`<body>` par défaut) et des slots confiés à des Composers.
- **Composer** décide quelles **Views** monter, par clé, et ne recrée que ce qui a changé.
- **View** reçoit les faits du DOM, adresse des **Commands**, écoute des **Events**, interroge par **Queries** et projette sur le DOM.
- **Root**, la racine du noyau (`@bonsai/kernel`), exécute chaque traitement dans une unité de validation et achemine Commands, Events et Queries ; une par Application, interne au framework. Le **Channel** d'une Feature n'est qu'un contrat typé.
- **Feature** est le seul composant qui **émet des Events** et **possède de l'état mutable** (son Entity).

→ Théorie (fait autorité) : [docs/theorie.md](docs/theorie.md) · architecture : [docs/spec/1-philosophie.md](docs/spec/1-philosophie.md)

## Structure du dépôt

```text
bonsai/
├── core/              # méta-package @bonsai/core (re-exports) et bundles dist/
├── packages/          # 13 packages
│   ├── kernel/        application/  feature/  entity/
│   ├── foundation/    composer/     view/     router/
│   ├── error/         # hiérarchie BonsaiError, helpers invariant
│   ├── types/         # utilitaires TypeScript
│   └── immer/  rxjs/  valibot/   # wrappers de bibliothèques tierces
├── examples/shop/     # application d'exemple : rendu serveur, hydratation, Playwright
├── tests/
│   ├── unit/          # kernel/, domain/, error/ ; strate-0/ = gate de régression
│   ├── types/         # tests compile-time
│   ├── integration/   # scénarios cross-package, bundles dev/prod
│   └── e2e/           # 🚪 gates (panier, navigation)
├── lib/build/         # pipeline de build interne (Rollup + .d.ts)
├── tools/             # argument-layout, invariants, pug-compiler
└── docs/
    ├── theorie.md     # théorie — fait autorité
    ├── spec/          # spécification — les contrats
    └── adr/           # 35 ADR — décisions architecturales
```

## Développement

### Prérequis

- **Node.js** 23 (devcontainer) — la CI tourne sur Node 20
- **pnpm** 10+

### Commandes courantes

```bash
pnpm install                    # installe le workspace
pnpm tsc:check                  # type-check de lib/ uniquement
pnpm tsc:check:tests            # type-check de packages/ + tests/
pnpm tsc:check:strict           # type-check strict du code applicatif
pnpm test                       # suite de tests complète
pnpm test:unit                  # tests unitaires
pnpm test:e2e                   # gates E2E
pnpm test:regression            # gate de régression
pnpm test:coverage              # couverture avec rapport HTML
pnpm invariants:check           # cohérence du registre des invariants
pnpm run build                  # build de tous les packages (watch)
pnpm run build:no-watch         # build one-shot
```

### Quality gates

- **TypeScript** : le code applicatif compile sous `strict`. `pnpm tsc:check:strict` vérifie les paquets, publiés en source, et les tests, écrits comme une application ([ADR-14](docs/adr/ADR-14-contrats-types.md)) ; `pnpm tsc:check:tests` vérifie les mêmes fichiers avec les outils, sans `strict`. Le build (`lib/`) et le compilateur Pug (`tools/`) restent hors `strict`.
- **Couverture à 100 %** (instructions, branches, fonctions, lignes) dans chaque paquet, verrouillée par fichier dans `jest.config.ts` : toute ligne, branche ou fonction non couverte fait échouer la CI. La surface exportée par chaque paquet est figée par `tests/integration/public-surface.test.ts`.
- **Husky** ([ADR-33](docs/adr/ADR-33-workflow-git-ci.md)) : au commit, type-checks, invariants, gate de régression et format du message ; au push, suite complète. La **CI** GitHub Actions rejoue type-checks, couverture et invariants.
- **Artefacts versionnés** : tout changement de source dans `packages/` ou `core/` s'accompagne d'un `pnpm run build:no-watch` ([ADR-30](docs/adr/ADR-30-artefacts-versionnes.md)).

## Documentation

La documentation est rédigée en **français** — la langue de conception du projet (cf. [ADR-34](docs/adr/ADR-34-documentation-francais.md)). Des traductions anglaises sont prévues pour les documents stables.

| | |
| --- | --- |
| 🌱 **Théorie** | [docs/theorie.md](docs/theorie.md) — vocabulaire, axiomes, garanties, décisions ; fait autorité sur tout le reste |
| 📐 **Spec** | [docs/spec/](docs/spec/README.md) — contrats, signatures, invariants |
| 📋 **ADR** | [35 décisions](docs/adr/README.md) — chaque arbitrage architectural |
| 📖 **Guides** | [Rendu](docs/guides/RENDERING-GUIDE.md) et [formulaires](docs/guides/FORMS-GUIDE.md), exécutés par des gates ; [conventions de code](docs/guides/) — style TypeScript, style framework, tests |
| 🚪 **Strates** | [ADR-31](docs/adr/ADR-31-strates-perimetre-v1.md) — roadmap de livraison & gates |
| 🗂️ **Index** | [docs/README.md](docs/README.md) — point d'entrée de toute la documentation |
| 🛠️ **Build** | [lib/BUILD.md](lib/BUILD.md), [lib/DEVELOPER-GUIDE.md](lib/DEVELOPER-GUIDE.md) |
| 🇬🇧 | [English version](README-EN.md) — non maintenue en priorité tant que le projet n'est pas exposé publiquement |

## Licence

MIT © NCAC

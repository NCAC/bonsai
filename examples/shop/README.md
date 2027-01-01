# Boutique Bonsai — application d'exemple

Une boutique complète écrite avec Bonsai, **comme une application extérieure** : elle n'importe que `@bonsai/core`, compile sous `strict`, est rendue par le serveur puis hydratée par le client. Elle sert à éprouver l'API de la v1 ; ce qu'elle a révélé est dans le [journal des frictions](../../docs/rapports/frictions-exemple-boutique-2026-12-29.md).

## Lancer

```bash
pnpm install                          # à la racine du dépôt
pnpm --filter @bonsai-examples/shop dev    # http://localhost:5173
```

```bash
pnpm example:check                    # typage strict, puis styles : stylelint, validateur ROCS, architecture Sass
pnpm --filter @bonsai-examples/shop exec playwright install chromium   # une fois
pnpm example:test                     # 30 parcours, bureau et mobile, dont la conformité ROCS
pnpm --filter @bonsai-examples/shop templates   # recompile les templates Pug
```

## Ce qu'elle montre

| Fonction | Où | Règles |
| --- | --- | --- |
| Quatre Features chorégraphiées : catalogue, panier, compte, commande | `src/<fonctionnalité>/*.feature.class.ts` | D16, D17 : la commande émet `orderPlaced`, le panier et le compte y réagissent |
| Jetons des Channels à part des Features | `src/<fonctionnalité>/*.constants.ts` | évite le cycle d'imports d'une chorégraphie à double sens |
| Panier en stockage local, compte en stockage de session, restaurés au démarrage | `cart/cart.storage.ts`, `account/account.storage.ts`, `onInit` | ADR-37, C.1 |
| Pages dérivées de la route, Composer de page, slot imbriqué des étapes de commande | `navigation/navigation.routes.ts`, `shop.page-composer.class.ts`, `checkout/page/` | D15, ADR-41 |
| Textes en N1 : écrits à la création par `onCreated`, puis par le handler de l'Event | `header/`, `cart/page/`, `checkout/page/` | ADR-47 : aucun binding ni template pour un simple texte |
| Templates Pug compilés : listes, branches | `*.template.pug`, à côté de leur View | ADR-22, ADR-23, ADR-26 ; `//- @runtime @bonsai/core` |
| Liens internes pour toutes les Views | `navigation/navigation.links-behavior.class.ts` | Behavior (ADR-21), D20 |
| Formulaires : capture, état local, validation | `checkout/steps/`, `account/sign-in/` | ADR-17, ADR-44, guide des formulaires |
| Titre du document, retour en haut de page, menu selon le viewport | `navigation/navigation.document-title.class.ts`, `navigation.scroll.class.ts`, `header/` | ADR-37, ADR-38 |
| Rendu serveur et hydratation | `shop.server.ts`, `src/shop.prerender.ts`, `src/shop.client.ts` | ADR-24, ADR-39 |
| HTML et CSS en ROCS strict, styles en architecture Sass ROCS | `*.styles.scss` de chaque View, `src/styles/` | [ROCS](https://github.com/NCAC/ROCS-CSS) |

## Organisation

Le code suit le [guide de style](../../docs/guides/CODE-STYLE-GUIDE.md) du dépôt : un dossier par fonctionnalité (S3, *folders-by-feature*), des fichiers `unité.responsabilité[.catégorie].ts` (S4), une responsabilité par fichier, 7 fichiers au plus par dossier (S6), 100 colonnes (S8).

```text
src/
  shop.application.ts          l'Application, la même pour le serveur et le client
  shop.client.ts               le démarrage dans le navigateur, sur le serveurState
  shop.prerender.ts            le rendu serveur dans happy-dom
  shop.foundation.class.ts     la Foundation : slots de l'en-tête et de la page
  shop.page-composer.class.ts  la View de la page courante, dérivée de la route
  shop.styles.scss             la feuille : bootstrap, slots, feuille de chaque fonctionnalité
  catalog/  cart/  checkout/  account/
    <unité>.types.ts           le contrat du Channel, les données des templates
    <unité>.constants.ts       le jeton du Channel (et les données du catalogue)
    <unité>.storage.ts         le stockage (panier, compte)
    <unité>.entity.class.ts    l'Entity
    <unité>.feature.class.ts   la Feature
    <vue>/                     une View, son template Pug, la feuille de ses Blocs ROCS
  header/                      l'en-tête et son menu des catégories
  navigation/                  routes, liens, titre du document, défilement, page introuvable
  styles/                      tokens, behaviors, combinators, components, bootstrap
```

Le domaine est à la racine de chaque fonctionnalité ; chaque View vit dans un sous-dossier avec ce qu'elle seule utilise.
## ROCS

Le HTML et le CSS suivent strictement la spécification [ROCS](https://github.com/NCAC/ROCS-CSS) (1.1), et les styles l'[architecture Sass ROCS](https://github.com/NCAC/ROCS-CSS/tree/main/packages/sass-architecture).

- **Une classe au plus par élément** (§3.1), qui dit son rôle : Blocs en PascalCase, Éléments en `Bloc-camelCase` (§3.2). Les éléments riches sont promus en Blocs (§7) : `CatalogProduct`, `ProductSheet`, `CartLine`, `OrderHistoryEntry`, `CategoryMenu`.
- **Pages nommées** (régime `XxxPage`, §3.2) : `CatalogPage`, `ProductPage`, `CartPage`, `CheckoutPage`, `SignInPage`, `AccountPage`, `NotFoundPage`.
- **États sur l'élément qu'ils concernent** (§6.2.2 (3)) : `data-state="compact"` sur le menu, `hidden` sur son bouton et sa liste, `aria-expanded` sur le bouton. Aucune classe d'état.
- **La classe est aussi la prise du JavaScript** : les `uiElements` des Views désignent les éléments par leur classe ROCS (§1.1). Les `data-*` restants sont des prises non stylées : `data-item-id` (clé des listes, capture), `data-link`, `data-field`, `data-bonsai-part`.
- **Les `id` des slots** (`#header`, `#main`) servent la Foundation, jamais le CSS (§5).
- **Styles** : `tokens` → `behaviors` (déclarations atomiques) et `combinators` (spécialisations de [`@rocss/sass`](https://www.npmjs.com/package/@rocss/sass)) → `components` (assemblages) ; `bootstrap` émet les tokens, le document et le reset ; `blocks/` est la couche de consommation, un fichier par Bloc, où chaque règle ne fait qu'inclure.

Vérifications (`pnpm example:check` et `tests/shop.rocs.test.ts`) :

| Outil | Sur quoi | Exigence |
| --- | --- | --- |
| stylelint, configuration `@rocss/rocs/stylelint` | sources SCSS | 0 erreur, 0 avertissement |
| validateur `rocs --strict` (R01 à R09) | sources SCSS | 0 erreur, 0 avertissement |
| `sass-architecture check --strict --compile` | couches `src/styles/` | 0 erreur, 0 avertissement |
| validateur `analyzeHtml` | HTML vivant de chaque page et de chaque état, dans Chromium | aucun constat |
| contrôles propres | idem, et la feuille chargée | une classe par élément, aucun style en ligne ; sélecteurs d'une seule classe, sans combinateur ni `id`, attributs limités à `data-state` et `hidden` |

## Rendu serveur

Bonsai n'a pas de rendu serveur propre : il adopte un HTML qui porte `data-bonsai-part`, quel que soit qui l'a produit (ADR-39). Ici, le serveur le produit **en exécutant la même Application** dans un DOM émulé ([happy-dom](https://github.com/capricorn86/happy-dom)) à l'adresse demandée :

1. `render(url)` démarre l'Application, lit le HTML des slots et l'état des Entities (`devTools.getSnapshot()`), puis l'arrête ;
2. le serveur insère le HTML dans `index.html`, et l'état dans `<script type="application/json" id="bonsai-state">` ;
3. le client démarre la même Application avec `start({ serverState })` : le noyau adopte les parts (H1), les templates les reprennent sans les réécrire (H2 à H4), et le panier se restaure depuis le stockage du navigateur, que le serveur ne voit pas.

Une unité ou un effet en échec pendant le rendu fait échouer la requête : une page incomplète ne part pas.

## Parcours vérifiés

`tests/shop.*.test.ts`, dans Chromium, à 1 280 px et sur un Pixel 7 :

- rendu serveur sans JavaScript, état sérialisé, hydratation sans mutation ;
- panier : ajout, quantité, retrait, total, titre, restauration au rechargement ;
- commande en trois étapes avec erreurs de saisie, retour, confirmation ; le panier se vide et le compte garde la commande ;
- compte : connexion refusée puis acceptée, session conservée au rechargement, déconnexion ;
- navigation sans rechargement, retour arrière, retour en haut de page ;
- menu des catégories replié sous le point de rupture, y compris quand la fenêtre rétrécit ;
- conformité ROCS du HTML de chaque page et de chaque état, et de la feuille chargée.

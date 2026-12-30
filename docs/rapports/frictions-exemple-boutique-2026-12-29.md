# Journal des frictions — application d'exemple « boutique » (v1.0.0-rc.1)

> **Contexte.** Pour éprouver l'API de la `1.0.0-rc.1` avant de la figer (ADR-33), une application complète a été écrite **en consommateur strict** : `examples/shop/`, qui n'importe que `@bonsai/core`, sous `tsconfig` `strict`. Elle est rendue par le serveur (la même Application dans happy-dom) puis hydratée, et vérifiée par 26 parcours Playwright dans Chromium, à une taille de bureau et de téléphone.
>
> **Statut : à arbitrer.** Chaque entrée dit ce qui a gêné, où, et ce qui a été fait dans l'exemple. Seule F13 est corrigée dans le framework par la même PR. F18 à F22 viennent du passage de la boutique en ROCS strict.

## Ce qui a tenu

- **Hydratation** : sur une page rendue par le serveur, le client adopte toutes les parts sans recréer un nœud ni changer un texte (H1 à H4) ; le seul écart mesuré est F15. Sans JavaScript, la boutique reste navigable : les liens sont de vrais liens, servis par le serveur.
- **Bundles autonomes** (PR #57) : `core/dist/bonsai.js` se charge dans Node sous Vite SSR sans retouche.
- **Les règles protègent** : une Commande d'une Feature vers une autre (`triggers` entre Features) est refusée par le type de `TFeatureDependencies`. La règle D17 a imposé la bonne architecture, une chorégraphie par Events (`checkout:orderPlaced`, écouté par le panier et le compte).
- **Formulaires** : la capture (`capture: ["value"]`, ADR-44) avec une seule clé pour tous les champs (`data: ["field"]`), l'état local par étape, la validation dans la View puis dans la Feature : le pattern D du guide s'applique tel quel.
- **Adaptateurs** : stockages local et de session restaurés au démarrage (C.1), titre du document projeté, retour en haut de page, menu piloté par le point de rupture du viewport : aucun code d'hôte dans l'application.
- **Typage** : tout le code applicatif compile sous `strict` (ADR-14) ; les erreurs rencontrées pointaient de vrais défauts de l'application.

## Défauts du framework

| ID | Constat | Lieu | Effet | Proposition |
| --- | --- | --- | --- | --- |
| **F1** | Le noyau crée les parts avec le `document` **global**, pas avec celui passé à l'Application ; les templates compilés aussi (`document.createElement`). | `root.part-materialization.ts:88`, code généré par `tools/pug-compiler` | Un rendu serveur doit remplacer le `document` global le temps du rendu (`examples/shop/src/shop.prerender.ts`) ; une Application dans une iframe créerait ses nœuds dans le mauvais document. | Passer le `document` de l'Application jusqu'à la matérialisation et aux templates (`ownerDocument` du conteneur). **rc.2** |
| **F2** | Même classe que F1 : `ProjectionSwitch` teste `instanceof Comment` (global) et crée ses marqueurs avec le `document` global (`createComment`, `createDocumentFragment`). Les adaptateurs, eux, lisent bien la fenêtre de l'hôte (`host.window`). | `view.projection-switch.class.ts:32-44`, `:113` | Sans `Comment` global, les templates à branches échouent au rendu serveur (effet C.3) ; le client reconstruit silencieusement. | Tester `nodeType === Node.COMMENT_NODE` ; créer les marqueurs avec l'`ownerDocument` du conteneur. **rc.2** |
| **F3** | `bonsai.d.ts` déclare deux fois `Immer` (la classe interne d'immer et l'alias de namespace) : 3 erreurs `TS2300` pour un consommateur en `skipLibCheck: false`. | `core/dist/bonsai.d.ts` (aplatissement, ADR-29) | L'exemple garde `skipLibCheck: true`, la valeur de `tsc --init`. | Renommer à l'aplatissement, et un test qui compile `bonsai.d.ts` seul. **rc.2** |
| **F4** | `@bonsai/core` exporte à l'exécution des symboles internes : `ERROR_CATALOGUE`, `reasonOf`, `RESTORE_ENTITY`, `claimHost`. `public-surface.test.ts` contrôle chaque paquet, pas le barrel `core`. | `core/src/bonsai.ts` | Surface publique plus large que celle documentée. | Étendre le test au barrel ; ne ré-exporter que la surface publique. **rc.2** |
| **F5** | `onTrace` est public, mais le type de ses entrées (`TTraceEntry`, `TEngagementLine`) n'est pas exporté. | `@bonsai/core` | L'exemple le dérive de `ConstructorParameters<typeof Application>`. | Exporter les types de la trace. **rc.2** |

## Manques d'API

| ID | Constat | Contournement dans l'exemple | Proposition |
| --- | --- | --- | --- |
| **F6** | Aucune lecture publique de l'état des Entities pour produire un `serverState`, sauf `app.devTools.getSnapshot()`. | Le serveur démarre l'Application avec `devTools: true`. | Une lecture symétrique de `start({ serverState })`, par exemple `app.serverState()`. Ajout non cassant. |
| **F7** | Une View ne lit pas ses paramètres de création dans `template` (refusé, `OUTSIDE_HANDLER`), et le `select` d'un template ne les reçoit pas. | Le titre d'une catégorie passe par une Query ajoutée pour lui seul (`catalog:category`). | Donner les paramètres à `select`, comme à `params`. |
| **F8** | Un template lié à une Query doit citer au moins un Event dans `on` (« never empty »). | Le catalogue, statique, déclare un Event `productsChanged` que rien n'émet. | Admettre `on: []` pour un rendu unique à la création. |
| **F9** | Une Feature qui écoute un Channel doit traiter **chacun** de ses Events ; une View, elle, choisit les siens (`listens`). | Handlers vides `onCheckoutStepChangedEvent` dans le panier et le compte. | Une liste d'Events écoutés pour les Features aussi, ou un handler optionnel pour les Events non cités. |
| **F10** | Avec une chorégraphie à double sens (le panier écoute la commande, qui interroge le panier), les jetons `static channel` déclarés dans le module de chaque Feature forment un cycle d'imports. | Jeton de chaque Channel dans `<fonctionnalité>.constants.ts`, la Feature reprend `static readonly channel = cartChannel`. | Documenter ce motif dans le guide ; c'est la forme naturelle d'un domaine chorégraphié. |
| **F11** | La Query `get` d'un stockage type sa valeur par l'union de toutes les entrées de l'instance, pas par la clé demandée. | Une instance par entrée (`userStorage`, `ordersStorage`). | Typer `get` par la clé (Query générique ou une Query par entrée). |
| **F12** | Le routeur ne fait pas de correspondance de motifs (D15, assumé). | `pageOf(path)`, fonction pure partagée par le Composer de page et le titre du document. | Garder D15 ; un exemple de `pageOf` dans le guide du routeur suffit. |

## Outillage

| ID | Constat | Traitement |
| --- | --- | --- |
| **F13** | Le module d'exécution des templates compilés n'était qu'une option de ligne de commande (`--runtime`) : un `pnpm pug` à la racine recompilait les templates d'une application vers `@bonsai/view`, qu'elle ne peut pas importer. | **Corrigé dans cette PR** : directive `//- @runtime @bonsai/core` dans le template, qui l'emporte sur l'option ; codes `DUPLICATE_RUNTIME`, `EMPTY_RUNTIME`. |
| **F14** | Le compilateur Pug ne compile rien, sans message, quand les templates sont ignorés par git (il découvre les fichiers par `git ls-files`). | `examples/` ajouté au `.gitignore` (liste blanche). Proposition : signaler « aucun template trouvé » quand des chemins sont donnés. |
| **F15** | À l'hydratation, le noyau réécrit `data-bonsai-part` sur l'élément de slot même quand il porte déjà la bonne valeur : deux mutations sans effet visible. | Le test d'hydratation ne compte que les mutations qui changent une valeur. Proposition : n'écrire l'attribut que s'il diffère. |
| **F16** | Les types de Composer ne supportent pas `exactOptionalPropertyTypes` (`params?: undefined` contre `params?: Record`). L'option n'est pas dans `strict`. | Option retirée du `tsconfig` de l'exemple. |
| **F17** | `QUICK-START.md` décrivait encore l'état `0.2.0`. | Corrigé dans cette PR. |

## ROCS dans une application Bonsai

Le HTML et le CSS de la boutique suivent ensuite strictement ROCS et l'architecture Sass ROCS. Ce que cela a montré :

| ID | Constat | Côté | Traitement |
| --- | --- | --- | --- |
| **F18** | Un template lié se rend **dans** un conteneur, jamais à sa place : chaque liste a deux nœuds (`CatalogPage-products` qui contient `CatalogPage-productList`). | Bonsai | Le conteneur porte une classe de rôle, sans règle CSS. Proposition : permettre au template de remplacer le contenu de l'élément lié par sa propre racine. |
| **F19** | Le noyau enveloppe chaque part dans un `<div data-bonsai-part>` sans classe : un slot ne peut pas disposer les éléments d'une View (`display: flex` sur `ShopHeader` ne vise que l'enveloppe). | Bonsai | Chaque View enveloppe son contenu dans l'élément de son Bloc (`ShopNavigation`, `CatalogPage`…). Conforme ROCS (0 classe sur l'enveloppe), mais un nœud de plus par View. |
| **F20** | Les `uiElements` désignent les éléments par leur **classe ROCS** : le rôle sert aussi de prise au JavaScript (ROCS §1.1), et l'attribut `data-ui` des guides devient inutile. | Bonsai | Motif à recommander dans le guide des Views pour les projets en ROCS. |
| **F21** | Les combinators de `@rocss/sass` refusent une liste de sélecteurs (`&` doit être composé unique) : on ne peut pas factoriser `.ShippingForm-submit, .PaymentForm-submit` dès que le component a un état (`:hover`). | ROCS | Une règle par classe, la composition restant dans les components. À discuter dans le dépôt ROCS : la spécification autorise les listes de sélecteurs (§6.2.1), l'architecture Sass exige un `&` composé unique (§1.2), et l'implémentation la suit : les listes ne servent donc qu'aux règles sans combinator. |
| **F22** | Le validateur `rocs` avertit (R02) dès qu'un Élément atteint 3 segments, alors que la spécification déclare 3 segments conformes (§3.4, et son propre exemple `ProductFooter-addToBasket`). En `--strict`, un nom conforme fait échouer. | ROCS | `CatalogProduct-add` au lieu de `-addToCart`. À signaler au dépôt ROCS. |

## Observations (sans défaut)

- **Le serveur ne connaît pas l'écran** : il rend à 1 024 px ; sur un téléphone, le client replie le menu à l'adoption (trois attributs). C'est attendu ; le test le dit explicitement.
- **Un effet qui échoue côté serveur ne fait pas échouer le démarrage** (C.3 : l'effet est engagé après validation) et `devTools.getErrors()` ne liste que les unités. Le rendu serveur de l'exemple lit donc la trace (`onTrace`) et refuse une page dont un effet a échoué : sans cette garde, F2 passait inaperçu, le client reconstruisant ce que le serveur n'avait pas rendu.

## Recommandation

- **rc.2** : F1 à F5, corrections et ajouts non cassants ; F6 (ajout).
- **À trancher, peut-être cassant** : F7, F8, F9, F11, à instruire avec la piste X4 de la ROADMAP (cérémonie de déclaration).
- **Documentation** : F10, F12, F20.
- **Rendu** : F18 et F19, à instruire ensemble (le nombre de nœuds qu'impose une View).
- **Dépôt ROCS** : F21, F22.

# Boutique Bonsai — application d'exemple

Une boutique complète écrite avec Bonsai, **comme une application extérieure** : elle n'importe que `@bonsai/core`, compile sous `strict`, est rendue par le serveur puis hydratée par le client. Elle sert à éprouver l'API de la v1 ; ce qu'elle a révélé est dans le [journal des frictions](../../docs/rapports/frictions-exemple-boutique-2026-12-29.md).

## Lancer

```bash
pnpm install                          # à la racine du dépôt
pnpm --filter @bonsai-examples/shop dev    # http://localhost:5173
```

```bash
pnpm example:check                    # typage, en consommateur strict de @bonsai/core
pnpm --filter @bonsai-examples/shop exec playwright install chromium   # une fois
pnpm example:test                     # 26 parcours, bureau et mobile
pnpm --filter @bonsai-examples/shop templates   # recompile les templates Pug
```

## Ce qu'elle montre

| Fonction | Où | Règles |
| --- | --- | --- |
| Quatre Features chorégraphiées : catalogue, panier, compte, commande | `src/domain/` | D16, D17 : la commande émet `orderPlaced`, le panier et le compte y réagissent |
| Contrats et jetons des Channels à part des Features | `src/domain/channels.ts` | évite le cycle d'imports d'une chorégraphie à double sens |
| Panier en stockage local, compte en stockage de session, restaurés au démarrage | `src/domain/storages.ts`, `onInit` | ADR-37, C.1 |
| Pages dérivées de la route, Composer de page, slot imbriqué des étapes de commande | `src/interface/routes.ts`, `shop.foundation.ts`, `checkout.view.ts` | D15, ADR-41 |
| Templates Pug compilés : listes, branches | `src/interface/templates/` | ADR-22, ADR-23, ADR-26 ; `//- @runtime @bonsai/core` |
| Liens internes pour toutes les Views | `src/interface/links.behavior.ts` | Behavior (ADR-21), D20 |
| Formulaires : capture, état local, validation | `checkout.view.ts`, `account.view.ts` | ADR-17, ADR-44, guide des formulaires |
| Titre du document, retour en haut de page, menu selon le viewport | `src/host/shop.adapters.ts`, `header.view.ts` | ADR-37, ADR-38 |
| Rendu serveur et hydratation | `server.ts`, `src/server/prerender.ts`, `src/client.ts` | ADR-24, ADR-39 |

## Rendu serveur

Bonsai n'a pas de rendu serveur propre : il adopte un HTML qui porte `data-bonsai-part`, quel que soit qui l'a produit (ADR-39). Ici, le serveur le produit **en exécutant la même Application** dans un DOM émulé ([happy-dom](https://github.com/capricorn86/happy-dom)) à l'adresse demandée :

1. `render(url)` démarre l'Application, lit le HTML des slots et l'état des Entities (`devTools.getSnapshot()`), puis l'arrête ;
2. le serveur insère le HTML dans `index.html`, et l'état dans `<script type="application/json" id="bonsai-state">` ;
3. le client démarre la même Application avec `start({ serverState })` : le noyau adopte les parts (H1), les templates les reprennent sans les réécrire (H2 à H4), et le panier se restaure depuis le stockage du navigateur, que le serveur ne voit pas.

Une unité ou un effet en échec pendant le rendu fait échouer la requête : une page incomplète ne part pas.

## Parcours vérifiés

`tests/*.spec.ts`, dans Chromium, à 1 280 px et sur un Pixel 7 :

- rendu serveur sans JavaScript, état sérialisé, hydratation sans mutation ;
- panier : ajout, quantité, retrait, total, titre, restauration au rechargement ;
- commande en trois étapes avec erreurs de saisie, retour, confirmation ; le panier se vide et le compte garde la commande ;
- compte : connexion refusée puis acceptée, session conservée au rechargement, déconnexion ;
- navigation sans rechargement, retour arrière, retour en haut de page ;
- menu des catégories replié sous le point de rupture, y compris quand la fenêtre rétrécit.

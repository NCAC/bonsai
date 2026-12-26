# ADR-39 — Mise en œuvre de l'hydratation (strate 2c-1)

| Champ | Valeur |
| --- | --- |
| **Statut** | 🟢 Accepted |
| **Invariants impactés** | — |
| **Livré** | ✅ strate 2c-1 — gate `strate-2c.hydration` |
| **Spec** | [ADR-24](ADR-24-hydratation-ssr.md) · [5-rendu.md](../spec/5-rendu.md) · [application.md](../spec/3-couche-abstraite/application.md) |

## Contexte

L'[ADR-24](ADR-24-hydratation-ssr.md) fixe l'hydratation (H1 à H5) sans dire où chaque règle vit dans
le code livré depuis : matérialisation des parts par le noyau (ADR-19), templates alimentés par
Query (ADR-26), `ProjectionList` (ADR-23), stockages de la strate 3b. La strate 2c est livrée en deux
temps : l'hydratation d'abord (2c-1), les DevTools ensuite (2c-2).

## Décision

1. **H1 — Adoption par la clé de la part.** Quand le noyau matérialise la part d'une View dans un
   slot, il cherche parmi les enfants directs du slot un élément `data-bonsai-part="<clé>"` qu'aucune
   part vivante n'occupe : trouvé, il l'adopte ; absent, il le crée (ADR-19). L'attribut est celui
   que le noyau écrit lui-même : le serveur rend le même HTML que le client. Le mode est détecté par
   part : SSR et SPA coexistent dans une page.

2. **H2 — Une part adoptée n'est pas réécrite.** La View n'injecte pas son `template` initial ; ses
   templates liés à une Query appellent `setup()` sur le DOM existant puis `project()`, au lieu de
   `create()`. Le même code de View sert dans les deux modes ; aucune branche `if (SSR)` dans
   l'application.

3. **H3** est déjà livrée : `ProjectionList` adopte à sa construction les éléments qui portent leur
   attribut de clé (ADR-23).

4. **H4 — Première projection sans effet visible.** Sur une part adoptée, `project()` écrit les
   valeurs que le serveur a déjà rendues : le DOM ne change pas si les données sont les mêmes.

5. **Parts pré-rendues orphelines.** À sa première composition, le Composer retire de son slot les
   éléments `data-bonsai-part` dont la clé n'est pas composée : le serveur a pu rendre une page que
   le client ne compose plus (session expirée, autre route).

6. **H5 — `serverState`.** `app.start({ serverState })` donne à chaque Feature la part de l'état
   rangée sous son namespace : elle devient l'état initial de son Entity, à la place de
   `defineInitialState()`. Le noyau la gèle, et le schéma et les invariants de l'Entity la vérifient à
   la fin du démarrage (A4.a) : un état invalide fait échouer le démarrage (G7). Aucun Event n'est
   émis ; `onInit` s'exécute ensuite et peut encore l'ajuster. Une clé de `serverState` qui ne nomme
   aucune Feature est refusée (`UNKNOWN_SERVER_STATE`), pour qu'une faute de frappe ne passe pas en
   silence. Le framework ne lit jamais d'état dans le DOM : l'application choisit la source.

## Alternatives rejetées

- **Attribut de clé dédié au SSR** (`data-bonsai-ssr`) — deux attributs pour une même identité ; le
  serveur devrait rendre autre chose que le client.
- **Garder les parts orphelines** — une page mêlerait l'ancien rendu du serveur et la nouvelle
  composition.
- **`serverState` lu par la Feature dans `onInit`** — plus de code dans chaque Feature, et un état
  initial publié puis remplacé.

## Conséquences

- La matérialisation des parts expose `wasAdopted(element)` ; la View s'en sert au moment de
  l'engagement de ses projections, seul moment où l'élément existe (C.3).
- `Application.start(options?)` accepte `{ serverState }`.
- Une Feature qui dépend du stockage (ADR-37) et reçoit aussi un `serverState` voit d'abord ce dernier,
  puis son `onInit` décide (par exemple, le panier du stockage l'emporte).

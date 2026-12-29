# ADR-38 — Catalogue synchrone (strate 3c)

| Champ | Valeur |
| --- | --- |
| **Statut** | 🟢 Accepted |
| **Invariants impactés** | — |
| **Livré** | ✅ strate 3c — `ViewportAdapter`, `ScrollAdapter`, `ConnectivityAdapter`, `EnvironmentAdapter` dans `@bonsai/host` ; `coalesce: "frame"` ; projections communes ; gate `strate-3c.synchronous-catalogue` |
| **Spec** | [fiches des adaptateurs](../adaptateurs/README.md) · [ADR-36](ADR-36-socle-adaptateurs-hote.md) · [ADR-37](ADR-37-adaptateurs-premier-jour.md) |

## Contexte

La strate 3c complète le catalogue de la v1 par les adaptateurs dont la source est lue de façon
synchrone : le viewport (dimensions, points de rupture, orientation, préférences), le défilement de
la fenêtre, la connectivité et l'environnement (langues, fuseau, format régional).

Trois questions restaient ouvertes :

- **Regroupement.** Redimensionnement et défilement produisent des dizaines d'occurrences par
  seconde ; la politique de regroupement par défaut est une question restante des fiches (rubrique
  30), dans les limites de D19 : sélectionner une notification déjà contextualisée, abandonner les
  autres, sans fusion ni reconstruction de cause.
- **Points de rupture.** Leur forme de déclaration.
- **Défilement et routes.** Remonter en haut de page à chaque changement de route : le routeur émet
  un Event, qui ne donne pas le droit de commander (D18).

## Décision

1. **Un Event par image d'affichage.** Une notification peut déclarer `coalesce: "frame"` : seule
   la dernière occurrence de chaque image (`requestAnimationFrame`) est admise ; les précédentes
   sont abandonnées et comptées (`coalesced`), jamais fusionnées ni rattachées à une cause (D19).
   La qualification (C.4) est faite au moment de l'admission. `viewport:resized` et
   `scroll:scrolled` sont regroupés ainsi ; les autres notifications restent admises une à une. Une
   image demandée et non exécutée est annulée à l'arrêt de la racine.

2. **Points de rupture en largeurs minimales**, ordonnés, alignés sur un CSS mobile-first :
   `ViewportAdapter.with({ breakpoints: { sm: 0, md: 768, lg: 1200 } })`. Le point courant est le
   plus grand dont la largeur minimale est atteinte ; `viewport:breakpointChanged` l'annonce. Des
   requêtes média libres se déclarent à part : `with({ media: { print: "print" } })`, annoncées par
   `viewport:mediaChanged { name, matches }`. Les préférences de couleur et de mouvement sont
   toujours observées (`prefersDark`, `prefersReducedMotion`).

3. **Le défilement projette les routes.** Comme le titre du document (ADR-37), une sous-classe de
   `ScrollAdapter` déclare des projections : `router:routeChanged` en mode `push` → `scroll.toTop()`.
   La projection est une opération de l'adaptateur, non une Command ; l'Event ne donne aucun droit
   de commander. Seule une navigation `push` ouvre une page nouvelle : un retour arrière (`pop`) et
   la lecture initiale de l'adresse laissent agir la restauration du navigateur
   (`scrollRestoration`, réglable par `scroll:restore`), qu'un retour en haut systématique
   écraserait au rechargement. Les projections deviennent un mécanisme commun aux adaptateurs
   de l'interface (`TProjections`) : `dependencies`, `on`, `started`, plus les relais propres à
   chacun (raccourcis du document).

4. **Connectivité et environnement suivent le monde fermé** (fiches, rubrique 11) : aucune
   opération ne produit un passage en ligne ou un changement de langue ; une notification non
   corrélée à `refresh` est un fait indépendant. Le fuseau et le format régional n'ont pas de
   notification : seul `environment:refresh` les relit. Les langues sont normalisées
   (`Intl.getCanonicalLocales`).

## Alternatives rejetées

- **Fin de rafale** (un Event après N ms d'immobilité) — rien pendant le geste, et un délai à
  choisir.
- **Aucun regroupement** — chaque application regrouperait, et le journal serait saturé.
- **Requêtes média comme points de rupture** — l'ordre et le recouvrement entre points seraient à
  la charge de l'application.
- **Restauration du défilement par entrée d'historique** — couple l'historique et le défilement,
  sans preuve de réussite d'un défilement différé (fiche, rubrique 30) ; reportée.

## Conséquences

- `@bonsai/host` gagne `ViewportAdapter`, `ScrollAdapter`, `ConnectivityAdapter` et
  `EnvironmentAdapter`.
- La réaction à une notification reçoit `coalesced`, le nombre d'occurrences abandonnées dans son
  image (0 sans regroupement).
- `projections` et `documentProjections` du document reposent sur le mécanisme commun ; aucune
  différence pour l'application.

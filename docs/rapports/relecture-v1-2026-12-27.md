# Relecture d'ensemble avant la release v1 — 27 décembre 2026

> **Périmètre.** Code (`packages/*/src`, `core/src`), tests (`tests/`), spec et guides (`docs/spec`, `docs/guides`, `README.md`), registre des invariants (`docs/invariants/*.yaml`). Base : `develop` à `fa48cf9` (après la PR #49). Référentiels : [CODE-STYLE-GUIDE](../guides/CODE-STYLE-GUIDE.md) (S1–S9), [FRAMEWORK-STYLE-GUIDE](../guides/FRAMEWORK-STYLE-GUIDE.md), [TESTING](../guides/TESTING.md), théorie V0.9.5.
>
> **Statut : à valider.** Aucune correction n'est appliquée ; chaque proposition attend une décision.

## Verdict

Le code est prêt sur le style. Les tests sont à un cran de l'excellence. Deux points sont à trancher avant de poser le tag v1.

**Le style est respecté partout, et vérifié mécaniquement :**
- aucune abréviation dans un identifiant (S1) ;
- aucun fichier au-delà de 400 lignes (S7) ;
- aucun `private` TypeScript hors `private constructor` ;
- aucune `interface` ;
- `format:check` vert (S8, S9) ;
- noms de fichiers conformes à S4 ;
- un seul dossier au-delà de 7 fichiers (C1).

**La couverture globale est de :**
- 99,89 % des instructions ;
- 98,55 % des branches ;
- 99,71 % des fonctions ;
- 100 % des lignes.

11 paquets sur 14 sont à 100 % sur les quatre mesures. Tous les manques sont dans `@bonsai/host` et dans le noyau. L'hygiène des tests est bonne :
- aucun `skip`, `only` ni `todo` ;
- aucun mock dans les huit gates E2E ;
- 194 `@ts-expect-error` dans les tests de type.

**Les deux points à trancher :**

1. **S2 — Le périmètre réel de la v1.** La page de théorie annonce une « v1 complète », mais le registre compte 14 invariants `partiel` et 1 `cible`. Une partie de ces statuts est périmée. Il reste pourtant un vrai écart : les projections d'une View atteignent encore le contenu de ses slots (I32, I38, I40, I99). Il faut soit le livrer, soit le déclarer comme écart connu de la v1.
2. **X1 — Le mode `strict` du consommateur.** Un projet créé par `tsc --init` active `strict`. Dans ce mode, le code applicatif ne compile pas : 25 erreurs dans les gates E2E, qui sont écrites comme une application. Les causes sont au nombre de trois, toutes dans des contraintes publiques, et elles sont corrigibles sans rien casser.

## Défauts

### C — Code et style

| ID | Constat | Lieu | Gravité |
| --- | --- | --- | --- |
| **C1** | S6 : 11 fichiers dans un seul dossier, au-delà du seuil de 7. | `packages/host/src/adapter/` | mineure |
| **C2** | `reasonOf` est défini deux fois à l'identique (S3 : une responsabilité, un fichier). | `adapter.declaration.ts:62`, `storage.adapter.class.ts:44` | mineure |
| **C3** | Les trous de typage se concentrent dans `@bonsai/host` : 15 `as never` et 11 `any`, contre 1 et 2 dans le noyau. Deux d'entre eux sont visibles des sous-classes : `protected get projections(): TDocumentProjections<any>` et `TScrollProjections<any>`. | `document.adapter.class.ts:100`, `scroll.adapter.class.ts:78`, `viewport.adapter.class.ts:190-207`, `storage.adapter.class.ts:103-106`, `adapter.class.ts:96-228` | moyenne |
| **C4** | S5 : des symboles internes sont ré-exportés par un point d'entrée sans `@internal`. | `wasAdopted` et `DESCRIBE` (`bonsai-kernel.ts`), `RESTORE_ENTITY` (`bonsai-feature.ts`), `claimHost` (`bonsai-host.ts`) | mineure |

### X — Expérience développeur

| ID | Constat | Gravité |
| --- | --- | --- |
| **X1** | **Le code applicatif ne compile pas sous `strict`.** Le README l'assume (« aucun `tsconfig` n'active `strict` », ADR-14). Sous `--strict`, on compte 455 erreurs. Sans `strictFunctionTypes`, il en reste 189, presque toutes dans `tools/pug-compiler`. Dans le code de type applicatif, les erreurs ont trois causes : `Entity.invariants`, contravariant (28 occurrences) ; la contrainte de manifest `new (namespace: string) => Feature` face à un constructeur `(namespace: "cart")` (14) ; les contraintes de classe d'adaptateur `abstract new () => TAnyAdapterBase` et `TApplicationAdapter` (12). Aucune n'exige de casser l'API : signature en méthode, paramètre `never` en position contravariante. | **majeure** |
| **X2** | **La remédiation des erreurs est inégale.** `BonsaiError` prévoit un champ `suggestion` (« actionable hint »), mais seules 8 constructions sur 63 le renseignent. La correction se trouve parfois dans le message (`MISSING_HANDLER`, `NOT_AN_ADAPTER`), parfois nulle part : `DUPLICATE_ADAPTER`, `HOST_ALREADY_CLAIMED`, `NOT_STARTED`, `INVALID_SNAPSHOT`, `UNKNOWN_SERVER_STATE` ne citent que la règle violée. Il n'existe pas non plus de catalogue des codes d'erreur. | moyenne |
| **X3** | **Le bundle de production n'est pas minifié** : 693 Ko contre 695 Ko pour le bundle de développement, 128 Ko compressé, lignes jusqu'à 813 caractères. Il embarque Immer. Comme `dist` est versionné (ADR-30), c'est ce fichier qui sera publié. | moyenne |
| **X4** | **La cérémonie de déclaration.** Dans l'aperçu du README, le namespace `"cart"` s'écrit cinq fois : générique de la Feature, type du token, valeur du token, clé du manifest, intents. L'objet `dependencies` passe trois fois : générique, `implements`, getter. Les contrôles à la compilation garantissent la cohérence, donc rien de dangereux ici, mais c'est la première impression du framework. | faible (post-v1) |

### T — Tests

| ID | Constat | Gravité |
| --- | --- | --- |
| **T1** | **14 branches non couvertes**, 11 dans `host` (95,1 % des branches) et 3 dans le noyau. Certaines sont des comportements réels non testés : meta ou attribut racine absents, qui projettent `null` (`document.adapter.class.ts:309-310`) ; `scroll.to` sans `behavior` et l'effet avec `behavior` par défaut (`scroll.adapter.class.ts:117`, `:169`) ; raison d'échec qui n'est pas une `Error` (`reasonOf`) ; part détruite avant une exécution différée (`root.unit-context.ts:238`) ; désignation sans `keys` ni `ui` (`root.host-sources.ts:37`). D'autres sont des repli défensifs morts : `?? {}` (`adapter.declaration.ts:68`, `:305`), `index < 0` (`adapter.closed-world.ts:54`), `?? ""` (`storage.adapter.class.ts:141`). S'y ajoutent deux fonctions non couvertes de `bonsai-host.ts` (lignes 18 et 99) : des accesseurs de ré-export, que les tests contournent par import profond. | moyenne |
| **T2** | **Des seuils relâchés et périmés dans `jest.config.ts`.** `host` est à `{97, 78, 83, 98}` avec un commentaire d'avant la 3b, pour 99,7 / 95,1 / 99,3 / 100 mesurés. `kernel` est à `{98, 96, 98, 100}` pour 99,9 / 99,0 / 100 / 100. `view` est à 97 % sur les branches pour 100 % mesuré. Un recul de plusieurs points passerait donc la CI sans alerte. | moyenne |
| **T3** | S2 : tous les tests de type sont dans `tests/types/strate-0/`, y compris ceux des strates 1 à 3 (`host-*.types`, `behavior.types`, `view-local-state.types`). La liste des fichiers ne dit pas ce qu'ils couvrent. | faible |
| **T4** | Aucun test ne vérifie la compilation sous `strict` (lié à X1). | moyenne |

### S — Spec et documentation

| ID | Constat | Gravité |
| --- | --- | --- |
| **S1** | **La table des invariants contredit le registre.** `spec/reference/invariants.md` marque « ⏳ Cible » I7, I8, I9, I13, I58 et I65, alors que le registre les dit `livre`. `invariants:check` ne compare pas cette colonne au champ `etat`. | moyenne |
| **S2** | **Le registre est à requalifier, et le périmètre v1 à trancher.** Plusieurs commentaires sont périmés : I4 et I80 (« le Behavior n'existe pas encore (strate 2b) ») ; I25 (« non livré : Commands d'une Feature vers un adaptateur du domaine », livré en 3a et 3b) ; I38 et I99 (« Behavior (strate 2) »). I87, I89 et I91 n'ont aucun commentaire. Restent de vrais écarts : l'exclusion des slots par les projections (I32, I38, I40, I99), les clés de Channel en camelCase non contraintes (I103), I75 contrôlé par les seuls tests de type. | **majeure** |
| **S3** | **Des ⏳ restent sur du livré.** Glossaire : Behavior « ⏳ Strate 2b », Meta « ⏳ Strate 1b », `TBootstrapOptions`/`serverState` « non livrées » (livré sous `TStartOptions`). `lifecycle.md` (×2) et `state.md` : Behavior, ainsi que la sérialisation par snapshot « ⏳ SSR strate 2 ». `behavior.md` (×3) : « ⏳ livraison en strate 2b ». `view.md` : `behaviors` ⏳, et l'annexe A « templates, non livrée (strate 1c) » alors que les templates Pug sont livrés. FRAMEWORK-STYLE-GUIDE (×2) : Behavior « ⏳ strate 2 ». | moyenne |
| **S4** | `TProjectionRead` (glossaire, `view.md:412`) n'est ni livré ni rangé dans la ROADMAP. | faible |
| **S5** | Sept documents de la spec n'ont pas de bandeau V0.9.5, dont cinq citent encore V0.9.4 : `distribution`, `4-couche-concrete/README`, `metas`, `behavior`, `invariants`, `conventions-typage`, `types-index`. | faible |

## Propositions

| ID | Proposition | Statut |
| --- | --- | --- |
| **P-S2** | Requalifier un à un les 15 invariants non livrés. Pour l'exclusion des slots, choisir : **(a)** la livrer avant le tag, sous forme de résolution de `getUI` et des projections limitées à la part hors slots, ce qui ferme I32, I38, I40 et I99 ; ou **(b)** la déclarer comme écart connu de la v1 dans le CHANGELOG et la ROADMAP. Puis aligner la mention « v1 complète ». | à valider |
| **P-X1** | Rendre compatibles avec `strict` les trois contraintes publiques. Ajouter `tsconfig.strict.json` (gates E2E, fixtures, exemples) à `tsc:check:tests` et à la CI. Mettre à jour la section « Quality gates » du README et l'ADR-14. Ferme X1 et T4. | à valider |
| **P-T1** | Tester les comportements réels listés en T1 et retirer les replis morts. Viser 100 % sur `host` et sur le noyau. | à valider |
| **P-T2** | Passer tous les seuils à `full` une fois P-T1 fait, et supprimer les commentaires d'écart. | à valider |
| **P-X2** | Règle : toute `BonsaiError` de la surface publique porte une `suggestion`. Y déplacer les remèdes aujourd'hui dans les messages et compléter les erreurs qui n'en ont pas. Ajouter un catalogue `spec/reference/erreurs.md` (code, cause, remède, règle), avec un test qui vérifie que chaque code levé y figure. | à valider |
| **P-S1** | Corriger les six lignes de S1 et étendre `invariants:check` pour comparer le statut affiché au champ `etat`. | à valider |
| **P-S3** | Balayer les ⏳ listés en S3, statuer sur `TProjectionRead` (S4), réaligner les bandeaux (S5). | à valider |
| **P-X3** | Minifier `bonsai.prod.js` dans le build Rollup et ajouter une borne de taille au test `bundles-dev-prod`. | à valider |
| **P-C** | C1 : sous-dossiers `adapter/declaration/` et `adapter/projections/` (ou un autre découpage). C2 : un seul `reasonOf`. C3 : resserrer les `any` des getters `projections` et justifier en commentaire chaque `as never` restant. C4 : `@internal` sur les quatre symboles. T3 : `tests/types/` rangé par unité. | à valider |
| **P-X4** | Aucun changement avant le tag. Ajouter à la ROADMAP une piste de réduction de la cérémonie de déclaration, à arbitrer contre le principe « pas de magie ». | à valider |

## Ordre de traitement proposé

1. **Décision P-S2 (a ou b).** Elle conditionne le reste de la documentation.
2. **PR « strict »** : P-X1.
3. **PR « couverture »** : P-T1, puis P-T2, avec C2 et C4.
4. **PR « erreurs »** : P-X2.
5. **PR « documentation »** : P-S1, P-S3 et le résultat de P-S2.
6. **PR « build »** : P-X3.
7. **Rangement** : C1, C3 et T3, avant ou après le tag.
8. **Release** : `develop` → `main`, montée de version, CHANGELOG daté, tag.

## Méthode

Mesures faites sur `fa48cf9` :
- `jest --coverage`, couverture par fichier et par branche ;
- `tsc -p tsconfig.test.json` avec `--strict`, puis `--strict --strictFunctionTypes false` ;
- recherches ciblées sur les règles S1 à S7 et sur le guide de framework (§2.6, §3.2) ;
- comptage des constructions de `BonsaiError` ;
- comparaison de la table `invariants.md` au registre YAML ;
- recherche des marqueurs ⏳ et des bandeaux de version dans la spec et les guides.

Les constats de type « aucun défaut » (S1, S4, S7, S8, S9, hygiène des tests) reposent sur ces recherches mécaniques. Ils n'ont pas été confirmés par une lecture fichier par fichier.

## Suivi — 29 décembre 2026

| Proposition | Traitement |
| --- | --- |
| P-S2 (a) | Exclusion des slots livrée avant le tag (PR #50, ADR-41). |
| P-X1 | Code applicatif sous `strict`, vérifié en CI (PR #51). |
| P-T1, P-T2, C2, C4 | Couverture à 100 % partout, seuils à `full`, surface publique figée (PR #52). |
| P-X2 | Catalogue des erreurs typé et généré (PR #53, ADR-42). |
| S2 (requalification) | Quatre écarts réels fermés : I89/I91, I87, I30/I42, I103 (PR #54, ADR-43) ; I75 reste en revue, écart connu. |
| Constat ajouté | Une View ne pouvait pas lire une saisie : capture des valeurs avec le fait (PR #55, ADR-44) ; `TProjectionRead` abandonné (S4). |
| P-S1, S3, S5 | Table des invariants alignée et contrôlée par `invariants:check` ; ⏳ obsolètes retirés ; bandeaux relus ; guide des formulaires réécrit et exécuté par une gate. |
| P-X3 | Bundle de production minifié, et bundles rendus réellement autonomes (PR #57). |
| C1, C3, T3, P-X4 | Moteur des adaptateurs dans `adapter/engine/` ; `any` des getters `projections` retirés, 6 `as never` retirés et les 9 restants justifiés ; tests de type rangés par unité ; piste ajoutée à la ROADMAP. |

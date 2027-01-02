# Changelog

Toutes les modifications notables du framework Bonsai sont documentées dans ce fichier.

Format : [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/)
Versioning : [SemVer](https://semver.org/lang/fr/)
Workflow : [ADR-33](docs/adr/ADR-33-workflow-git-ci.md)

---

## [Unreleased]

### Breaking

- **`get template()` devient `get markup()`** (ADR-45) : le HTML statique d'une View s'appelait
  presque comme `get templates()`, qui déclare les bindings. « Template » ne désigne plus que ce qui
  projette des données. Une View qui déclare encore `template` est refusée au démarrage par
  `RENAMED_DECLARATION`, qui donne le nouveau nom ; l'effet correspondant s'appelle `markup` dans
  les traces

### Added

- **Application d'exemple `examples/shop`** : une boutique (catalogue, panier persisté, commande en trois étapes, compte client) écrite en consommateur strict de `@bonsai/core` et organisée par fonctionnalité selon le guide de style (S2 à S9), rendue par le serveur (la même Application dans happy-dom, sous Vite) puis hydratée. HTML et CSS en [ROCS](https://github.com/NCAC/ROCS-CSS) strict, styles en architecture Sass ROCS (`@rocss/sass`), vérifiés par stylelint, le validateur `rocs` et `sass-architecture check`, et sur le HTML vivant de chaque page. 30 parcours Playwright dans Chromium, bureau et mobile, dont l'hydratation sans mutation et la navigation sans JavaScript ; job CI dédié, `pnpm example:check` et `pnpm example:test`. Ce qu'elle a révélé est dans `docs/rapports/frictions-exemple-boutique-2026-12-29.md` (F1 à F22)
- **Directive `//- @runtime <module>` des templates Pug** : le template déclare le module d'exécution qu'il importe (`@bonsai/core` pour une application) ; elle l'emporte sur l'option `--runtime`, qui ne vaut plus que pour les templates sans directive. Un `pnpm pug` à la racine ne recompile plus les templates d'une application vers `@bonsai/view`. Codes `DUPLICATE_RUNTIME`, `EMPTY_RUNTIME`
- **`onCreated(context)`** (ADR-47) : handler facultatif de la View et de ses Behaviors, appelé une
  fois à la création, dans l'unité du créateur. Il lit l'état du domaine par Query et l'écrit par
  `getUI` : une View créée pendant la navigation affiche aussitôt la bonne valeur. Contexte d'un
  Event (`query`, `local`, `updateLocal`, sans `trigger`) ; écritures préparées, engagées après la
  validation. Le texte, les attributs et les classes restent ainsi en N1, sans binding ni template.
  Gate `tests/e2e/view-created.test.ts` ; le guide du rendu présente N1 avec `onCreated`
- **Animer le HTML d'un autre serveur** (ADR-46) : une View qui déclare `uiElements.root` adopte
  l'élément qu'un serveur quelconque a rendu dans son slot, sans `markup`, sans enveloppe et sans
  écrire un seul attribut. Une entrée de composition porte son propre `root` quand une même View est
  composée plusieurs fois (un formulaire à plusieurs champs du même type) ; le type n'accepte ce
  champ que pour une View à `root`. `root` sans sélecteur donne accès aux faits et à `getUI` de
  l'élément de la View, en repli des autres clés. Nouvelles erreurs `ROOT_ELEMENT_NOT_FOUND`,
  `INVALID_ROOT`, `AMBIGUOUS_ROOT`. Gate `tests/e2e/foreign-html.test.ts`, qui vérifie aussi
  l'absence de toute mutation du HTML adopté
- **Guide du rendu** (`docs/guides/RENDERING-GUIDE.md`) : `getUI` dans un handler (N1), `get templates()` avec `bind<TContract>()` et un template écrit à la main (N2), template Pug compilé et `bindLocal<TContract>()` (N3), adoption d'un HTML rendu par le serveur. Ses exemples sont exécutés par la gate `tests/e2e/guide.rendering.test.ts`, qui vérifie aussi que le guide montre son code

### Changed

- **Guide de style du code : S10 et S11** : le code se lit comme un texte (programmation lettrée :
  chaque étape d'une construction nommée, un commentaire d'intention, pas de `typeof` dans un
  argument de type, sections numérotées) ; commentaires et titres de tests en anglais international
  et technique, la documentation restant en français. Le guide du framework fixe l'ordre canonique
  d'un fichier de composant (§1.1). Périmètre étendu à `lib/` et `examples/`
- **`getUI` n'écrit que ce qui change** (ADR-47) : `text`, `attribute`, `visible` et `style`
  comparent d'abord la valeur en place. Réécrire le HTML rendu par un serveur ne le modifie pas
- **L'élément d'un slot ne porte plus `data-bonsai-part`** (ADR-41 révisé, ADR-46) : le noyau le
  reconnaît en mémoire et n'écrit rien sur un élément qu'il n'a pas créé
- **`view.md`** : `get templates()` décrit dans le corps de la spécification (§4.1), avec `templates` et `localState` au tableau des déclarations ; il n'apparaissait que dans l'annexe A, marquée remplacée, avec un type périmé. Bandeaux de `5-rendu.md` (hydratation livrée), `formulaires.md` et ADR-25 (patterns livrés, guide exécuté) corrigés

---

## [1.0.0-rc.1] — 2026-12-29 — Candidate v1

Depuis le tag `v0.2.0`. Toutes les strates de la v1 (ADR-31) sont livrées et la relecture d'avant release est close (`docs/rapports/relecture-v1-2026-12-27.md`, PR #50 à #58). Release candidate : l'API est proposée comme API stable de la 1.0.0, à éprouver avant de la figer (ADR-33). Écart connu : I75, vérifié par revue seulement.

### Added

- **ADR-44 — Capture des saisies** : `ui<HTMLInputElement>()(["input"], { capture: ["value"] })` — le fait porte la valeur du contrôle de formulaire de la clé, `fact.value` (input, textarea, select) ou `fact.checked` (input), lue au préambule et typée (`TFact<TData, TCapture>`, `TCaptureFor`). Une View pouvait jusqu'ici réagir à une saisie sans pouvoir en lire la valeur. Nouveau code `INVALID_CAPTURE` ; `TProjectionRead`, jamais livré, est abandonné au profit de la capture (I39)
- **ADR-42 — Catalogue des erreurs** : `ERROR_CATALOGUE` dans `@bonsai/error` donne, pour chacun des 81 codes, sa règle, quand il est levé et son remède. Le `code` d'une `BonsaiError` est typé par le catalogue (`TBonsaiErrorCode`) : un code inconnu ne compile pas. La `suggestion` n'est plus jamais vide (remède du code, ou suggestion contextuelle au point de levée) et tout message se termine par `→ suggestion`. Page de référence générée [`docs/spec/reference/erreurs.md`](docs/spec/reference/erreurs.md) (`pnpm errors`), vérifiée par `pnpm errors:check` en CI et au commit
- **Strate 2c-2 — DevTools** ([ADR-40](docs/adr/ADR-40-devtools.md)) :
  - option `devTools` de l'Application : `app.devTools` (`TBonsaiDevTools`) — `onTrace` à plusieurs abonnés, `getChannelRegistry`, `getCausalChain`, `getErrors(code?)`, `getSnapshot`, `restoreSnapshot` ; `null` sans l'option ;
  - restauration vérifiée en entier (namespaces, JSON, schéma, invariants) avant tout changement, puis admise Feature par Feature d'antécédent inconnu ; réécriture clé par clé, intention `devtools:restore` ;
  - noyau : `root.inspect()` (`TRootInspection`, `TChannelRegistryEntry`)
- Gate [`strate-2c.devtools`](tests/e2e/strate-2c.devtools.test.ts)
- **Strate 2c-1 — hydratation** ([ADR-24](docs/adr/ADR-24-hydratation-ssr.md), [ADR-39](docs/adr/ADR-39-hydratation-mise-en-oeuvre.md)) :
  - le noyau adopte la part qu'un serveur a rendue sous `data-bonsai-part="<clé>"` au lieu de la créer (`wasAdopted`) ; SSR et SPA coexistent dans un slot ;
  - une part adoptée garde son template ; ses templates liés à une Query passent par `setup()` puis `project()` ;
  - à sa première composition, le Composer retire les parts rendues sous une clé qu'il ne compose plus ;
  - `app.start({ serverState })` (`TStartOptions`) : état initial des Entities par namespace, sans Event, vérifié par leur schéma ; clé inconnue refusée (`UNKNOWN_SERVER_STATE`)
- Gate [`strate-2c.hydration`](tests/e2e/strate-2c.hydration.test.ts)
- **Strate 3c — catalogue synchrone** ([ADR-38](docs/adr/ADR-38-catalogue-synchrone.md)), dans `@bonsai/host` :
  - `ViewportAdapter` : taille regroupée par image, points de rupture en largeurs minimales (`with({ breakpoints })`), orientation, préférences sombre et mouvement réduit, requêtes média déclarées (`with({ media })`), inconnues sans `matchMedia` ;
  - `ScrollAdapter` : `to`, `toTop`, `restore`, `scrolled` regroupé par image ; projections (`scrollProjections`), par exemple `router:routeChanged` en `push` → retour en haut ;
  - `ConnectivityAdapter` et `EnvironmentAdapter` : faits indépendants (monde fermé), langues normalisées ;
  - une notification peut déclarer `coalesce: "frame"` (D19) et cibler la liste d'une requête média ; projections communes aux adaptateurs de l'interface (`TProjections`)
- Gate [`strate-3c.synchronous-catalogue`](tests/e2e/strate-3c.synchronous-catalogue.test.ts)
- **Strate 3b — adaptateurs de premier jour** ([ADR-37](docs/adr/ADR-37-adaptateurs-premier-jour.md)), dans `@bonsai/host` :
  - `LocalStorageAdapter` et `SessionStorageAdapter` (base `StorageAdapter`) : instances par `entries<TEntrées>().scope(namespace, { prefix })`, valeurs JSON typées (`TStorageValue`), `get` présente / absente / indisponible, `keys`, `set` / `remove` / `clear`, `changed` / `changedElsewhere` ;
  - `LifecycleAdapter` : visibilité, focus de la fenêtre, gel, restauration, fermeture (antécédent inconnu), garde de sortie `guardExit` / `releaseExit` ;
  - `DocumentAdapter` : titre, métadonnées, attributs racine, raccourcis globaux déclarés (`with({ shortcuts })`, D10) ; point d'extension `projections` (`documentProjections`) : Events du domaine projetés, projection initiale `started`, relais des raccourcis au domaine (D18) ;
  - une notification peut déclarer `admits(event)` ; `claimHost` coordonne les adaptateurs entre les racines d'un même document (B.2, B.3)
- **Démarrage depuis un adaptateur du domaine** (ADR-37, C.1) : `dependsOn` d'une Feature accepte un adaptateur du domaine déclaré sous `adapters.queries`, créé avant elle
- Gate [`strate-3b.persisted-cart-title`](tests/e2e/strate-3b.persisted-cart-title.test.ts)
- **Strate 3a — socle des adaptateurs de l'hôte** ([ADR-36](docs/adr/ADR-36-socle-adaptateurs-hote.md)) : nouveau paquet `@bonsai/host`. Classes `Adapter` (catégorie à instance unique, paramètres par `Adapter.with(params)`) et `ScopedAdapter` (instances multiples déclarées par `ScopedAdapter.scope(namespace, params)`, périmètres disjoints contrôlés au démarrage) ; description déclarative exhaustive (une opération par Command, une réponse par Query, Events listés), tronc commun `refresh` / `refreshed` / `failed` (`TAdapterChannel`), monde fermé (C.4) et ressources tenues gérés par la base, membres réservés (`describe`, `dependencies`) refusés au démarrage s'ils sont redéfinis (`RESERVED_OPERATION`). `TAdapterToken` et `TAdapterPart` dans `@bonsai/kernel`
- **`get adapters()`** chez la View, le Behavior et le Composer (ADR-36) : `TAdapterContract` / `TQueryableAdapterContract`, cinquième paramètre de `TViewContract` / `TBehaviorContract`, troisième de `TComposerContract` ; clés plates typées sur `features` et `adapters` réunis (`TContractChannels`) ; un namespace déclaré des deux côtés est refusé (`DUPLICATE_CHANNEL`)
- **Clé `adapters` des dépendances d'une Feature** (ADR-36, D17, A4.b) : `{ listens, queries, triggers }`, adaptateurs du domaine seulement ; `context.trigger(jeton, commande, charge)` vers les adaptateurs de `adapters.triggers`. Démarrage : `ADAPTER_OUTSIDE_ADAPTERS`, `NOT_A_DOMAIN_ADAPTER`
- **Strate 1c — rendu PDR** : templates N2/N3 alimentés par une Query déclarée et relancés par les Events de `on` (`get templates()`, `bind<TVC>()`, ADR-26) ; `ProjectionList` et item capturé dans le fait (`ui()(events, { data })`, ADR-23) ; compilateur Pug `tools/pug-compiler` (`pnpm pug`, `pnpm pug:check`) qui produit un `TProjectionTemplate` typé par `//- @data`, et `ProjectionSwitch` pour les `if` (ADR-22)
- **Schéma d'Entity** ([ADR-11](docs/adr/ADR-11-entity-schema-valibot.md)) : `get schema(): TEntitySchema<TStructure> | null` (facultatif), invariant de forme `"schema"` vérifié avec les `invariants` en fin d'unité et de démarrage, dans les deux modes. `TEntitySchema` est l'interface Standard Schema v1 (Valibot l'implémente) et impose des types d'entrée et de sortie égaux à l'état : un schéma qui transforme ne compile pas (I63). `InvariantError.issues` liste les problèmes (`{ path, message }`) ; un invariant peut aussi les rendre (`check` → `boolean` ou liste)
- **Strate 2a — état local de la View** ([ADR-17](docs/adr/ADR-17-local-state.md)) : quatrième paramètre du contrat (`TViewContract<F, U, P, TLocal>`, valeurs `TJsonSerializable`) et `get localState()` évalué à la création ; `context.local` (gelé) et `context.updateLocal(recipe)` (Immer, journalisé et défait si l'unité échoue) dans les handlers de faits et d'Events, absents sans `local`. En fin de handler : callbacks `onLocal{Key}Updated({ actual, previous }, context)` une fois par clé changée (`TLocalContext`, lecture seule), puis bindings qui déclarent `local`. `bindLocal<TContract>()` : binding Query rejoué par l'état local (`params` et `select` le reçoivent, `on` facultatif) ou binding alimenté par l'état local seul
- **Strate 2b — Behavior** ([ADR-21](docs/adr/ADR-21-behavior-reutilisation.md)) : `Behavior<TContract>` dans `@bonsai/view`, partie aveugle du code d'une View, de même forme qu'elle (`features`, `uiEvents`, `uiElements`, `localState`, `templates` sur ses clés ; `TBehaviorContract`, `TBehaviorCallbacks`). La View le déclare par `get behaviors()`, une classe ou `X.with(valeurs)` (lues par `this.params`). Contrôles à la description : `DUPLICATE_BEHAVIOR`, `BEHAVIOR_KEY_COLLISION` (clés de la View, de ses slots et des Behaviors), `INVALID_BEHAVIOR`, `templates.root` refusé au Behavior et exclusif de ses templates. Un fait sur un élément désigné par plusieurs clés est admis une fois et reçu par chaque partie avec sa clé ; la View réagit, puis les Behaviors dans l'ordre ; callbacks N1 par partie, puis une passe de bindings en fin de traitement
- **Strate 1d — composition** : une View déclare ses paramètres de création en troisième paramètre de son contrat (`TViewContract<F, U, P>`) ; le Composer doit les donner exactement (`TViewParamsOf<V>`, ADR-18)
- **Dépendances déclarées d'une Feature** ([ADR-09](docs/adr/ADR-09-feature-contract.md), I17) : `TFeatureDependencies` (`listens`, `queries`, `dependsOn`), `TNoFeatureDependencies`, `TValidFeatureDependencies`, `TListenedTokens`, `TQueriedToken`, `TQueriedTokens` dans `@bonsai/feature` ; `context.query` d'une Feature n'accepte que les jetons de ses `queries`, et un handler annoté avec d'autres dépendances est refusé par `implements TFeatureCallbacks` (TS2416) ; une entrée de `dependsOn` absente de `queries` ne compile plus (TS2344)
- **Refus d'une Query non déclarée par le noyau** (P2, D16, I14, I16) : `TComponentDeclaration.queriedNamespaces`, code `UNDECLARED_DEPENDENCY` de `TransportError` ; la Feature, la View (Behaviors compris) et le Composer remplissent ce champ depuis leurs déclarations

### Fixed

- **Bundles réellement autonomes (ADR-29)** : `core/dist/bonsai.js` et `bonsai.prod.js` importaient `@bonsai/types` à l'exécution, un paquet sans JavaScript ; leur chargement échouait hors d'un outil qui l'ignore. Le ré-export est désormais `export type *`. Un test charge les deux bundles dans Node et refuse tout import restant.
- **I89/I91 — Formulaires déclarables** ([ADR-43](docs/adr/ADR-43-controles-de-declaration.md), ADR-15) : `TUIContract` réunit les entrées de tous les éléments (`TAnyUIEntry`) ; `ui<HTMLInputElement>()(["input", "change"])`, `submit`, `toggle` et les événements média, refusés jusqu'ici dans un contrat de View, sont acceptés. `HTMLElement` générique et les éléments non listés reçoivent l'union large de `TEventsFor`
- **I87 — Clés de contrat** : une entrée de `features` ou d'`adapters` dont la clé n'est pas le namespace de son Channel est refusée à la description (`CONTRACT_KEY_MISMATCH`), ainsi qu'un Event écouté que le Channel n'émet pas (`UNDECLARED_MESSAGE`)
- **I30/I42 — Parts scellées** : une View ou un Behavior avec un champ propre est refusé (`AD_HOC_FIELD`) ; l'instance est rendue non extensible, et `this.x = …` dans un handler fait échouer l'unité
- **I103 — Clés de message en camelCase** : une clé de Command, d'Event ou de Query hors camelCase plat ne compile plus (`TCamelCaseChannel`)
- **Registre** : I4, I25, I45 et I80, livrés en strates 2b et 3, repassent à `livre` ; I75 reste partiel (revue), écart connu de la v1
- **Couverture à 100 %** dans chaque paquet, seuils de `jest.config.ts` à `full` partout (ils étaient relâchés pour `host`, `kernel` et `view`). Comportements testés : élément de document absent (`null`), défilement sans `behavior` et projection au démarrage, `listen` d'adaptateur à traitements absents, notification puis exception d'un effet, part détruite avant l'engagement, simulation hors `click`, fait désigné par `data-ui`. Nouveau test de la surface publique de chaque paquet (`public-surface.test.ts`, S5)
- **`reasonOf`** défini une seule fois, dans `@bonsai/error` (interne), au lieu de deux copies dans `@bonsai/host` ; `@internal` ajouté à `RESTORE_ENTITY`, `claimHost`, `DESCRIBE` et `wasAdopted`
- **ADR-14 — Code applicatif sous `strict`** : une Entity, une Feature ou un adaptateur concrets compilent désormais sous `strict`, défaut de `tsc --init` (ils échouaient sous `strictFunctionTypes`). Les traitements des contrats sont des méthodes, bivariantes ; le manifest accepte toute classe de Feature (`new (namespace: never)`) ; `TEntityState` infère l'état du getter `state`, ce qui type le brouillon d'une mutation sans union parasite. Nouveau `tsconfig.strict.json` (`pnpm tsc:check:strict`), vérifié en CI et au commit
- **DevTools** — un snapshot refusé garde l'erreur qui l'a causé (`cause` standard) : elle était passée à la place des options de `BonsaiError` et perdue
- **C.1, D14** — La racine déclare tous ses enfants et établit leurs Channels avant de les initialiser (`declareComponent`, puis `initializeComponent` dans l'ordre des dépendances). Une Query vers un enfant pas encore initialisé est refusée comme non prête (`TARGET_NOT_READY`) au lieu de `UNKNOWN_TARGET`, et un Event émis pendant le démarrage atteint aussi les enfants de la racine déclarés après son auteur (écart relevé dans l'ADR-37)
- **I32, I38, I40, I99 — Exclusion du contenu des slots** ([ADR-41](docs/adr/ADR-41-exclusion-des-slots.md)) :
  - `getUI` et les templates désignent le premier élément de la part elle-même : un élément d'une View enfant n'est plus atteint, même s'il correspond au sélecteur ; un sélecteur qui ne correspond qu'au contenu d'un slot échoue en `UI_ELEMENT_NOT_FOUND`, avec une suggestion ;
  - `text()` sur un élément de slot ou qui en contient un est refusé dans le handler (`ATTRIBUTED_CONTENT`, l'unité échoue) ; un `if` ou un `each` de template qui retirerait un slot est refusé à l'engagement, zone intacte ;
  - un fait dont la cible est l'élément de slot lui-même est admis par la View qui le porte (il n'était admis par personne) ;
  - noyau : `ownerPartOf`, `partElement`, `holdsAttributedContent` (internes) et `checkPart` dans le contexte d'unité

### Changed

- **Rangement d'avant release** : `packages/host/src/adapter/` sépare la surface d'écriture d'un adaptateur de son moteur (`adapter/engine/` : déclaration, monde fermé, écouteurs, projections, réservations de l'hôte). Les getters `projections` du document et du défilement sont typés sans `any` ; 6 conversions `as never` retirées, les 9 restantes justifiées. Les tests de type sont rangés par unité (`tests/types/<unité>/`). La réduction de la cérémonie de déclaration entre dans la ROADMAP.
- **`bonsai.prod.js` minifié (P-X3)** : 723 Ko → 310 Ko (76 Ko gzip), noms de classes et de fonctions conservés pour les messages et les descriptions. Un budget gzip de 90 Ko est vérifié par `bundles-dev-prod`.
- **Documentation alignée sur le livré pour la release** : table des invariants conforme au registre, vérifiée par `pnpm invariants:check` ; ⏳ retirés des fonctionnalités livrées (Behavior, templates N2/N3, `serverState`, adoption d'un DOM pré-rendu, adaptateurs, metas) ; `TProjectionRead`, `TViewNodes` et `populateFromServer` marqués abandonnés ou remplacés ; annexe A de `view.md` marquée historique. **Guide des formulaires réécrit** sur l'API livrée, ses exemples exécutés par la gate `tests/e2e/guide.forms.test.ts`, qui vérifie aussi que le guide montre son code
- **Codes d'erreur** : `I96` (clé inconnue dans `on<Key>EntityUpdated`) devient `UNKNOWN_ENTITY_KEY`, l'invariant concerné étant I53 ; `NAMESPACE_DUPLICATE`, jamais levé, est retiré de `TBonsaiNamespaceErrorCode`. Les remèdes écrits dans les messages en sortent pour la `suggestion`
- La trace de la racine est bornée : 1 000 entrées par défaut (tampon circulaire), réglable par l'option `traceLimit` ; `onTrace` reçoit toujours toutes les entrées
- Chaque Composer engage à son démarrage un effet `prune server parts` sur son slot (ADR-39) : il apparaît dans les rapports d'effets
- **Cassant** — Une seconde Application qui active le document ou l'historique sur un document où une autre racine les a déjà activés est refusée à `start()` (`HOST_ALREADY_CLAIMED`, B.2) ; de même un périmètre de stockage qui prolonge celui d'une autre racine (`OVERLAPPING_PERIMETERS`). `stop()` libère ces réservations
- **Cassant** — `HistoryAdapter` quitte `@bonsai/router` pour `@bonsai/host` (réexporté par `@bonsai/core`), réécrit sur le socle de l'ADR-36 : Channel typé `THistoryChannel` ; ses paramètres passent par `HistoryAdapter.with({ traversalTimeoutMs })`. Comportement inchangé
- **Cassant** — `Application` : l'option `adapterOptions` est supprimée (paramètres par `with` ou `scope`) ; l'étiquette `requires` des adaptateurs est remplacée par leurs dépendances déclarées (`listens`, `queries`, `triggers`), contrôlées par I70 au démarrage. Nouveaux refus : `NOT_AN_ADAPTER`, `SCOPE_REQUIRED`, `DUPLICATE_NAMESPACE`, `OVERLAPPING_PERIMETERS`
- **Cassant** — `TFeatureDependencies` : un jeton d'adaptateur n'est plus accepté dans `listens`, `queries` ou `dependsOn` ; il se déclare sous `adapters`
- La Foundation et le Composer sont déclarés au noyau comme composants de l'interface utilisateur (`ui: true`, 11.1) : un Composer peut écouter et interroger un adaptateur de l'interface (A4.b)
- **Cassant** — Dépendances d'une Feature ([ADR-09](docs/adr/ADR-09-feature-contract.md), I93) : `get listens()`, `get queries()` et `get dependsOn()` deviennent un seul `abstract get dependencies()`, qui renvoie une constante `as const satisfies TFeatureDependencies` donnée en quatrième paramètre de type : `Feature<TEntity, TChannel, TSelfNamespace, TDependencies>` (défaut : aucune dépendance). `TFeatureCallbacks<TChannel, TListens, TEntity>` devient `TFeatureCallbacks<TChannel, TEntity, TDependencies>` ; `TFeatureContext<TChannel, TEntity>` et `TFeatureQueryContext` prennent `TDependencies` (`TFeatureContext<TChannel, TEntity, TDependencies>`, `TFeatureQueryContext<TDependencies>`) ; `TCommandCallbacks`, `TQueryCallbacks` et `TListenCallbacks<TChannel, TEntity, TDependencies>` aussi. Migration : regrouper les trois getters dans une constante, la passer à `extends Feature<…>`, `implements TFeatureCallbacks<…>` et aux contextes des handlers
- **Cassant** — Une Query vers un Channel que l'auteur n'a pas déclaré fait échouer son unité (`UNDECLARED_DEPENDENCY`) : un composant décrit au noyau sans `queriedNamespaces` n'interroge plus rien
- **Cassant** — `Entity<TStructure>` devient `Entity<TStructure, TIntent>` ([ADR-12](docs/adr/ADR-12-entity-intent-typing.md)) : chaque Entity déclare la liste fermée de ses intents, de forme `ns:verbe` (`never` pour une Entity jamais mutée) ; l'intent de `context.mutate` est typé par cette liste (`TEntityIntent<TEntity>`) et `Feature<TEntity, TChannel, "ns">` exige que chaque intent commence par `ns:`. `TAnyEntity` désigne n'importe quelle Entity. Migration : `class CartEntity extends Entity<TCartState, "cart:addItem" | "cart:removeItem">`
- Paramètre de handler : `ctx` devient `context` (S1, [guide de style](docs/guides/CODE-STYLE-GUIDE.md)) — `context.mutate`, `context.emit`, `context.query`, `context.trigger`, `context.cause`, `resolve(context)`. Renommage du paramètre seulement : aucun appelant n'est cassé
- Paramètres de type de la View : `TVC` devient `TContract`, `TEl` devient `TElement`, `TEvts` devient `TEvents` (S1) — `TViewCallbacks<TContract>`, `bind<TContract>()`, `ui<TElement>()`. Renommage des paramètres de type seulement : aucun appelant n'est cassé
- Paramètres de type de la Feature : `TChannelDef` devient `TChannel`, `TSelfNS` devient `TSelfNamespace` (S1) — `Feature<TEntity, TChannel, TSelfNamespace>`. Renommage des paramètres de type seulement : aucun appelant n'est cassé
- `@bonsai/router` : `TRouterDef` devient `TRouterChannel` (S1). Le type n'était cité dans aucune documentation
- Types exportés renommés en mots entiers (S1) : `TFeatureRef` devient `TFeatureReference`, `TFeatureRefForNS` devient `TFeatureReferenceForNamespace` (`@bonsai/feature`), `TTokenDef` devient `TTokenChannel`, `TComponentSpec` devient `TComponentDeclaration` (`@bonsai/kernel`)
- `@bonsai/error` : `invariant(condition, message, invariantId, component)` et `hardInvariant` deviennent `invariant(condition, { message, invariant, component })` (type `TInvariantDetails`, FRAMEWORK-STYLE-GUIDE §2.4)
- `@bonsai/router` : l'intent de mutation de la Feature `router` devient `router:setRoute` (`navigate` auparavant), selon la forme `namespace:verbNoun`
- `ProjectionList` : l'option `keyAttr` devient `keyAttribute`, et le type `ExtractEl` devient `ExtractElement` (`@bonsai/view`, S1) ; les modules générés par `pnpm pug` émettent `keyAttribute`
- Les wrappers `@bonsai/immer`, `@bonsai/rxjs` et `@bonsai/valibot` ont pour point d'entrée `src/bonsai-<nom>.ts` (S4) ; leurs artefacts deviennent `dist/bonsai-<nom>.js`
- `Root.admit(target, local, payload, admission)` devient `Root.admit(target, { local, payload, admission })` : la cible puis un objet nommé ([FRAMEWORK-STYLE-GUIDE §2.4](docs/guides/FRAMEWORK-STYLE-GUIDE.md))
- `@bonsai/kernel` et `@bonsai/types` : les 15 `interface` exportées (`TUnitContext`, `TReadContext`, `TComponentDeclaration`, `TCausalContext`…) deviennent des `type`, clos ([conventions-typage §3](docs/spec/6-transversal/conventions-typage.md)) : on ne peut plus les étendre par fusion de déclarations
- `bind<TVC>()` : sans `select`, le résultat de la Query doit être le type des données du template
- `ProjectionList` : `create(item, index)` reçoit l'index de l'item
- Composer : une View dont l'élément n'a pas pu être créé (matérialisation en échec ou non tentée) est détruite par son Composer, qui reçoit le bilan de ses effets de composition (`$effects`, C.3) ; elle restait vivante
- `params` d'une composition : refusés à la compilation pour une View qui n'en déclare pas (`Readonly<Record<string, unknown>>` auparavant)

### Removed

- `@bonsai/types` et `@bonsai/core` : les utilitaires de types que le framework n'utilisait pas (une soixantaine, recopiés de utility-types, type-fest et lodash : `ValuesType`, `TDictionary`, `TJsonValue`, `PickByValue`, `TConstructor`…). Restent `CamelCase`, `UnionToIntersection`, `TCausalContext` et `TOriginKind`
- Prototype `tools/pug-to-ts-template` (compilateur Pug → VDOM), remplacé par `tools/pug-compiler`
- `tools/build-bonsai-package`, outil de build d'un autre projet que rien n'appelait, et le PoC d'ADR-29 `lib/build/__poc__`, qui ne passait plus

---

## [0.2.0] — 2026-11-04 — Noyau d'exécution

Depuis le tag `v0.1.0-strate-0` (l'historique complet est dans `git log`). Ce jalon recale la numérotation d'ADR-33 : le jalon de la strate 0 aurait dû porter `0.2.0`.

### Added

- **Théorie V0.9.5** (`docs/theorie.md`, fait autorité) : vocabulaire, axiomes A0–A5, garanties G1–G8, décisions D1–D20, annexes A et B (navigateur) et C (protocole d'exécution) ; index de traçabilité, table des gardes, fiches des adaptateurs de l'hôte, guide pédagogique
- **Noyau d'exécution `@bonsai/kernel`** (`Root`, lots M1 à M5) : unités de validation et retour arrière (G7), file des messages différés et vidage synchrone (ADR-35), Queries synchrones (G5), capture par copie (G2), contextes causaux (G8) et borne causale (D9), Entity sur le journal d'unité et invariants (A4.a), démarrage depuis un Manifest avec dépendances initiales (C.1), parts et désignations, matérialisation et effets engagés après validation (C.3), admission des faits du DOM, monde fermé et droit de commander (C.4, D18), trace des engagements et sortie console (`reportToConsole`, O2)
- **Composants sur le noyau** (lot M6) : Feature, Entity et Application (M6.1) ; Foundation, Composer et View (M6.2), dont la composition de plusieurs Views par clé, les slots d'une View (`composers`) et l'annulation déclarée de l'action par défaut (`ui()(events, { cancelDefault })`, D20)
- **`@bonsai/router`** (M6.3a) : Feature `router` fournie par le framework (D15) et adaptateur d'historique (D7, annexe B) ; gate E2E `tests/e2e/navigation-round-trip.test.ts`
- **Strate 1a — Entity** : `Immer.produceWithPatches`, `TEntityEvent` enrichi (`patches`, `inversePatches`, `previousState`, `nextState`), handlers `on<Key>EntityUpdated` / `onAnyEntityUpdated` auto-découverts par la Feature (I96) ; la notification est un message local différé, délivré dans sa propre unité, et une boucle de notifications est arrêtée par la borne causale (I98, D9)
- **Contrat Feature `Feature<TEntity, TChannelDef, TSelfNS>`** : namespace porté par le manifest applicatif (`StrictManifest<M>`), `static readonly channel`, `get listens()` / `get queries()` d'instance, `TFeatureCallbacks`, constructeur inerte, phases 0a–0c du bootstrap (ADR-08, ADR-09)
- **Pattern modulaire de View** : `TFeatureContract` / `TUIContract` / `TUIElements`, `ui<TEl>()(events)`, `TEventsFor<TEl>`, `TViewCallbacks` (ADR-14, ADR-15)
- **Build** : `__DEV__` défini par la pipeline, bundles `core/dist/bonsai.js` (développement) et `bonsai.prod.js` (production) (ADR-06) ; `@bonsai/router` dans la pipeline (`dist/` versionné)
- **Barrel `@bonsai/core`** : ré-exporte aussi `@bonsai/entity`, `@bonsai/error` et `@bonsai/router` (ADR-28, `tests/integration/core-barrel.test.ts`)
- **Documentation** : 35 ADR vivants (`docs/adr/`), spécification par chapitres (`docs/spec/`), `docs/ROADMAP.md` ; ancien corpus archivé dans `docs/archive/adr-v0/`

### Changed

- **`@bonsai/event` renommé `@bonsai/kernel`** : le package ne contient plus que le noyau d'exécution (`Root`) et les types de contrat des Channels ; ADR-28 mis à jour
- **Contextes de handler** : une Feature mute et émet par son contexte (`ctx.mutate`, `ctx.emit`) ; une View commande depuis le handler d'un fait (`ctx.trigger`) et interroge par `ctx.query` ; un handler d'Event ne commande jamais (D18)
- **Query** : une valeur synchrone, jamais un `null` de substitution ; une Query en échec fait échouer l'unité de l'auteur (G7, ADR-02) — remplace `request()` → `T | null`
- **Entity** : l'état est détenu par le noyau et n'est modifiable que par `ctx.mutate` ; `entity.mutate()` et la file de ré-entrance propre à l'Entity sont retirés (ADR-10)
- **Composition** : le Composer décide par `resolve(ctx)` une composition ordonnée par clé ; la View occupe une part attribuée, créée par le noyau ; `rootElement`, `mount()`, `onAttach()`/`onDetach()` et les getters `html`/`body` de la Foundation sont retirés (ADR-16, ADR-18 à ADR-20)
- **ADR** réécrits depuis le code livré (ADR-01 à ADR-05, ADR-09, ADR-10, ADR-13, ADR-16, ADR-18 à ADR-20), lignes **Livré** corrigées (ADR-07, ADR-14, ADR-15, ADR-21, ADR-25, ADR-26, ADR-28, ADR-31, ADR-32, ADR-35) ; règle des ADR vivants, réécrits en place, rendue unique (`docs/README.md`, `docs/adr/README.md`)
- **Seuils de couverture** relevés au niveau mesuré (100 % hors `kernel`, `router` et `view`) ; 435 tests
- **Versions** : tous les `package.json` du workspace alignés sur `0.2.0`
- JSDoc et commentaires de `packages/` et `core/` traduits en anglais (ADR-34)
- Documentation alignée sur le code livré : les écarts connus sont consignés dans la ligne **Livré** de chaque ADR
- **Registre des invariants requalifié après le noyau** : I7, I8, I9, I13, I19, I20, I27, I28, I31, I33 à I37, I39, I58, I65, I66, I67 et I81 livrés, chacun cité par un test ; nouveaux tests du noyau (origine de démarrage, borne causale d'un Event, refus d'une Command, signalement d'une Query en échec) et des composants (lectures uniques des déclarations, typage de la composition)
- **Spécification et guides réécrits sur l'API du noyau** : `1-philosophie`, `2-architecture` (vue d'ensemble, `state`, `lifecycle`, `erreurs`, `distribution`), `validation`, `conventions-typage`, `formulaires`, `devtools`, références (`glossaire`, `types-index`, `anti-patterns`, `invariants`) et guides `FRAMEWORK-STYLE-GUIDE` et `FORMS-GUIDE` : contextes de handler, Queries sans `null` de substitution, refus du noyau, part créée par le noyau, slots aux clés distinctes des clés d'interface (D13), composition par clé ; `5-rendu` et les annexes de `view.md` restent des conceptions cibles, relues contre la théorie

### Fixed

- **Cache de build** : une entrée n'est plus tenue pour valide quand l'artefact a disparu (`--clean` reconstruit tout) ; un package dont une dépendance a été reconstruite est reconstruit (les bundles embarquent leurs dépendances) ; le premier package n'est plus testé contre un cache encore en chargement

### Removed

- **`Channel` et `Radio`** (lot M6.3b) : la racine du noyau, propre à chaque Application, les remplace (G6)

---

## [0.1.0-strate-0] — 2026-04-21 — Strate 0

### Added

- **`@bonsai/event`** : `Channel` tri-lane (Commands 1:1, Events 1:N, Requests synchrones) et singleton `Radio`
- **`@bonsai/entity`** : classe abstraite `Entity<TStructure>` — `mutate()` via Immer, détection des mutations sans effet, `onAnyEntityUpdated()` (I6, I46, I51, I52)
- **`@bonsai/immer`** : wrapper opaque (Tier 3) d'Immer
- **`@bonsai/feature`**, **`@bonsai/view`**, **`@bonsai/composer`**, **`@bonsai/foundation`**, **`@bonsai/application`** : kernel minimal (Feature avec les 5 capacités, View N1, Composer 0/1 View avec diff de `resolve()`, Foundation sur `<body>`, `Application.start()` en phases)
- **Gate E2E** `tests/e2e/strate-0.cart-round-trip.test.ts` : clic → Command → mutation → Event → projection, sans mock, avec jsdom
- **Seuils de couverture** figés dans `jest.config.ts` (baseline strate 0)
- **Husky** : `pre-commit` (`tsc --noEmit` + régression), `commit-msg` (Conventional Commits), `pre-push` (suite complète) ; **CI** `.github/workflows/regression.yml` ; **gate de régression cumulative** `tests/unit/strate-0/strate-0.regression.test.ts`
- **Agents Copilot** : `.github/agents/` (dev-framework, build-framework, rfc-architect)

### Changed

- **Pipeline de build réécrite** : deux passes Rollup (JS puis DTS via `rollup-plugin-dts`), suppression du code DTS maison ; 21 dépendances orphelines supprimées
- `core/dist/bonsai.d.ts` et `core/dist/bonsai.js` reconstruits depuis les sources

---

## [0.1.0] — 2026-04-14 — Baseline

> Premier jalon formalisé — squash de l'historique exploratoire (ADR-33).

### Added

- **Corpus documentaire** : RFC-0001 à RFC-0003 (architecture fondamentale, API & contrats de typage, rendu avancé)
- **Décisions architecturales** : ADR-0001 à ADR-0033 (entity mutation, channels, validation, build pipeline, git workflow…)
- **Guides** : BUILD-CODING-STYLE (pipeline de build), FRAMEWORK-STYLE-GUIDE (framework applicatif), TESTING (stratégie de test)
- **Références** : invariants (I1–I58), décisions historiques (D1–D32), glossaire, anti-patterns, index des types
- **Infrastructure de build** : pipeline Rollup dans `lib/build/` (prototype — réécriture planifiée ADR-29)
- **Infrastructure de test** : Jest (framework), Vitest (build pipeline), tests rouge/skip strate 0
- **Packages fondations** :
  - `@bonsai/types` — types utilitaires TypeScript (`TJsonObject`, `TDictionary`, `TConstructor`…)
  - `@bonsai/event` — Channel tri-lane, Radio singleton, Event trigger
  - `@bonsai/rxjs` — wrapper RxJS (observable interne, Tier 3)
  - `@bonsai/valibot` — wrapper Valibot (validation Entity, Tier 1 — ADR-0022)
- **Barrel** : `@bonsai/core` (`core/src/bonsai.ts`) — point d'entrée unique du framework
- **Agents IA** : `dev-framework.agent.md`, `build-framework.agent.md` (`.github/agents/`)
- **Outillage** : `pug-to-ts-template` (compilateur Pug → TypeScript), `build-bonsai-package` (outil de build packages)
- **Workflow Git** : Git Flow adapté (ADR-33) — `main` + `develop` + `feature/*`
- **Versioning** : SemVer `0.x.y` pré-v1 (ADR-33) — `0.2.0` = strate 0, `0.3.0` = strate 1, `0.4.0` = strate 2

---

[Unreleased]: https://github.com/NCAC/bonsai/compare/v1.0.0-rc.1...HEAD
[1.0.0-rc.1]: https://github.com/NCAC/bonsai/compare/v0.2.0...v1.0.0-rc.1
[0.2.0]: https://github.com/NCAC/bonsai/compare/v0.1.0-strate-0...v0.2.0
[0.1.0-strate-0]: https://github.com/NCAC/bonsai/releases/tag/v0.1.0-strate-0
[0.1.0]: https://github.com/NCAC/bonsai/releases/tag/v0.1.0

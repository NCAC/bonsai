# Index des types

> 🟢 **Aligné sur le code livré, statuts relus contre la théorie V0.9.5 (29 décembre 2026).** En cas d'écart, la [théorie](../../theorie.md) prévaut ([règle de confiance](../../README.md#règle-de-confiance-et-dalignement)).

> **Index des types TypeScript notables du framework Bonsai — pas un export
> complet automatisé.** Ne pas présumer l'absence d'un type qui ne figure pas
> ici ; vérifier par `grep` dans `packages/*/src` avant de conclure.

[← Retour à l'index](../README.md)

---

> **Regle de gouvernance** : les types definis dans cet index sont des **resumes avec renvoi**
> vers le document source of truth. En cas de divergence, le document dedie prevaut
> (cf. [README de la spec](../README.md#règles)).
>
> **Colonne État** : ✅ exporté et livré / ⏳ cible, non exporté aujourd'hui / ❌ abandonné ou remplacé (raison donnée).
> Elle ne remplace pas une vérification `grep` avant usage.

## Types fondamentaux

| Type | Definition | État | Source |
| --- | --- | --- | --- |
| `TJsonSerializable` | Contrainte de type : valeurs serialisables en JSON (ADR-10) | ✅ | [entity.md](../3-couche-abstraite/entity.md) |
| `TEntityStructure` | Type decrivant la structure de donnees d'une Entity — alias formel de `TStructure`, contraint a `TJsonSerializable` (ADR-10) | ⏳ alias non exporté — `TStructure` est un paramètre de type, pas un alias public | [entity.md](../3-couche-abstraite/entity.md) |
| `TChannelDefinition` | Contrat à trois voies : `commands`, `events`, `queries` d'un Channel | ✅ | [communication.md](../2-architecture/communication.md) |
| `TCausalContext` | Contexte causal de chaque message, établi et gelé par le noyau (G8, ADR-04) : `id`, `parentId`, `originId`, `originKind`, `depth`. Déclaré dans `@bonsai/types`, réexporté par `@bonsai/kernel`. Lu par `context.cause` ; porté par `TEntityEvent.context` et `BonsaiError.context` | ✅ | [metas.md](../2-architecture/metas.md) |
| `TApplicationConfig` | Configuration globale de l'application | ⏳ cible — point d'entrée non tranché (application.md §5) | [application.md](../3-couche-abstraite/application.md) |
| `TMutationParams` | Paramètres de `context.mutate()` : `{ payload?: unknown }` (le contexte causal est posé par le noyau, ADR-04) | ✅ | [entity.md](../3-couche-abstraite/entity.md) |
| `RESERVED_NAMESPACES` | Constante `["local", "router"] as const` | ✅ | [reference/invariants.md](invariants.md) |

## Types bootstrap

| Type | Definition | État | Source |
| --- | --- | --- | --- |
| `TStartOptions` | Options de `start()` : `{ serverState?: Readonly<Record<string, unknown>> }`, état pré-rendu par le serveur, par namespace de Feature ; l'Entity démarre de cet état, sans Event (ADR-24 H5, ADR-39) ; un namespace inconnu est refusé (`UNKNOWN_SERVER_STATE`) | ✅ | [application.md](../3-couche-abstraite/application.md) |
| Phase 0a / 0b / 0c | Phases sans effet de bord (ADR-07, ADR-09) : 0a = format du namespace et `channel` (I70, I71, I73) ; 0b = instanciation pure (`new FeatureClass(ns)`, constructeur inerte, I94) ; 0c = `listens`/`queries`/`dependsOn` et validation croisée (I70). Précèdent le démarrage de la racine | ✅ | [application.md](../3-couche-abstraite/application.md) |
| `TApplicationOptions` | Options du constructeur `Application` : `features`, `foundation`, `document`, `anchor`, `router`, `adapters` (classes, `Adapter.with(params)` ou `ScopedAdapter.scope(namespace, params)`, ADR-36), `causalBound` (50 par défaut), `onTrace` | ✅ | [application.md](../3-couche-abstraite/application.md) |

## Types Entity

| Type | Definition | État | Source |
| --- | --- | --- | --- |
| `TEntityEvent` | Retourné par `context.mutate()` après une mutation non no-op (`null` sinon). Contient `intent`, `payload?`, `context` (contexte causal, ADR-04), `changedKeys`, `patches`, `inversePatches`, `previousState`, `nextState`, `timestamp` — tous `readonly`. Consommé par le handler catch-all `onAnyEntityUpdated` | ✅ | [entity.md](../3-couche-abstraite/entity.md) |

## Types Channel et handlers

| Type | Definition | État | Source |
| --- | --- | --- | --- |
| `TChannelToken<TChannel, TNamespace>` | Token `{ namespace: TNamespace; events?: string[] }` typé par `TChannel`, porté par `static readonly channel` (ADR-14). `events` déclare au noyau les Events que la Feature peut émettre (D16) | ✅ | [feature.md](../3-couche-abstraite/feature.md), [communication.md](../2-architecture/communication.md) |
| `TTokenChannel<TToken>` | Extraction du `TChannelDefinition` d'un token (`packages/kernel/src/types/kernel.channel-contract.types.ts`) | ✅ | [communication.md](../2-architecture/communication.md) |
| `TCommandCallbacks<TChannel, TEntity, TDependencies>` / `TQueryCallbacks<TChannel, TDependencies>` / `TListenCallbacks<TChannel, TEntity, TDependencies>` | Composants de `TFeatureCallbacks` (ADR-09) : handlers `on{Cmd}Command`, `on{Name}Query`, `on{Ns}{Event}Event` | ✅ | [feature.md](../3-couche-abstraite/feature.md) |
| `TFeatureDependencies` | Dépendances d'une Feature : `listens`, `queries`, `dependsOn` (P2, C.1). Constante `as const satisfies TFeatureDependencies`, quatrième paramètre de `Feature`, valeur de `get dependencies()` (ADR-09, I93) | ✅ | [feature.md](../3-couche-abstraite/feature.md) |
| `TFeatureCallbacks<TChannel, TEntity, TDependencies>` | Clause `implements` d'une Feature (ADR-09, I92). Handler manquant → `TS2420` ; signature ou contexte fautif → `TS2416` | ✅ | [feature.md](../3-couche-abstraite/feature.md) |
| `TStrictFeatureClass<TNamespace, TChannel>` | Contrainte de `StrictManifest<TManifest>` sur chaque entrée du manifest (ADR-09, I95) : constructeur `(namespace: TNamespace) => Feature<…, TChannel, TNamespace>` + `static channel` aligné | ✅ | [feature.md](../3-couche-abstraite/feature.md) |
| `TChannelHandlerName<TNamespace, TEventName>` | Nom de handler `on{Ns}{Event}Event` dérivé d'un namespace et d'un Event | ✅ | [feature.md](../3-couche-abstraite/feature.md) |

## Contextes de handler

| Type | Definition | État | Source |
| --- | --- | --- | --- |
| `TFeatureContext<TChannel, TEntity, TDependencies>` | Contexte d'un handler de Command, d'Event, de notification et d'`onInit` : `mutate`, `emit`, `query` (jetons de `queries` seulement, I17). Pas de `trigger` (D17) | ✅ | [feature.md](../3-couche-abstraite/feature.md) |
| `TFeatureQueryContext<TDependencies>` | Contexte d'un handler de Query, en lecture seule : `query` (A3.g, jetons de `queries` seulement) | ✅ | [feature.md](../3-couche-abstraite/feature.md) |
| `TFact<TData>` | Fait du DOM admis dans la part d'une View : `{ type, ui, data }`, `data` = attributs déclarés capturés à l'admission (ADR-23) | ✅ | [view.md](../4-couche-concrete/view.md) |
| `TFactContext<TContract>` | Contexte du handler d'un fait : `trigger`, `query` (D18) | ✅ | [view.md](../4-couche-concrete/view.md) |
| `TEventContext<TContract>` / `TQueryContext<TContract>` | Contexte du handler d'un Event de View : `query` seulement | ✅ | [view.md](../4-couche-concrete/view.md) |
| `TComposeContext<TCC>` | Contexte de `resolve(context)` : `query` (D12) | ✅ | [composer.md](../4-couche-concrete/composer.md) |

## Types View et UI (ADR-14 — pattern modulaire)

> Le pattern décompose le contrat en **trois modules** indépendants composés par `TViewContract<TFeatures, TUI>`.

### Module Features — TFeatureContract

| Type | Definition | État | Source |
| --- | --- | --- | --- |
| `TFeatureContract` | Map `{ namespace → { feature, listens, triggers, queries } }` (ADR-14). La clé d'objet ≡ le namespace (I87) ; `feature` est `TFeatureReferenceForNamespace<TNamespace>` ; les trois lanes sont des `readonly string[]` | ✅ | [feature.md](../3-couche-abstraite/feature.md), [view.md](../4-couche-concrete/view.md) |
| `TFeatureReference<TChannel, TNamespace>` | Référence Feature : tout objet exposant `channel: TChannelToken<TChannel, TNamespace>` (ADR-14) | ✅ | [feature.md](../3-couche-abstraite/feature.md) |
| `TFeatureReferenceForNamespace<TNamespace>` | Référence Feature dont le namespace est imposé par la clé du contrat (I87 — vérifié compile-time) | ✅ | [feature.md](../3-couche-abstraite/feature.md) |
| `TFlatListens<TContract>` / `TFlatTriggers<TContract>` / `TFlatQueries<TContract>` | Aplatissent `TFeatureContract` en **union** de clés `"ns:event"` / `"ns:cmd"` / `"ns:query"`. Alimentent `context.trigger`, `context.query` et la génération des handlers | ✅ | [feature.md](../3-couche-abstraite/feature.md) |
| `TAdapterContract` / `TQueryableAdapterContract` | Adaptateurs consommés par `get adapters()` (ADR-36) : `{ namespace → { adapter, listens, triggers, queries } }`, `adapter` étant une classe à instance unique ou une instance déclarée par `scope` ; sans `triggers` pour un Composer (D12). Clé ≡ namespace vérifiée au site d'usage (I87) | ✅ strate 3a | [application.md](../3-couche-abstraite/application.md), [router.md](../3-couche-abstraite/router.md) |
| `TContractChannels<TContract>` | Réunion des `features` et des `adapters` d'un contrat : base des clés plates de `context.trigger`, `context.query`, des handlers et des liaisons de templates | ✅ strate 3a | [view.md](../4-couche-concrete/view.md) |
| `TCommandPayloadFor<TContract, TKey>` / `TEventPayloadFor<TContract, TKey>` / `TQueryParamsFor<TContract, TKey>` / `TQueryResultFor<TContract, TKey>` | Extracteurs de payload typé pour une clé `"ns:name"` du contrat | ✅ | [feature.md](../3-couche-abstraite/feature.md) |
| `TChannelCallbacks<TContract>` | Mapped type : signature des handlers `on{NS}{Event}Event` requise par `implements`. Symétrie avec `TContract[namespace].listens` (I48 channel) | ✅ | [feature.md](../3-couche-abstraite/feature.md) |

### Module UI — TUIContract et TUIElements

| Type | Definition | État | Source |
| --- | --- | ---- | --- |
| `TUIEntry<TElement, TEvents>` | Entrée UI typée : `{ events: TEvents; cancelDefault?: TEvents[number][]; _el?: TElement }` (`cancelDefault` : D20). Phantom `_el?` encode `TElement` sans allocation runtime (I85). `events: []` = non-interactif explicite (I86) | ✅ | [view.md](../4-couche-concrete/view.md) |
| `ui<TElement>()(events, options?)` | Helper curryfié — unique mécanisme de construction d'une `TUIEntry` (I85). La forme curryfiée préserve l'inférence littérale de `events` quand `TElement` est explicité | ✅ | [view.md](../4-couche-concrete/view.md) |
| `TUIContract` | `Readonly<Record<string, TUIEntry>>` — module contractuel UI composé par `TViewContract.ui` | ✅ | [view.md](../4-couche-concrete/view.md) |
| `TUIElements<TUI>` | Mapped type sur `TUI` : table sélecteurs CSS clé → string, résolus dans la part de la View. Toute clé orpheline ou manquante → erreur compile | ✅ | [view.md](../4-couche-concrete/view.md) |
| `ExtractElement<TEntry>` | Extrait `TElement` d'une `TUIEntry` via le phantom — utilisé par `getUI(key)` pour préserver le sous-type DOM | ✅ | [view.md](../4-couche-concrete/view.md) |
| `TDOMEventFor<TEventName>` | Mappe un nom d'event DOM (`"click"`) vers son type natif (`MouseEvent`) via `HTMLElementEventMap` | ✅ | [view.md](../4-couche-concrete/view.md) |
| `TEventsFor<TElement>` | Mapping sémantique sous-type `HTMLElement` → events DOM autorisés (ADR-15) — plus strict que `lib.dom.d.ts` pour les éléments connus, sous-type de `keyof HTMLElementEventMap` (I89). Contraint `events` dans `ui<TElement>()(events)` | ✅ | [view.md](../4-couche-concrete/view.md) |
| `TUIEntryHandlers<TKey, TEntry>` / `TUICallbacks<TUI, TContract>` | Génèrent les signatures `on{Key}{Event}(fact, context)` requises par `implements` à partir de `TUIContract`. Symétrie Contract/Callbacks (I88, I48 UI) | ✅ | [view.md](../4-couche-concrete/view.md) |

### Composition View

| Type | Definition | État | Source |
| --- | --- | --- | --- |
| `TViewContract<TFeatures, TUI, TParams, TLocal, TAdapters>` | Composition `{ features: F; ui: U; params: P; local: L; adapters: A }` (ADR-14) ; `P` facultatif : paramètres de création (ADR-18) ; `L` facultatif : état local de présentation (ADR-17) ; `A` facultatif : adaptateurs de l'hôte (ADR-36), déclarés par `get adapters()`. Un seul générique sur la classe : `View<TContract>` | ✅ livré (`local` : strate 2a, view.md annexe B.2) | [view.md](../4-couche-concrete/view.md) |
| `TViewParamsOf<TView>` | Paramètres de création déclarés par le contrat d'une classe de View ; type les `params` d'une composition | ✅ livré (strate 1d) | [composer.md](../4-couche-concrete/composer.md) |
| `TViewCallbacks<TContract>` | Clause `implements` unique : `TEventCallbacks<TContract> & TUICallbacks<TContract["ui"], TContract>` (I88). Couple imposé : `extends View<TContract>` + `implements TViewCallbacks<TContract>` | ✅ | [view.md](../4-couche-concrete/view.md) |
| `TViewClass` | `abstract new (...args: any[]) => View<any>` — surface structurelle d'une classe View concrète, indépendante de son contrat. Utilisée par le catalogue du Composer | ✅ | [view.md](../4-couche-concrete/view.md) |
| `TViewSlotDeclaration` | Entrée de `get composers()` d'une View ou d'une Foundation : `{ slot: string; composer: TComposerClass }` | ✅ | [view.md](../4-couche-concrete/view.md) |

## Types Projection DOM Reactive

| Type | Definition | État | Source |
| --- | --- | --- | --- |
| `TProjectionRead` | Lecture seule d'une clé du DOM depuis un handler | ❌ abandonné — la View ne relit pas l'hôte ; la valeur d'une saisie arrive avec le fait (`capture`, [ADR-44](../../adr/ADR-44-capture-des-saisies.md), I39) | [view.md](../4-couche-concrete/view.md) |
| `TProjectionNode<TElement>` | Projection N1 sur une clé d'interface : `text(value)`, `attr(name, value)`, `toggleClass(name, force)`, `visible(show)`, `style(prop, value)`. Chaque appel prépare un effet engagé après validation (C.3) ; tous retournent `void`. Ni `element()` ni `.node` (I39) | ✅ | [view.md](../4-couche-concrete/view.md) |
| `ProjectionList<TItem, TItemNodes>` / `TProjectionListOptions` | Réconciliation par clé d'une liste, O(n) : options `{ keyAttribute, key, create, setup, update }`, `reconcile(items)`, `nodes(key)` ; adopte les enfants portant `keyAttribute`. Employée dans `setup()`/`project()` d'un template (ADR-23) | ✅ strate 1c, lot 3 | [5-rendu.md §6](../5-rendu.md) |
| `TQueryBinding<TContract, K, TData, TOn>` / `TStaticBinding` | Entrée de `get templates()` : `{ template, query, params?, on, select? }` alimentée par une Query déclarée et relancée par les Events de `on`, ou `{ template }` statique ; `bind<TContract>()` l'infère (ADR-26) | ✅ strate 1c, lot 2 | [5-rendu.md §7](../5-rendu.md) |
| `TViewTemplates<TContract>` | Union des trois modes de rendu : `null` (Mode A), `{ root }` (Mode B), `{ [uiKey]?: binding }` (Mode C), exclusifs (ADR-22) | ✅ strate 1c, lot 2 | [view.md](../4-couche-concrete/view.md) |
| `TProjectionTemplate<TData, TNodes>` | Template d'une zone : `{ create, setup, project }`, exécuté à l'engagement (C.3) ; écrit à la main, généré par le compilateur Pug au lot 4 | ✅ strate 1c, lot 2 | [view.md §4.6](../4-couche-concrete/view.md) |
| `TViewNodes<TUI>` | Références de projection des clés de `get templates()` | ❌ abandonné — les templates se déclarent par `bind()` dans `get templates()` (ADR-22, ADR-26) | [5-rendu.md](../5-rendu.md) |

## Types Behavior (ADR-14 — pattern modulaire)

> Le pattern actuel est identique à celui de View (I83) : `TFeatureContract` + `TUIContract` + `TUIElements`.
> La classe Behavior (Strate 2) est paramétrée par un seul générique de type `TBehaviorContract` analogue à `TViewContract`. Elle réutilise `TChannelCallbacks` + `TUICallbacks` pour son `implements`.

## Types Composer

| Type | Definition | État | Source |
| --- | --- | --- | --- |
| `TComposerContract<TFeatures, TViews, TAdapters>` | Contrat d'un Composer : `{ features: TFeatures; views: TViews; adapters: TAdapters }`, sans module UI (I35) ; `TAdapters` facultatif, sans `triggers` (ADR-36) ; `TViews` est le catalogue des Views (`Record<string, TViewClass>`) | ✅ | [composer.md](../4-couche-concrete/composer.md) |
| `TComposition<TCC>` | Retour de `resolve(context)` : `{ view: keyof V; key: string; params? }[]`, ordonné. Une View hors catalogue ou une entrée sans clé ne compile pas (I37) | ✅ | [composer.md](../4-couche-concrete/composer.md) |
| `TComposerClass` | Surface structurelle d'une classe Composer, pour `TViewSlotDeclaration` | ✅ | [composer.md](../4-couche-concrete/composer.md) |

## Types localState

> ✅ **Strate 2a** ([ADR-17](../../adr/ADR-17-local-state.md)). Champ `local`
> de `TViewContract` (quatrième paramètre) ; lecture et écriture par le contexte du handler
> ([view.md annexe B](../4-couche-concrete/view.md#annexe-b--localstate-cible)).

| Type | Definition | État | Source |
| --- | --- | --- | --- |
| `TLocalUpdate<TValue>` | Payload des callbacks N1 localState : `{ actual: TValue; previous: TValue }`. Signature objet nomme (ADR-17) | ✅ (strate 2a) | [view.md](../4-couche-concrete/view.md) |
| `TLocalKeyHandlerName<TKey>` | Template literal type : `'isOpen'` -> `'onLocalIsOpenUpdated'`. Génère les noms de callbacks N1 localState per-key (ADR-17) | ✅ (strate 2a) | [view.md](../4-couche-concrete/view.md) |
| `TLocalCallbacks<TContract>` | Mapped type **optionnel**, inclus dans `TViewCallbacks` : pour chaque clé `Key` du localState, génère `onLocal${Capitalize<Key>}Updated(update: TLocalUpdate<TLocal[Key]>, context: TLocalContext)`. Auto-découvert par le framework (ADR-09, ADR-17) | ✅ (strate 2a) | [view.md](../4-couche-concrete/view.md) |
| `TLocalState` | Forme d'un état local : `Record<string, TJsonSerializable>` (ADR-17) | ✅ (strate 2a) | [view.md](../4-couche-concrete/view.md) |
| `bindLocal<TContract>()` | Helper typé d'un binding rejoué par l'état local : `local` (clés non vides), `params(viewParams, local)` et `select(result, local)` avec Query, `select(local)` sans | ✅ (strate 2a) | [view.md](../4-couche-concrete/view.md) |
| `TLocalContext<TContract>` | Contexte d'un callback `onLocal{Key}Updated` : `local` (gelé) et `query` ; ni `updateLocal` ni `trigger` (ADR-17) | ✅ (strate 2a) | [view.md](../4-couche-concrete/view.md) |

## Types handlers Entity

| Type | Definition | État | Source |
| --- | --- | --- | --- |
| `on<Key>EntityUpdated` | Handler Entity par clé, optionnel, sur la Feature : notification différée quand la propriété `<Key>` change. Reçoit `(prev, next, patches, context)` | ✅ (I96) | [entity.md](../3-couche-abstraite/entity.md) |
| `onAnyEntityUpdated` | Handler Entity catch-all, optionnel, sur la Feature : notification différée après les handlers par clé. Reçoit `(event: TEntityEvent, context)` | ✅ (I96) | [entity.md](../3-couche-abstraite/entity.md) |
| `populateFromServer(state)` | Pré-peuplement d'une Entity par l'état du serveur | ❌ remplacé — `serverState` devient l'état initial de l'Entity dans la description de sa Feature, sans méthode ni Event (ADR-39) | [entity.md](../3-couche-abstraite/entity.md) |

## Autres types framework

| Type / valeur | Definition | État | Source |
| --- | --- | --- | --- |
| `Application` | Racine du modèle — `new Application({ foundation, features, document }).start()` ; `app.root.trace` pour la trace | ✅ | [application.md](../3-couche-abstraite/application.md) |
| `Foundation` | Classe abstraite : admet son ancre (`<body>` par défaut, option `anchor`) et y déclare ses slots (`get composers()`) | ✅ | [foundation.md](../4-couche-concrete/foundation.md) |
| `Root` | Racine du noyau d'exécution, une par Application (`@bonsai/kernel`) : registre, unités, file différée, Queries, parts, effets, trace. Jamais exporté par `@bonsai/core` (I15) | ✅ |
| `TransportError` / `StartupError` / `InvariantError` / `ManifestError` | Erreurs du noyau, des `BonsaiError` : refus à code stable (`TTransportErrorCode`), échec du démarrage (`STARTUP_FAILED`), invariant d'Entity violé (`INVARIANT_VIOLATED`), Manifest invalide (`TManifestErrorCode`) (ADR-05). Exportées par `@bonsai/kernel`, pas par `@bonsai/core` | ✅ | [erreurs.md](../2-architecture/erreurs.md) |
| `TTraceEntry` | Entrée de la trace de la racine : `delivered`, `unit-failed`, `delivery-abandoned`, `admission-abandoned`, `effects` (option `onTrace`) | ✅ | [erreurs.md](../2-architecture/erreurs.md) | [communication.md](../2-architecture/communication.md) |
| `BonsaiError` / `TBonsaiErrorOptions` | Racine de toute erreur levée par le framework ([ADR-05](../../adr/ADR-05-propagation-erreurs.md)) : `(code, message, { component?, suggestion?, cause? })` ; `code` stable (code symbolique ou identifiant d'invariant), `component`, `suggestion`, `context` (contexte causal posé par le noyau, ADR-04). Sous-classes : erreurs du noyau et `BonsaiNamespaceError` | ✅ | `@bonsai/error` |
| `invariant` / `hardInvariant` / `warning` | Fonctions de validation runtime — `(condition, { message, invariant?, component? })` pour les deux premières, `(condition, message)` pour `warning` | ✅ | `@bonsai/error` |
| `BonsaiNamespaceError` / `TBonsaiNamespaceErrorCode` | Erreur de bootstrap à code stable (`NAMESPACE_INVALID_FORMAT`, `NAMESPACE_RESERVED`, `NAMESPACE_UNKNOWN_REFERENCE`, `FEATURE_MISSING_CHANNEL`, `FEATURE_CHANNEL_NAMESPACE_MISMATCH` ; `NAMESPACE_DUPLICATE` déclaré mais jamais levé). Étend `BonsaiError` | ✅ | [reference/invariants.md](invariants.md) |
| `isCamelCaseNamespace` / `isReservedNamespace` / `assertValidNamespace` | Filets runtime de validation de namespace | ✅ | `@bonsai/feature` |
| `CamelCase<TName>` / `UnionToIntersection<TUnion>` | Utilitaires type-level exportés par `@bonsai/types`, sans préfixe `T` (plomberie interne, cf. conventions-typage.md §2) | ✅ | `@bonsai/types` |
| `HasNoDuplicates<TItems>` / `ExtractElement<TEntry>` | Utilitaires type-level exportés par `@bonsai/view`, sans préfixe `T` | ✅ | `@bonsai/view` |
| `StrictManifest<TManifest>` / `ValidatedManifest<TManifest>` / `CamelCaseNamespace<TName>` / `ReservedNamespace` | Types du manifest applicatif (ADR-08) | ✅ | `@bonsai/feature` |
| `TFeatureClass<TEntity, TChannel, TNamespace>` / `TFeaturesManifest` | Constructeur générique d'une Feature ; forme lâche du manifest acceptée par `Application` (le contrôle strict est `StrictManifest`) | ✅ | `@bonsai/feature`, `@bonsai/application` |
| `TEntityState<TEntity>` / `TEntityUpdateListener<TStructure>` | Structure d'état d'une classe Entity ; signature d'un listener catch-all | ✅ | `@bonsai/entity` |
| `Adapter` / `ScopedAdapter` / `HistoryAdapter` | Socle des adaptateurs de l'hôte (`@bonsai/host`, ADR-36) : catégorie à instance unique (`with(params)`) ou à instances multiples (`scope(namespace, params)`, `perimeter`) ; description déclarative exhaustive (`describe`), Channel typé (`TAdapterChannel`, tronc commun `refresh` / `refreshed` / `failed`), dépendances déclarées (`TAdapterDependencies`, sans `triggers` pour le domaine) | ✅ strate 3a | [historique.md](../../adaptateurs/historique.md) |
| `LocalStorageAdapter` / `SessionStorageAdapter` / `StorageAdapter` | Stockages local et de session (`@bonsai/host`, ADR-37) : instances par `entries<TEntrées>().scope(namespace, { prefix })`, valeurs JSON (`TStorageValue`), `get` → `TStorageRead` (présente, absente, indisponible) ; Channel `TStorageChannel<TEntrées>` | ✅ strate 3b | [stockage-local.md](../../adaptateurs/stockage-local.md) |
| `LifecycleAdapter` | Cycle de vie de la page (`@bonsai/host`, ADR-37) : signaux d'antécédent inconnu, garde de sortie ; Channel `TLifecycleChannel` | ✅ strate 3b | [cycle-de-vie.md](../../adaptateurs/cycle-de-vie.md) |
| `DocumentAdapter` / `documentProjections` | Document hors du corps (`@bonsai/host`, ADR-37) : titre, métadonnées, attributs racine, raccourcis globaux (`TDocumentParams`) ; point d'extension `projections` (`TDocumentProjections` : `dependencies`, `on`, `started`, `shortcuts`) ; Channel `TDocumentChannel` | ✅ strate 3b | [document.md](../../adaptateurs/document.md) |
| `ViewportAdapter` | Viewport (`@bonsai/host`, ADR-38) : taille regroupée par image, points de rupture (`TViewportParams.breakpoints`, largeurs minimales), orientation, préférences, requêtes média ; Channel `TViewportChannel` | ✅ strate 3c | [viewport.md](../../adaptateurs/viewport.md) |
| `ScrollAdapter` / `scrollProjections` | Défilement de la fenêtre (`@bonsai/host`, ADR-38) : `to`, `toTop`, `restore` ; projections (`TScrollProjections`) ; Channel `TScrollChannel` | ✅ strate 3c | [defilement.md](../../adaptateurs/defilement.md) |
| `ConnectivityAdapter` / `EnvironmentAdapter` | Connectivité et environnement (`@bonsai/host`, ADR-38) : faits indépendants (monde fermé) ; Channels `TConnectivityChannel`, `TEnvironmentChannel` | ✅ strate 3c | [connectivite.md](../../adaptateurs/connectivite.md), [environnement.md](../../adaptateurs/environnement.md) |
| `TProjections` / `TProjectionDependencies` | Projections applicatives communes aux adaptateurs de l'interface (`dependencies`, `on`, `started`) ; une notification peut déclarer `coalesce: "frame"` (D19, ADR-38) | ✅ strate 3c | [ADR-38](../../adr/ADR-38-catalogue-synchrone.md) |
| `TAdapterToken<TChannel, TNamespace, TPart>` | Jeton de Channel d'un adaptateur, qui porte sa partie (`"interface"` ou `"domain"`, A4.b) (`@bonsai/kernel`) | ✅ strate 3a | [communication.md](../2-architecture/communication.md) |
| `TUIPointerEvents`, `TUIFocusEvents`, `TUIKeyboardEvents`, `TUIClipboardEvents`, `TUIDragEvents`, `TUIAnimationEvents`, `TUIBaseEvents`, `TUIFormValueEvents`, `TUIFormContainerEvents`, `TUIScrollEvents`, `TUIMediaEvents`, `TUIToggleEvents` | Catégories d'événements DOM composant `TEventsFor<TElement>` (ADR-15) | ✅ | `@bonsai/view` |

---

## Lecture suivante

→ [Invariants](invariants.md) — les règles non négociables (I1–I103)

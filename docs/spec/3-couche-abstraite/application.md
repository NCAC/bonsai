# Application

> **Déclaration du Manifest, démarrage sur le noyau, arrêt partiel**

> 🟢 **Aligné sur la théorie V0.9.5 et sur le code livré (lots M6.1 à M6.3, 1er novembre 2026).** Non livrés : arrêt complet, configuration globale (§5). En cas d'écart, la [théorie](../../theorie.md) prévaut ([règle de confiance](../../README.md#règle-de-confiance-et-dalignement)).

[← Retour à la couche abstraite](README.md)

---

> Décisions : [ADR-07](../../adr/ADR-07-application-bootstrap.md) (démarrage), [ADR-36](../../adr/ADR-36-socle-adaptateurs-hote.md) (adaptateurs de l'hôte), [ADR-08](../../adr/ADR-08-namespace-manifest.md) (Manifest applicatif), [ADR-09](../../adr/ADR-09-feature-contract.md) (constructeur inerte), [ADR-24](../../adr/ADR-24-hydratation-ssr.md) (`serverState`, cible) ; théorie 16.9, D14, D15, D1, annexe B.

## 1. Rôle

`Application` est une **instance légère** : elle réunit le Manifest, crée **une racine de communication** (`Root`, G6) et la démarre. Ensuite elle est **dormante** : elle n'émet, n'écoute ni n'interroge rien (I23). La chorégraphie vit dans les Features (ADR-01).

Le Manifest (16.9) ne contient aucune référence (A3.d) : il désigne des **classes**. Il ne change pas pendant la vie de la racine (D14).

## 2. API

```typescript
const features = {
  cart: CartFeature,
  user: UserFeature
} satisfies StrictManifest<AppManifest>;

const app = new Application({
  features,
  router: true,                       // Feature de navigation (D15)
  adapters: [                         // adaptateurs de l'hôte (D7, annexe B, ADR-36)
    HistoryAdapter.with({ traversalTimeoutMs: 2000 }),
    PrefixStoreAdapter.scope("cartStore", { prefix: "cart:" })  // catégorie à instances multiples
  ],
  document,                           // hôte (D3) ; requis avec foundation ou adapters
  foundation: AppFoundation,
  anchor: "body",                     // élément de la Foundation (D3), "body" par défaut
  causalBound: 50                     // borne causale (D9), 50 par défaut
});
app.start();
```

| Option | Rôle |
| --- | --- |
| `features` | Features applicatives : clé = namespace, valeur = classe (I68, I69) |
| `router` | Active la Feature `router` fournie par le framework ([router.md](router.md)) |
| `adapters` | Adaptateurs de l'hôte (B.2, ADR-36) : une classe à instance unique (`HistoryAdapter`), ses paramètres par `Adapter.with(params)`, ou une instance déclarée par `ScopedAdapter.scope(namespace, params)` |
| `document` | Document hôte ; les ressources distribuables et les parts y sont admises et matérialisées |
| `foundation` | Classe de la Foundation, facultative ([foundation.md](../4-couche-concrete/foundation.md)) |
| `anchor` | Sélecteur de l'élément que la Foundation admet |
| `components` | Autres enfants de la racine (description `TManifestEntry`) : sondes de test |
| `causalBound` | Borne des chaînes causales (D9) |
| `traceLimit` | Entrées gardées par la trace de la racine, tampon circulaire ; 1 000 par défaut ([ADR-40](../../adr/ADR-40-devtools.md)) |
| `devTools` | `true` : `app.devTools` disponible après `start()` ; `null` sinon ([devtools.md](../devtools.md)) |

```typescript
class Application<TManifest extends TFeaturesManifest> {
  constructor(options?: TApplicationOptions<TManifest>);  // aucun effet de bord ; valide les combinaisons d'options
  start(): void;                                  // une seule fois
  stop(): void;                                   // retire les observateurs de l'hôte (B.2) ; ne détruit pas le modèle
  readonly started: boolean;
  readonly root: Root | null;                     // la racine, après start()
}
```

`satisfies StrictManifest<AppManifest>` vérifie à la compilation : clé camelCase plate (I21), non réservée (`local`, `router`, I57, I71), `TSelfNamespace` accordé à la clé (I72). Le constructeur refuse : une `foundation` ou des `adapters` sans `document` ; une entrée qui n'est pas un adaptateur (`NOT_AN_ADAPTER`) ; une catégorie à instances multiples donnée sans `scope` (`SCOPE_REQUIRED`) ; deux adaptateurs d'une même catégorie à instance unique (`DUPLICATE_ADAPTER`) ; deux namespaces identiques (`DUPLICATE_NAMESPACE`) ; deux instances d'une même catégorie dont les périmètres se recouvrent (`OVERLAPPING_PERIMETERS`). Les dépendances déclarées des adaptateurs (`listens`, `queries`, `triggers`) sont contrôlées au démarrage comme celles des Features (I70) : un adaptateur qui écoute `router` sans que la Feature de navigation soit activée est refusé.

**Plusieurs racines sur un même document** (B.2, B.3, [ADR-37](../../adr/ADR-37-adaptateurs-premier-jour.md)) : `start()` réserve auprès du document les catégories à instance unique par hôte (document, historique) et les périmètres de ses stockages ; une collision avec une autre racine est refusée avant tout effet (`HOST_ALREADY_CLAIMED`, `OVERLAPPING_PERIMETERS`). `stop()` libère ces réservations ; une racine abandonnée au démarrage n'en garde aucune.

## 3. `start()` — séquence

Les phases 0 n'ont **aucun effet de bord** : un Manifest invalide échoue avant qu'un composant existe.

| Phase | Contenu | Invariants |
| --- | --- | --- |
| **0a** | Format et réservation de chaque clé ; `static channel` présent ; `channel.namespace` = clé | I21, I22, I57, I71, I73 |
| **0b** | Instanciation de chaque Feature (constructeur inerte) | I94 |
| **0c** | Lecture de `listens`, `queries` et `dependsOn` des Features, et des dépendances déclarées des adaptateurs ; tout namespace référencé existe (Manifest, `router` s'il est activé, namespaces des adaptateurs) ; toute dépendance initiale est une Query déclarée, vers une Feature ou un adaptateur du domaine (ADR-37) | I70, I93 |
| **1** | Une `Root` ; dans **une seule unité de démarrage** (§2.5), création des enfants, dans cet ordre : Features (et `router`), adaptateurs, Foundation, `components` ; les Features respectent leurs dépendances initiales `queries` (C.1) | I56, G6 |

- Chaque Feature est créée avec son Entity, ses handlers, puis `onInit(context)` (I56) ; la Foundation admet son ancre et crée ses Composers, qui créent leurs Views.
- Si un composant échoue, tout le modèle en construction est abandonné (`StartupError`, cause conservée). Les messages différés et les admissions attendent le succès du démarrage.
- Les effets sur l'hôte (matérialisation des parts, écriture dans le document) sont engagés **après** validation du démarrage (C.3) : une erreur de slot y figure dans la trace du noyau, non dans une exception de `start()`.
- `start()` est la frontière de confiance (I66) : ce que le typage garantit et qu'un `as any` pourrait contourner y est revérifié.

**Erreurs** : `BonsaiNamespaceError` (`NAMESPACE_INVALID_FORMAT`, `NAMESPACE_RESERVED`, `NAMESPACE_UNKNOWN_REFERENCE`, `FEATURE_MISSING_CHANNEL`, `FEATURE_CHANNEL_NAMESPACE_MISMATCH`) ; `ManifestError` (dépendance initiale inconnue ou cyclique) ; `StartupError` (échec dans l'unité de démarrage).

## 4. `stop()` — partiel

`stop()` retire les observateurs que Bonsai a posés sur l'hôte (B.2). **Il ne détruit ni les composants ni l'état** : la racine reste en mémoire. L'arrêt complet est une cible (§5).

## 5. Non livré

| Élément | Statut |
| --- | --- |
| Arrêt ordonné (`onDestroy`, destruction de la racine) | Cible |
| `app.devTools`, trace bornée ([ADR-40](../../adr/ADR-40-devtools.md)) | Livré (strate 2c-2) |
| `start({ serverState })` : pré-peuplement SSR silencieux ([ADR-24](../../adr/ADR-24-hydratation-ssr.md), [ADR-39](../../adr/ADR-39-hydratation-mise-en-oeuvre.md)) | Livré (strate 2c-1) |
| Erreur de démarrage typée par phase | Cible |
| Configuration globale (mode strict, niveau de log, DevTools) | Point d'entrée non tranché |
| Foundation obligatoire (I33) | Suspendu : une Application sans Foundation est légitime (tests, sans interface) |

## 6. Pas de Channel `app`

Le framework ne crée aucun Channel de cycle de vie (`app:started`, `feature:ready`) : l'ordre du démarrage garantit qu'aucun abonné n'existerait à ce moment. `app` n'est **pas** un namespace réservé.

---

## Lecture suivante

→ [Router](router.md) — Feature de navigation et adaptateur historique

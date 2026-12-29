# ADR-09 — Contrat Feature : `Feature<TEntity, TChannel, TSelfNamespace>`

| Champ | Valeur |
| --- | --- |
| **Statut** | 🔵 Tested |
| **Invariants impactés** | I48, I51, I74, I88, I92, I93, I94, I95, I96 |
| **Livré** | ✅ · ⏳ contexte causal lisible par les handlers (strate 1b, ADR-04) |
| **Spec** | [feature.md](../spec/3-couche-abstraite/feature.md) |

## Contexte

La Feature est l'unité métier : elle possède un Channel, une Entity, et réagit
aux messages. Son contrat doit être **complet au compile-time** : un handler
oublié, un `listens` absent ou une Entity mal liée doivent échouer à la
compilation, pas en production — avec la même mécanique que la View (ADR-14).

## Décision

```ts
// cart.feature.ts — Channel, Entity, dépendances et Feature co-localisés (I74)
const cartFeatureDependencies = {
  listens: [InventoryFeature.channel],
  queries: [PricingFeature.channel]
} as const satisfies TFeatureDependencies;

type TCartFeatureDependencies = typeof cartFeatureDependencies;
type TCartFeatureContext = TFeatureContext<TCartDef, CartEntity, TCartFeatureDependencies>;

export class CartFeature
  extends Feature<CartEntity, TCartDef, "cart", TCartFeatureDependencies>
  implements TFeatureCallbacks<TCartDef, CartEntity, TCartFeatureDependencies>
{
  static readonly channel: TChannelToken<TCartDef, "cart"> = { namespace: "cart", events: ["itemAdded"] };
  get dependencies() { return cartFeatureDependencies; }
  protected get Entity() { return CartEntity; }

  onAddItemCommand(payload: TAddItem, context: TCartFeatureContext): void { … }
  onTotalQuery(_params: null, context: TFeatureQueryContext<TCartFeatureDependencies>): number { … }
  onInventoryStockUpdatedEvent(payload: TStock, context: TCartFeatureContext): void { … }
  onItemsEntityUpdated(
    previous,
    next,
    patches,
    context
  ): void { … }
}
```

1. **Générique principal = classe Entity** (`TEntity`), pas la forme du state : `this.entity` est typé sans cast et la relation 1:1:1 (I22) est encodée au type-level. `TEntityState<TEntity>` extrait la structure.
2. **Dépendances déclarées en un seul objet** (P2, I93) : `listens`, `queries` et `dependsOn` (facultatif, ordonne le démarrage, C.1) forment une constante `as const satisfies TFeatureDependencies`, quatrième paramètre de type de `Feature` (`TDependencies`, défaut : aucune dépendance) et valeur de `abstract get dependencies()`, comme `Entity`. Un oubli est une erreur TS2515 ; un getter qui renvoie autre chose que `TDependencies`, TS2416 ; une entrée de `dependsOn` absente de `queries`, TS2344.
3. **`implements TFeatureCallbacks<TChannel, TEntity, TDependencies>`** obligatoire (I92) : chaque `on{K}Command`, `on{K}Query`, `on{NS}{Event}Event` dérivé du contrat et des `listens` est imposé avec sa signature, contexte compris. Toute paire `T{X}Contract` a son `T{X}Callbacks` (I88, symétrie avec la View).
4. **Handlers auto-découverts par convention de nommage** (I48), hérités compris, sans décorateurs ni enregistrement manuel. Le suffixe discrimine la voie.
5. **Capacités par le contexte** : `TFeatureContext` offre `emit` (propre Channel), `mutate` et `query` ; `TFeatureQueryContext`, reçu par une Query, n'offre que `query` (A3.g). Pas de `trigger` (D17). `entity` est `protected` (I6). Les deux sont paramétrés par `TDependencies` : `query` n'accepte que les jetons de `queries` (I17, I79). Les paramètres de méthode étant bivariants, un marqueur de type sans existence à l'exécution rend incompatibles deux contextes aux `queries` différentes : un handler annoté avec d'autres dépendances, plus larges ou absentes, est refusé par `implements` comme par une surcharge (TS2416). Le noyau refuse en outre une Query vers un Channel non déclaré (`UNDECLARED_DEPENDENCY`), filet pour le code que les types n'atteignent pas.
6. **Notifications Entity** auto-découvertes : `on{Key}EntityUpdated(previous, next, patches, context)` par clé racine, puis `onAnyEntityUpdated(event, context)` (I51, I96), chacune dans sa propre unité, après la mutation. Une clé inconnue est refusée avant le démarrage.
7. **Constructeur inerte** (I94) : seulement `assertValidNamespace` + assignation ; l'Entity et les handlers sont décrits au noyau par `Application.start()`.
8. **`TStrictFeatureClass<TNamespace>`** (I95) : `static channel` présent et `channel.namespace === TNamespace`, vérifié au `satisfies StrictManifest` (ADR-08).

## Alternatives rejetées

- **`Feature<TStructure, TChannel>`** — impose `(this.entity as CartEntity)` partout, I22 reste runtime.
- **Mono-générique, Channel inféré depuis l'Entity** — l'Entity ne connaît pas le Channel ; inverserait la dépendance.
- **`static listens` / `static queries`** — oubli non détecté (pas d'`abstract static` en TS).
- **Trois getters `listens`, `queries`, `dependsOn` non liés au type** (jusqu'à la v0.2.0) — `context.query` acceptait tout jeton typé, et rien ne reliait le tuple donné à `implements` à ce que renvoyaient les getters. Un paramètre de type par liste (`TListens`, `TQueries`) aurait porté `Feature` à cinq paramètres ; un seul objet de dépendances la garde à quatre, sur le modèle de `TFeatureContract` côté View.
- **Restreindre `query` sans marqueur** — la bivariance des paramètres de méthode laisse passer un handler annoté avec un contexte plus large : la restriction ne vaudrait que si l'annotation dit vrai.
- **Capacités en méthodes `protected` (`this.emit`, `this.request`)** (strate 0) — utilisables hors de toute unité ; le contexte les lie à l'unité du handler (A5.a).
- **Singleton `ConcreteFeature.me()` + CRTP** — casse les call-sites `[CartFeature.channel] as const` et complique les tests.
- **Décorateurs `@Handle('addItem')`** — magie implicite, contraire à « Explicit > Implicit ».

## Conséquences

- Couverture des handlers **strictement compile-time** : pas de filet runtime symétrique à la View, car `listens` ne porte pas les noms d'événements. Un `as any` qui omet un handler passe inaperçu (I92).
- `Application` lit `dependencies` sur l'**instance** en phase 0c, d'où l'exigence d'un ctor inerte.
- Une Feature répète `TDependencies` dans `extends`, `implements` et l'annotation de ses handlers ; un alias local (`TCartFeatureContext`) l'écrit une fois.
- Une Feature se teste démarrée, par l'Application ou le harnais `drive()` (`tests/helpers/drive.ts`).

# ADR-14 — Contrats typés : `TChannelDefinition`, Feature unité publique, contrat consommateur modulaire

| Champ | Valeur |
| --- | --- |
| **Statut** | 🟢 Accepted |
| **Invariants impactés** | I73, I74, I75, I76, I77, I78, I79, I80, I81, I82, I83, I87, I88 |
| **Livré** | ⚠️ partiel — noms de `TFeatureContract` non vérifiés contre le Channel (voir Conséquences) ; I75 sans lint ; pattern appliqué à la View et au Composer (`TComposerContract`), Behavior ⏳ ; override `uiElements` par le Composer ⏳ |
| **Spec** | [communication.md](../spec/2-architecture/communication.md) · [view.md](../spec/4-couche-concrete/view.md) · [conventions-typage.md](../spec/6-transversal/conventions-typage.md) |

## Contexte

« Le type EST le contrat » : un nom de message mal orthographié, un payload
faux ou un handler oublié doivent échouer à la compilation. Il faut aussi
qu'un composant puisse référencer le Channel d'un autre sans instance, sans
bus public (ADR-01) et sans écrire deux fois la même information (type + valeur).

## Décision

**1. Définition et token, co-localisés dans `namespace.feature.ts`** (I73, I74) :

```ts
type TCartDef = {
  commands: { addItem: { productId: string } };
  events:   { itemAdded: { productId: string } };
  queries:  { total: { params: null; result: number } };
};
class CartFeature extends Feature<CartEntity, TCartDef, "cart"> {
  static readonly channel: TChannelToken<TCartDef, "cart"> = { namespace: "cart", events: ["itemAdded"] };
}
```

`TChannelToken` porte le namespace et les Events émis au runtime, et `TChannel` en
champ fantôme. Les contextes de handler n'acceptent que `keyof TChannel[voie]` (I76) ;
le `context.query` d'une Feature prend un jeton typé déclaré dans ses `queries`, jamais une string (I79, ADR-09).

**2. La Feature est l'unité publique** (I80) : un consommateur référence
`typeof CartFeature`, jamais un jeton ni la racine du noyau (`@bonsai/core` n'exporte pas `Root`).

**3. Contrat consommateur modulaire, value-first** (I81, I83, I87) : la valeur
`as const satisfies` est la source, le type en est dérivé par `typeof`.

```ts
const features = {
  cart: {                                       // Feature-groupé, clé ≡ namespace
    feature:  CartFeature,
    listens:  ["itemAdded"] as const,
    triggers: ["addItem"]   as const,
    queries:  ["total"]     as const,
  },
} satisfies TFeatureContract;
type TFeatures = typeof features;
type TUiEvents = typeof uiEvents;
type TContract = TViewContract<TFeatures, TUiEvents>;   // uiEvents : ADR-15

class CartView extends View<TContract> implements TViewCallbacks<TContract> {
  get features()   { return features; }        // lus une seule fois, à la description
  get uiEvents()   { return uiEvents; }
  get uiElements() { return uiElements; }
  onCartItemAddedEvent(p: { productId: string }, context: TEventContext<TContract>) { … }
}
```

`context.trigger("cart:addItem", …)`, `context.query("cart:total", …)` et `getUI(key)` sont
contraints par ce contrat (I77, I78).

**4. Symétrie Contract/Callbacks** (I82, I88) : tout `T{X}Contract` a son
`T{X}Callbacks` qui dérive les handlers `on*` requis ; un composant concret écrit
toujours la paire `extends X<…>` + `implements T{X}Callbacks<…>`. Côté Feature :
`TFeatureCallbacks<TChannel, TEntity, TDependencies>` (ADR-09). La View double le contrôle
d'un filet runtime à sa description (handler absent → erreur).

## Alternatives rejetées

- **Méthodes génériques libres** (`trigger<TPayload>(name: string, payload: TPayload)`) — les noms restent des strings, les fautes de frappe passent.
- **Contrat sans jeton** — laisse la Query inter-Features et le `trigger` de la View non typés.
- **Token directement dans les consommateurs** (`listen: [Cart.channel]`) — expose le Channel, casse l'encapsulation de la Feature.
- **Contrat groupé par lane** (`{ listen: [...], trigger: [...] }`) — disperse ce qui appartient à une même Feature, multiplie génériques et clauses `implements`.
- **`static readonly` / `abstract readonly` séparés** — pas d'`abstract static` en TS (oubli silencieux) ; fields dispersés, pas de manifeste lisible.
- **Type d'abord, valeur ensuite** — double saisie de la même information.
- **Wrapper `namespace Cart { … }` + `declareChannel()`** — remplacé par le token statique.

## Conséquences

- Une seule déclaration par Feature (`TChannel`) ; l'inférence fait le reste chez les consommateurs.
- **Trou connu** : `TFeatureContract` type `listens`/`triggers`/`queries` en `readonly string[]`. Une faute de frappe dans `listens` compile (le handler reçoit `never`, toute signature passe) et échoue en silence au runtime (l'abonnement ne reçoit jamais rien). Dans `triggers`/`queries`, elle n'est détectée qu'à l'appel (payload `never`), puis refusée par la racine (`UNDECLARED_MESSAGE`). Une clé ≠ namespace (I87) n'est rejetée qu'à l'usage.
- La couverture des handlers Feature est compile-time seulement (ADR-09) ; celle de la View a en plus un filet runtime.
- **Configuration TypeScript (corrigé avant la v1)** : le code applicatif compile sous `strict` (`tsconfig.strict.json`, `pnpm tsc:check:strict`, en CI et au commit). Sous `strictFunctionTypes`, une propriété typée en fonction est contravariante : une Entity ou un adaptateur concrets ne satisfaisaient pas leur base. Les traitements des contrats s'écrivent donc en méthodes, bivariantes (`check` d'un invariant, `started`, `react`, `effect`, `read`…), et en type de méthode extrait (`TBivariantTreatment`) dans un type mappé. Le manifest accepte `new (namespace: never) => Feature` : une Feature prend son propre littéral de namespace, que `StrictManifest` et le contrôle à l'exécution comparent à sa clé. `TEntityState` infère l'état du getter `state` seul. Le build (`lib/`) et le compilateur Pug (`tools/`) restent hors `strict` : ils ne sont pas compilés chez l'utilisateur.
- Le suffixe `Event` des handlers de Channel évite la collision avec les handlers DOM `on{Key}{DomEvent}` (ADR-15).

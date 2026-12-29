# ADR-36 — Socle des adaptateurs de l'hôte (`@bonsai/host`)

| Champ | Valeur |
| --- | --- |
| **Statut** | 🟢 Accepted |
| **Invariants impactés** | I14, I17, I70 |
| **Livré** | ✅ strate 3a — `@bonsai/host` (`Adapter`, `ScopedAdapter`, `HistoryAdapter` réécrit), `get adapters()` (View, Behavior, Composer), clé `adapters` des dépendances d'une Feature ; adaptateurs du catalogue en 3b et 3c (ADR-31) |
| **Spec** | [théorie, annexe B](../theorie.md) · [fiches des adaptateurs](../adaptateurs/README.md) |

## Contexte

D7 veut que chaque source de l'hôte hors du corps du document soit admise par un seul adaptateur, et
B.4 réserve à Bonsai la plupart de ce qu'un adaptateur fait : identité et Channel, connexion à la
source, admission, contexte causal, transport, observateurs, unicité du périmètre, destruction. Seul
`HistoryAdapter` existe : 379 lignes écrites à la main, sans type sur ses messages, liées au routeur
par une étiquette `requires`. Recopier cette forme pour les huit adaptateurs de la v1 multiplierait
les occasions de violer B.4, et aucune View ne peut aujourd'hui adresser un adaptateur avec des types.

## Décision

1. **Un paquet `@bonsai/host`**, un dossier par catégorie. `HistoryAdapter` quitte `@bonsai/router`.
   `@bonsai/host` dépend de `@bonsai/router`, jamais l'inverse (A4 : l'interface dépend du domaine).
2. **Une classe de base `Adapter<TChannel, TObservation>`, déclarative.** Un adaptateur ne contient
   pas de logique d'exécution : il décrit sa source (lecture, notifications et leur qualification),
   ses opérations sur l'hôte (effets, notifications qu'elles peuvent produire), ses Queries sur
   l'observation, ses Events et ses dépendances. La base réalise tout le reste dans des champs
   privés : B.4 tient par construction. Le protocole du monde fermé (C.4) y est générique : une
   opération déclare la notification qu'elle peut produire (`produces`).
   Chaque notification déclare sa qualification : **monde fermé** (indépendante si aucune
   opération qui la produit n'est en cours, corrélée si une seule l'est, d'antécédent inconnu
   sinon), ou **toujours d'antécédent inconnu** quand rien ne permet de la corréler (l'événement
   `storage` d'un autre onglet, la visibilité, le focus de la fenêtre), sans droit de commander.
   Une opération peut rendre une **ressource tenue sur l'hôte** (un écouteur de garde de sortie),
   que la base retire à sa libération ou à la fin de la racine.
3. **Un tronc commun** fourni par la base à tout adaptateur : la Command `refresh` (relecture de
   l'hôte engagée après validation) et les Events `refreshed` et `failed` (échec ou non-tentative
   d'une opération, avec son nom et sa raison).
4. **Points d'extension seuls ouverts à une sous-classe** (B.4) : fonctions pures sur des valeurs
   déjà détachées (normaliser, filtrer, sérialiser, valider) et projections déclarées d'Events du
   domaine (A4.d, B.5), avec leurs dépendances, contrôlées comme les autres. La méthode qui décrit
   l'adaptateur est réservée : une sous-classe applicative qui la redéfinit est refusée au
   démarrage, TypeScript n'ayant pas de `final`.
5. **Accès typé par un jeton**, comme une Feature : `static readonly channel` (catégorie unique) ou
   `Adapter.scope(namespace, paramètres)` (instances multiples, périmètres disjoints), dont le jeton
   porte le namespace littéral.
6. **Déclaration par les consommateurs dans une clé distincte** : `get adapters()` pour une View,
   un Behavior ou un Composer, à côté de `get features()` ; clé `adapters` dans les dépendances
   d'une Feature, qui n'accepte que des adaptateurs du domaine (A4.b vérifiée à la compilation).
7. **Messages typés** : chaque adaptateur exporte la définition de son Channel ; sa description
   exige une opération par Command et une Query par Query du Channel, ni plus ni moins.
8. **Dépendances déclarées** sur le modèle de la Feature (`listens`, `queries`) ; `triggers`
   n'existe que pour un adaptateur de l'interface (D17 étendu, D18). `requires` disparaît : I70
   refuse une dépendance vers un Channel absent.

```ts
export const cartStorage = LocalStorageAdapter.scope("cartStorage", { prefix: "cart:" });

new Application({ router: true, adapters: [HistoryAdapter, cartStorage] });

get adapters() {
  return { history: { adapter: HistoryAdapter, triggers: ["back"], queries: [], listens: ["navigated"] } };
}
```

L'Application refuse au démarrage deux instances d'une catégorie unique, deux namespaces identiques
et deux périmètres qui se recouvrent (aucun préfixe n'en prolonge un autre). `adapterOptions`
disparaît au profit des paramètres de `scope`.

## Alternatives rejetées

- **Boîte à outils de méthodes protégées** — TypeScript n'a pas de `final` : une sous-classe
  pourrait appeler l'hôte ou redéfinir une opération réservée, et B.4 ne tiendrait que par revue.
- **Adaptateurs dans `get features()`** — la clé affirmerait qu'un adaptateur est une Feature, et
  A4.b resterait invisible dans le code.
- **Clé `sources`** — dans la théorie, la source est ce que l'adaptateur admet, non l'adaptateur.
- **Un paquet par adaptateur** — douze paquets pour une base commune et des fiches de même forme.
- **Le routeur qui connaît l'historique** — contraire à A4 et à A4.b.

## Conséquences

- Changement cassant : `HistoryAdapter` s'importe de `@bonsai/host` ; `adapterOptions` et `requires`
  disparaissent.
- La forme de la description est éprouvée en 3a par la réécriture de `HistoryAdapter` et par un
  adaptateur de test à instances multiples, et confrontée aux fiches de la 3b avant d'être figée.
- Toute la conformité B.4 se vérifie sur la base, une fois, et non adaptateur par adaptateur.

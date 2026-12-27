# ADR-40 — DevTools (strate 2c-2)

| Champ | Valeur |
| --- | --- |
| **Statut** | 🟢 Accepted |
| **Invariants impactés** | — |
| **Livré** | ✅ strate 2c-2 — gate `strate-2c.devtools` |
| **Spec** | [devtools.md](../spec/devtools.md) |

## Contexte

La spec des DevTools ([devtools.md](../spec/devtools.md)) fixe une cible (`TBonsaiDevTools` :
registre, chaîne causale, snapshot et restauration, collecte des erreurs) et laisse trois points
ouverts : le point d'entrée, la borne de la trace, et la conception de la restauration, dont elle ne
donne que les exigences (§7 : tout ou rien, notifications comme après une mutation, aucun droit de
commander).

## Décision

1. **Activation par une option de l'Application.** `new Application({ devTools: true })` rend
   `app.devTools` disponible dès `start()` ; sans l'option, `app.devTools` vaut `null`, y compris en
   développement. L'option vaut aussi en production : c'est à l'application de ne pas la passer.

2. **Trace bornée.** La trace de la racine est un tampon circulaire de 1 000 entrées par défaut,
   réglable par l'option `traceLimit` ; les plus anciennes sortent. `onTrace` et les abonnés des
   DevTools reçoivent toutes les entrées, au moment où elles sont écrites.

3. **Inspection, hors du transport (O2).** Le noyau expose une lecture de son état
   (`root.inspect()`) : Channels vivants avec leurs Commands, Queries et Events et, pour chaque Event,
   les abonnés dans l'ordre de délivrance ; état courant des Entities. Lire n'admet rien et ne crée
   aucun message.

   ```ts
   type TBonsaiDevTools = {
     onTrace(listener: (entry: TTraceEntry) => void): () => void;
     getChannelRegistry(): TChannelRegistryEntry[];
     getCausalChain(contextId: string): TTraceEntry[];
     getErrors(code?: string): TTraceEntry[];
     getSnapshot(): TApplicationSnapshot;
     restoreSnapshot(snapshot: TApplicationSnapshot): void;
   };
   ```

   `getCausalChain` rend, dans l'ordre de la trace, les entrées dont le contexte est celui demandé ou
   en descend (`parentId`). `getErrors` rend les échecs d'unité, filtrés par `code` de
   `BonsaiError`. Les deux lisent la trace bornée : une entrée sortie du tampon n'y est plus.

4. **La restauration est une admission, non une observation.** Elle change l'état du modèle : elle
   ne relève pas d'O2 mais d'A5.c, comme toute occurrence venue de l'extérieur.
   - **Validation d'abord.** L'instantané entier est vérifié avant tout changement : namespaces
     connus, état de chaque Entity conforme à son schéma et à ses invariants. Un refus ne change rien.
   - **Une unité par Feature.** Chaque Feature reçoit son état par un message local réservé, admis
     d'antécédent inconnu (C.4) : son unité ne donne aucun droit de commander (D18). La validation
     préalable rend l'ensemble tout ou rien en pratique ; une unité qui échouerait encore est
     défaite (G7) et signalée par la trace.
   - **Notifications comme après une mutation** (I96). L'état est réécrit clé par clé, seulement les
     clés qui diffèrent, par `context.mutate` : les handlers `on<Key>EntityUpdated` et
     `onAnyEntityUpdated` reçoivent l'intention `devtools:restore` et des clés modifiées exactes (I97).
   - **Instantané partiel.** Un namespace absent de l'instantané garde son état.

## Alternatives rejetées

- **`app.devTools` toujours présent en développement** — un outil actif sans qu'on le demande, et un
  comportement différent entre les builds.
- **Remplacer l'état d'un bloc** — le patch sans clé casserait `changedKeys` (I97) et les handlers
  par clé.
- **Une seule unité pour toutes les Features** — le noyau n'a pas d'unité à plusieurs propriétaires ;
  la validation préalable donne le tout ou rien sans en créer une.

## Conséquences

- `@bonsai/kernel` : options `traceLimit` de la racine, `root.inspect()`, vérification d'un état
  candidat (`checkEntityState`).
- `@bonsai/feature` : un message local réservé de restauration, déclaré par chaque Feature.
- `@bonsai/application` : options `devTools` et `traceLimit`, `app.devTools`.
- L'état local des Views (ADR-17) n'est pas dans l'instantané : c'est de la présentation.

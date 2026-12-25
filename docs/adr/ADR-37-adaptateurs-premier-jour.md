# ADR-37 — Adaptateurs de premier jour (strate 3b)

| Champ | Valeur |
| --- | --- |
| **Statut** | 🟢 Accepted |
| **Invariants impactés** | I70, I93 |
| **Livré** | ⏳ strate 3b (ADR-31) |
| **Spec** | [fiches des adaptateurs](../adaptateurs/README.md) · [ADR-36](ADR-36-socle-adaptateurs-hote.md) |

## Contexte

La strate 3b livre, sur le socle de l'[ADR-36](ADR-36-socle-adaptateurs-hote.md), les adaptateurs
dont une application a besoin dès le premier jour : le document (titre, métadonnées, langue,
raccourcis globaux de D10), le stockage local, le stockage de session et le cycle de vie. Sa gate :
un titre projeté depuis le domaine, et un panier persisté puis restauré après rechargement.

Quatre questions restaient ouvertes dans les fiches ou dans l'ADR-31 :

- **Ordre de démarrage.** Les adaptateurs étaient créés après les Features : une Feature ne pouvait
  pas lire le stockage dans son `onInit`, donc pas restaurer un panier avant d'être publiée.
- **Valeurs du stockage.** Des chaînes, comme l'hôte, ou des valeurs typées ?
- **Raccourcis globaux.** Forme de leur déclaration, laissée ouverte par la fiche du document (16.9).
- **Plein écran.** Cité par la fiche du document, absent de la ligne 3b de l'ADR-31, et soumis à une
  activation de l'utilisateur.

## Décision

1. **Une Feature peut dépendre d'un adaptateur du domaine à son démarrage.** Un adaptateur déclaré
   sous `adapters.queries` peut figurer dans `dependsOn` ; l'ordre de création des enfants de la
   racine suit alors cette dépendance (C.1), comme entre Features. L'adaptateur est prêt une fois
   son observation initiale intégrée ; la Feature le consulte dans `onInit` et démarre avec le
   panier restauré. Un adaptateur de l'interface ne peut toujours pas être consulté par une Feature
   (A4.b).

   ```ts
   const cartFeatureDependencies = {
     adapters: { queries: [cartStorage.channel], triggers: [cartStorage.channel] },
     dependsOn: [cartStorage.channel]
   } as const satisfies TFeatureDependencies;
   ```

2. **Le stockage échange des valeurs JSON, typées par instance.** L'adaptateur sérialise et
   désérialise. Le type des entrées est donné à la déclaration de l'instance :

   ```ts
   type TCartEntries = { readonly items: readonly TCartItem[] };
   export const cartStorage = LocalStorageAdapter.entries<TCartEntries>()
     .scope("cartStorage", { prefix: "cart:" });
   ```

   La Query `get` distingue une entrée présente, une absence connue et une valeur indisponible
   (illisible, ou qui n'est pas du JSON) : `{ state: "present", value } | { state: "absent" } |
   { state: "unavailable", reason }`. Le type des entrées est une déclaration de l'application, non
   une validation : une valeur écrite par un autre script reste à valider par le schéma de
   l'Entity qui la reçoit (ADR-11). Le stockage local et le stockage de session partagent une même
   base ; seule la source change.

3. **Les raccourcis globaux sont des paramètres de création du document** (D10, 16.9) :
   `DocumentAdapter.with({ shortcuts: { search: "Mod+K", close: { keys: "Escape", cancelDefault: true } } })`.
   `Mod` désigne Ctrl, ou Cmd sous macOS. Un appui déclaré est admis par l'adaptateur comme fait
   indépendant et annoncé par `document:shortcut { name, sequence }` ; une View l'écoute par
   `get adapters()`. Un appui non déclaré n'est pas admis par le document : il reste un fait de la
   part où il survient. L'annulation de l'action par défaut est déclarée, comme pour une View (D20).

4. **Le plein écran est hors de la strate 3b.** Le document livre le titre, les métadonnées et les
   attributs de l'élément racine (dont `lang`). Le plein écran reviendra avec l'activation de
   l'utilisateur (fiche, rubrique 30).

5. **Projections applicatives du document.** Le titre « (3) Mon panier » se projette depuis un Event
   du domaine (A4.d, B.5) : une sous-classe de `DocumentAdapter` redéfinit le point d'extension
   protégé `projections`, qui déclare les Channels écoutés et interrogés et ce que chaque Event
   projette. Les dépendances du document en sont dérivées : la sous-classe ne redéfinit ni
   `describe` ni `dependencies` (B.4, ADR-36).

6. **Coordination entre racines d'un même hôte** (B.2, B.3). À son démarrage, une Application
   réserve auprès de la fenêtre les catégories à instance unique (document, historique) et les
   périmètres de ses stockages ; une seconde racine qui réserve la même catégorie, ou un périmètre
   qui en prolonge un autre, est refusée avant tout effet. `stop()` libère ses réservations.

## Alternatives rejetées

- **Event initial du stockage écouté par la Feature** — le panier serait vide pendant un
  traitement, et l'interface pourrait l'afficher vide.
- **Chaînes brutes** — chaque application réécrirait la sérialisation, et les Queries ne diraient
  rien du type des valeurs.
- **Raccourcis déclarés par les Views** — un raccourci global n'appartient à aucune part (D10) ; le
  déclarer dans une View lui donnerait un admetteur qui peut disparaître.
- **Plein écran en 3b** — il exige une activation de l'utilisateur et une permission, hors du
  périmètre « premier jour » de l'ADR-31.

## Conséquences

- `TValidFeatureDependencies` : `dependsOn` accepte les Features de `queries` et les adaptateurs de
  `adapters.queries`. L'Application ne refuse plus un adaptateur du domaine dans `dependsOn`.
- `@bonsai/host` gagne `LocalStorageAdapter`, `SessionStorageAdapter`, `LifecycleAdapter` et
  `DocumentAdapter`. Une notification peut déclarer `admits(event)` : un événement qu'elle refuse
  n'est pas un fait de sa source (un appui non déclaré).
- Limite connue : la Query `get` d'un stockage rend l'union des types de valeurs de ses entrées, la
  clé demandée ne restreignant pas le type du résultat.

# ADR-44 — Capture des valeurs d'un contrôle de formulaire

| Champ | Valeur |
| --- | --- |
| **Statut** | 🟢 Accepted |
| **Invariants impactés** | I39 |
| **Livré** | ✅ avant la v1 — `view.form-capture.test.ts`, `host.effects.test.ts`, `view-contract.ui-events.types.test.ts` |
| **Complète** | [ADR-23](ADR-23-listes-projection.md) (capture de `data`), [ADR-25](ADR-25-formulaires.md) (formulaires) |
| **Théorie** | C.5 (valeurs capturées au point de transmission), A3.d (un fait est une donnée) |

## Contexte

En alignant la documentation avant la release, une lacune bloquante est apparue : une View ne pouvait
pas lire ce que l'utilisateur saisit. Un fait ne portait que `type`, `ui` et les attributs `data-*`
capturés (ADR-23) ; `TProjectionRead` (`getUI(clé).value()`), prévu en strate 1c, n'a jamais été
livré ; l'ADR-23 renvoyait la capture d'une saisie « aux formulaires (strate 2) ». Aucun formulaire
réel n'était donc possible.

## Décision

1. **Capture déclarée par clé.** `ui<TElement>()(events, { capture })` nomme les valeurs du contrôle
   que portent les faits de la clé. `TCaptureFor<TElement>` borne les noms : `value` pour un input,
   un textarea ou un select, `checked` pour un input ; aucun pour un autre élément.

2. **Lue au préambule, sur l'élément de la clé.** Le noyau lit chaque valeur à l'admission, sur
   l'élément que désigne la clé (et non sur la cible de l'événement), comme il lit `data` (C.5).
   `value` est une chaîne (vide pour un élément sans valeur), `checked` un booléen. Le fait les porte
   à côté de `ui`, détachés de l'hôte : le handler ne relit jamais le DOM (I39).

3. **Typée dans le fait.** `TFact<TData, TCapture>` porte `value: string` si la clé capture
   `value`, `checked: boolean` si elle capture `checked`, et rien sinon. Le handler requis
   `on{Clé}{Événement}` reçoit ce type.

4. **Refus à la description.** Un nom hors `value`/`checked` (`INVALID_CAPTURE`) et une capture sur
   une clé sans événement (`DATA_WITHOUT_EVENT`) sont refusés, pour le code non typé.

5. **`TProjectionRead` abandonné.** La lecture de l'hôte dans un handler contredirait I39 et C.5 :
   ce que la View sait d'un fait lui vient de la capture.

## Alternatives rejetées

- **Capture automatique** de `value` et `checked` pour tout fait sur un contrôle : implicite, coûteuse
  pour chaque clic, et sans type précis pour le handler.
- **Lecture du DOM** (`TProjectionRead`) : un handler relirait l'hôte, ce que C.5 et I39 excluent.
- **`files`** d'un input de fichier : une liste de `File` n'est pas une valeur détachable sans copie ;
  hors v1.

## Conséquences

- `TCaptureFor`, `ExtractCapture` exportés par `@bonsai/view` ; `TCapturedValue` et
  `TDomAdmission.values` par `@bonsai/kernel`.
- Nouveau code `INVALID_CAPTURE` au catalogue des erreurs.
- Le builder `ui()` n'infère plus `data` ni `capture` depuis un type contextuel (`satisfies
  TUIContract`) : sans option, une entrée ne capture rien.
- Le guide des formulaires et l'ADR-25 s'appuient sur `localState` (ADR-17) et sur cette capture.

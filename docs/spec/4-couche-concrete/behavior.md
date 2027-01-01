# Behavior — Plugin UI réutilisable et aveugle

> 🟢 **Statuts relus contre la théorie V0.9.5 et le registre pour la release (29 décembre 2026).** En cas d'écart, la [théorie](../../theorie.md) prévaut.

> **Partie du code d'une View, sans statut de composant : déclarations propres, admission unique et état imputé à la View**

[← Retour couche concrète](README.md) | [← View](view.md) | [→ Foundation](foundation.md)

---

| Champ | Valeur |
| --- | --- |
| **Nature** | Partie réutilisable du code d'une View, **pas un composant** |
| **Couche** | Interface utilisateur, par imputation à la View |
| **Statut** | ✅ Livré en strate 2b dans `@bonsai/view` (ADR-21) ; API du §2.0 |
| **Référence normative** | [Théorie](../../theorie.md), §2.5, C.2–C.6, D10, D11, D13, D16, D18 et §16.5–§16.7 |
| **Décisions** | [ADR-21](../../adr/ADR-21-behavior-reutilisation.md), [ADR-14](../../adr/ADR-14-contrats-types.md), [ADR-15](../../adr/ADR-15-evenements-ui.md), [ADR-17](../../adr/ADR-17-local-state.md), [ADR-25](../../adr/ADR-25-formulaires.md) |

> ## ✅ Périmètre d'implémentation
>
> **Strate 2b, livrée.** L'API du §2.0 (`Behavior<TContract>`, `TBehaviorContract`, `TBehaviorCallbacks`, `get behaviors()`, `with()`) est livrée ; la classe vit dans `@bonsai/view` ([`packages/view/src/behavior/`](../../../packages/view/src/behavior/behavior.class.ts)), pas dans un package propre : le Behavior n'est pas un composant (ADR-28 ne s'applique pas) et ses types sont ceux de la View.
>
> [La View livrée](../../../packages/view/src/view.class.ts) est passive : ni hook de cycle de vie. Le noyau la crée et la détruit sur décision de son [Composer](../../../packages/composer/src/composer.class.ts), avec ses sources DOM et ses abonnements ; ses Behaviors s'inscrivent dans ce cycle, inclus dans l'unité de la View.

---

## Table des matières

1. [Contrat](#1-contrat)
2. [Déclarations](#2-déclarations) — dont [l'API](#20-api)
3. [Cycle de vie](#3-cycle-de-vie)
4. [Exemples](#4-exemples)

---

## 1. Contrat

Un Behavior est une **partie réutilisable du code d'une View**, aveugle à celle-ci. Il n'est ni un composant enfant, ni une seconde autorité sur le DOM. Selon la règle d'imputation (§2.5), ce qu'il exécute est exécuté par la View qui le déclare.

| Sujet | Obligation normative |
| --- | --- |
| Existence et structure | Aucune existence, identité, part ou Channel propres ; pas de parent ni d'enfants au sens du modèle |
| État | État de présentation permis, mais partie de l'état local confiné de la View ; pas d'état métier faisant autorité |
| Aveuglement | Le **code** du Behavior ne désigne ni la View qui le déclare ni les clés de celle-ci ; aucune lecture implicite via référence, callback ou fermeture capturée |
| Clés UI | Noms disjoints de ceux de la View **et de chacun des autres Behaviors** déclarés par elle ; des noms différents peuvent désigner le même élément |
| Périmètre | Ses clés désignent seulement des éléments de la part de la View ; aucune capture, lecture ou production hors de cette part ou dans le contenu attribué à ses Composers |
| Effets de présentation | N1 et îlots N2 sur ses clés déclarées, dans les limites de la View ; pas de remplacement du template principal, de la part ou de composition N3 autonomes |
| Communication | Dépendances déclarées agrégées à celles de la View ; les messages sont adressés par cette dernière, aucun `emit()` ni Channel Behavior |
| Command | Restrictions D18 inchangées ; réutilisation et partage d'un élément ne créent aucune permission supplémentaire |

« Aveugle » ne signifie pas seulement l'absence d'une propriété `view` publique. Injecter une fonction qui lit l'état de la View ou appelle ses méthodes contournerait la séparation. Les paramètres éventuels doivent rester des valeurs capturées ou du code de calcul indépendant, sans référence cachée vers un autre composant ou ses ressources.

Les disjonctions de **noms** ne créent pas des parts DOM distinctes : View et Behaviors peuvent réagir au même élément parce qu'il n'y a qu'un composant propriétaire et qu'un admetteur. Inversement, des clés distinctes ne donnent aucun droit sur le contenu d'un slot attribué à un Composer enfant.

---

## 2. Déclarations

Les déclarations d'un Behavior font partie du contrat agrégé de sa View. Elles doivent être connues avant le démarrage selon D16, y compris pour les classes de Views instanciées plus tard. Cela ne prétend pas résoudre à l'avance toutes les instances et tous les éléments physiques.

### 2.0 API

> ✅ **Livrée en strate 2b** ([ADR-21](../../adr/ADR-21-behavior-reutilisation.md)). Le Behavior reprend la forme modulaire de la View ([View §2](view.md#2-déclarations)) ; `trigger`, `query`, `local` et `updateLocal` passent par le **contexte du handler**, comme pour la View ([View §3](view.md#3-handlers-et-contextes), [annexe B](view.md#annexe-b--localstate)).

```typescript
// ─── Déclaration du Behavior : même forme modulaire qu'une View ─────────────
const trackingFeatures = {
  analytics: { feature: AnalyticsFeature, listens: [] as const,
               triggers: ["trackInteraction"] as const, queries: [] as const },
} satisfies TFeatureContract;
type TTrackingFeatures = typeof trackingFeatures;

const trackingUi = {
  tracked: ui<HTMLElement>()(["click"]),          // clé propre au Behavior
} satisfies TUIContract;
type TTrackingUi = typeof trackingUi;

const trackingElements = { tracked: "[data-track]" } satisfies TUIElements<TTrackingUi>;

type TTrackingContract = TBehaviorContract<
  TTrackingFeatures, TTrackingUi,
  { category: string },                           // paramètres : valeurs seulement
  { clicks: number }                              // état local, partie de celui de la View
>;

class TrackingBehavior
  extends Behavior<TTrackingContract>
  implements TBehaviorCallbacks<TTrackingContract>
{
  get features()   { return trackingFeatures; }
  get uiEvents()   { return trackingUi; }
  get uiElements() { return trackingElements; }
  get localState() { return { clicks: 0 }; }       // sa partie de l'état local de la View

  // Fait de l'hôte admis par la View : le contexte offre trigger, query, local et updateLocal (D18)
  onTrackedClick(_fact: TFact, context: TFactContext<TTrackingContract>): void {
    context.updateLocal(draft => { draft.clicks += 1; });
    context.trigger("analytics:trackInteraction",
      { category: this.params.category, clicks: context.local.clicks });
  }

  // N1, en fin de traitement, une fois si `clicks` a changé
  onLocalClicksUpdated({ actual }: TLocalUpdate<number>, _context: TLocalContext<TTrackingContract>): void {
    this.getUI("tracked").attribute("data-clicks", String(actual));
  }
}

// ─── Côté View : déclaration, paramètres par valeur ──────────────────────────
class CartView extends View<TCartViewContract> implements TViewCallbacks<TCartViewContract> {
  get behaviors() { return [TooltipBehavior, TrackingBehavior.with({ category: "cart" })] as const; }
  // …
}
```

| Règle | Ce que l'API garantit |
| --- | --- |
| Forme | `TBehaviorContract<TFeatures, TUI, TParams, TLocal, TAdapters>`, mêmes champs que `TViewContract` ; `Behavior<TContract>` déclare `features`, `adapters` (facultatif, ADR-36), `uiEvents`, `uiElements`, `localState`, `templates` (îlots sur ses clés). Il n'a ni `markup`, ni `composers`, ni `behaviors` : ces getters n'existent pas sur la classe. |
| D13, aveugle | `Behavior<TContract>` n'a ni propriété `view` ni accès aux clés, à l'état ou à `getUI()` de la View ; son générique ne connaît pas la View. Son `getUI` ne porte que sur ses clés. |
| D13, clés disjointes | Les clés UI de la View, de ses slots et de chaque Behavior sont disjointes : contrôlé quand la View est décrite (`BEHAVIOR_KEY_COLLISION`) ; à la compilation seulement si le contrôle reste lisible. Des clés de noms différents peuvent viser le même élément. |
| Une occurrence | Deux occurrences du même Behavior dans une View sont refusées (`DUPLICATE_BEHAVIOR`) : deux configurations s'écrivent par deux sous-classes. |
| D16 | Handlers dérivés du contrat par `TBehaviorCallbacks<TContract, typeof templates>` : un par fait déclaré et par Event écouté, sauf un Event cité dans le `on` d'un de ses bindings (I82 amendé) ; à l'exécution, `MISSING_HANDLER` nomme le Behavior. |
| D18 | Un handler de fait reçoit `TFactContext` (`trigger`, `query`, et `local`/`updateLocal` s'il a un état) ; un handler d'Event reçoit `TEventContext` (sans `trigger`) ; un callback `onLocal{Key}Updated` reçoit `TLocalContext` (lecture seule). La continuation autorisée et le monde fermé restent vérifiés à l'exécution (C.4). |
| Imputation, A5.d | La View admet chaque fait une seule fois ; elle réagit d'abord, puis ses Behaviors dans l'ordre du tuple `behaviors`, pendant le même traitement. |
| A3.d, C.5 | `with()` n'accepte que des valeurs sérialisables, capturées et gelées à la description : ni fonction, ni élément, ni référence. Le Behavior les lit par `this.params`. Un Behavior sans paramètres se déclare par sa classe. |
| État local | Vocabulaire de la View (ADR-17) : `localState`, `context.local`, `context.updateLocal(recipe)`, `onLocal{Key}Updated`, bindings `local` (`bindLocal`). Le Behavior ne voit que sa partie ; la View ne voit pas la sienne. |

Aucun hook de cycle de vie n'est offert au Behavior : son initialisation est l'évaluation de `localState`, dans l'unité de la View (§3).

### 2.1 Clés UI propres (I43)

La description de la View refuse tout nom commun entre ses clés UI, ses clés de slots et les clés d'un Behavior, ou entre deux Behaviors de cette View (D13) : `BEHAVIOR_KEY_COLLISION`. Deux occurrences d'un même Behavior sont refusées (`DUPLICATE_BEHAVIOR`). Une View qui a besoin de deux configurations déclare deux Behaviors distincts. Les noms des clés d'**état** ne sont pas concernés : chaque partie d'état est cloisonnée (§2.5).

Les sélecteurs sont résolus **sous contrôle de la part** de la View, et pas seulement sous un ancêtre DOM : le contenu de ses slots en est soustrait. L'élément du slot reste à la View, contrairement à ce contenu. Un simple `querySelector()` descendant n'établit pas à lui seul l'autorité requise.

Deux clés de noms différents peuvent désigner le même élément, notamment pour partager un clic entre présentation et tracking. Le contrôle porte donc sur les noms et le périmètre, pas sur une interdiction de toute coïncidence d'éléments. Le fait est alors admis une fois ; chaque réaction le reçoit avec **sa propre clé** dans `fact.ui`. `cancelDefault` et la capture des `data` se déclarent par clé, dans les `uiEvents` de chaque partie.

### 2.2 Handlers auto-découverts

Les traitements sont dérivés des messages et faits déclarés (D16), pas enregistrés librement à l'exécution. Ils suivent les conventions de la View : `on{Clé}{ÉvénementDOM}` pour un fait de la part, `on{Ns}{Event}Event` pour un Event reçu (§2.0).

Une occurrence de fait dans la part est **admise une fois, par la View**, même si ses propres réactions et celles de plusieurs Behaviors sont concernées. Le préambule capture la notification et ses valeurs sans mutation applicative ; les réactions ont lieu pendant **le même traitement du même message local**, dans la **même unité de validation** et le même contexte causal qualifié. La propagation entre écouteurs ne constitue pas de nouvelles occurrences (C.4, D10).

Les réactions s'exécutent dans un ordre fixe : celle de la View d'abord, puis celles des Behaviors dans l'ordre du tuple `behaviors`. **Après toutes les réactions** du traitement viennent les callbacks `onLocal{Key}Updated`, partie par partie dans le même ordre, puis une passe unique sur les bindings concernés (ceux de la View, puis ceux de chaque Behavior) : la « fin de handler » de l'annexe B de la View est la fin du traitement. Aucun ordre fondé sur la propagation DOM, la découverte fortuite des méthodes ou des admissions distinctes n'est acceptable. Les messages différés suivent ensuite l'ordre de production D8 ; les Queries suivent le contrat synchrone G5.

### 2.3 Channels propres

Ce titre conserve le repère historique : **« propres » qualifie les dépendances déclarées, jamais la propriété d'un Channel**. Un Behavior n'a ni identité ni Channel. Les écoutes, Queries et Commands nécessaires à son code appartiennent au contrat de la View et sont exécutées par elle. Il n'est ni adressable ni une source d'Events autonome.

La description de la View réunit les dépendances déclarées par ses Behaviors aux siennes ; elle s'abonne une fois par Event déclaré et délivre l'Event à ses réactions dans l'ordre du §2.2. Les contrats restent séparés : le type de la View ne contient pas ceux de ses Behaviors. Cette agrégation doit préserver l'imputation à la View, l'ordre des réactions et les réservations par occurrence d'abonnement (C.6), sans transformer plusieurs fragments de code en composants indépendants.

| Déclencheur de la réaction imputée à la View | Droit de Command selon D18 |
| --- | --- |
| Fait admis dont l'indépendance est établie par le protocole de source | Permis dans les limites des déclarations et de l'autorité de la View |
| Continuation corrélée d'une réaction déjà autorisée à commander | Permission conservée, non créée par le Behavior |
| Event reçu, relais local de cet Event, résultat extérieur corrélé à cet Event | Aucun droit de Command, même après une Query |
| Observation à antécédent inconnu | Aucun droit de Command ; état local et projection possibles dans leurs autres limites |
| Retour d'une Query | Pas un déclencheur autonome ; conserve chez l'auteur la permission préexistante, sans l'accorder au traitement de Query, toujours en lecture seule |

Un clic n'est pas autorisé à commander par son seul nom, sa proximité temporelle ou `isTrusted` : la qualification dépend du protocole de source (C.4). Pour les saisies dans la part, c'est le protocole du monde fermé : une saisie qu'aucune opération instrumentée en cours n'a pu produire est indépendante ([View §5](view.md#5-faits-de-lhôte)). Un Behavior qui appelle directement `click()` ou `dispatchEvent()` viole G8. Les réactions d'un Behavior ne fabriquent ni origine indépendante ni nouveau contexte pour contourner D18 ou D9.

### 2.4 Templates en îlots (N2)

Un îlot de présentation peut être préparé sur une clé déclarée, dans la portion restant à la View. Un Behavior ne remplace pas le template principal et n'attribue aucune part à un Composer. Foundation et View ne sont parents que de Composers (D11) ; le Behavior agit seulement par imputation, sans rôle de composition autonome.

Le code ne capture ni ne produit rien hors de la part ou dans le contenu des slots : pas d'écoute de fenêtre, de capture globale « click outside » ou de focus extérieur par contournement. Les sources de niveau document déclarées sont admises par l'adaptateur D7/D10 ; le cas général du clic/focus extérieur reste ouvert dans la théorie (§18.30). Une infobulle ou modale hors de la part doit relever d'une composition appropriée, pas d'une insertion libre dans `body`.

Une zone couverte par un template n'est écrite que par lui (I41) : un Behavior ne projette ni ne lie de template sur une clé couverte par un template de la View, et inversement. Une View en mode B (`templates.root`) couvre toute sa part : ses Behaviors réagissent (faits, Commands, état local), mais ne projettent pas.

Une écriture N2 ne peut supprimer un slot dont le Composer existe encore. La View doit d'abord faire prendre fin ce Composer selon la cascade et récupérer son contenu. Les effets de projection sont préparés pendant le traitement et appliqués après validation ; aucun rollback DOM ou succès atomique n'en découle.

### 2.5 localState

L'état utilisé par un Behavior est **une partie de l'état local de la View**. Le Behavior n'en est pas un propriétaire distinct. Cet état est initialisé dans l'unité autorisée de la View, modifié seulement pendant ses traitements, et soumis au même rollback interne. Il peut évoluer en réaction à un Event sans autoriser pour autant une Command.

L'état reste confiné : aucun autre composant ne le lit, ne le modifie ou ne le demande ; il n'est pas diffusé. Une valeur figée peut entrer dans une Command autorisée par D18, sans alias mutable (C.5). Un brouillon ou une validation de saisie n'est pas une certification de l'état métier du domaine. Il prend fin avec la View, pas lors d'un « détachement Behavior » indépendant.

Le Behavior emploie le vocabulaire de la View ([View, annexe B](view.md#annexe-b--localstate)) : `get localState()` donne sa partie initiale, `context.local` la lit, `context.updateLocal(recipe)` la modifie, `onLocal{Key}Updated` et les bindings `local` y réagissent. L'état reste une structure unique possédée par la View (journal, rollback, fin de vie), mais **chaque code ne voit que sa partie** : `context.local` désigne dans un handler de Behavior la partie de ce Behavior, dans un handler de la View celle de la View. Aucune partie ne lit ni ne modifie une autre ; leurs noms de clés n'ont pas à être disjoints.

---

## 3. Cycle de vie

Un Behavior ne naît ni ne meurt comme composant. Sa contribution est initialisée avec la View ; tout état et toute réaction sont imputés à celle-ci. Il n'a pas de part à restituer, d'occurrence de vie séparée ni de cascade autonome.

| Moment | Obligation cible |
| --- | --- |
| Préparation de la View | Agréger les déclarations, vérifier les noms et les périmètres, fixer l'ordre déclaré ; aucune mutation pendant le préambule d'admission |
| Initialisation autorisée | Initialiser l'état et les réactions dans l'unité de la View ; si elle est créée pendant un traitement, cette initialisation entre dans l'unité de son créateur (§2.5) |
| Traitement d'un fait admis | Une admission View, un message local, réactions ordonnées dans le même traitement et contexte qualifié ; validation commune, effets seulement préparés |
| Échec de cette unité | Rollback interne commun, y compris créations/destructions structurelles et différés ; aucune garantie de restauration d'effets hôte déjà appliqués |
| Destruction provisoire de la View | Notifications capturées en attente de l'issue ; annulation : même occurrence de vie et mêmes réservations ; validation : abandon |
| Fin logique de la View | Cascade de ses descendants de bas en haut, restitutions aux propriétaires encore vivants ; aucun hook ou traitement applicatif Behavior pendant la cascade |
| Après validation | Nettoyage physique des ressources instrumentées ; callbacks tardifs filtrés avant admission et délivrance vers l'occurrence de la View |

Un callback destiné à cette View ne peut être repris par une nouvelle View au même emplacement. Un abonnement recréé n'hérite pas des Events réservés au précédent : $S \ne S'$ (C.2, C.6). Les résultats instrumentés reviennent à la View encore vivante, non à un Behavior destinataire autonome. Les échecs de nettoyage après sa fin peuvent être tracés techniquement, sans réaction applicative d'un destinataire détruit.

Il n'existe aujourd'hui ni `Behavior.onAttach()` ni `Behavior.onDetach()`. Ces noms figurant dans l'ancienne cible ne sont pas des signatures garanties ; surtout, un hook de nettoyage applicatif pendant la cascade serait incompatible avec §2.5. Le [cycle de vie commun](../2-architecture/lifecycle.md) distingue les hooks View/Foundation effectivement présents et les mécanismes encore à concevoir.

### 3.1 Behavior, paramètres de View ou héritage ? (ADR-21)

| Question | Orientation de conception, non promesse d'API |
| --- | --- |
| Sert de base de composition ? | View avec Composers enfants, pas Behavior composant |
| Même View dans un autre contexte ? | Même View, autres `params` donnés par le Composer (ADR-18) |
| Capacité orthogonale à réutiliser dans des Views sans rapport ? | Code Behavior aveugle, déclarations agrégées et imputation à chaque View |
| Modifie le template principal ? | Responsabilité View ; l'héritage n'est pas un moyen d'élargir l'autorité |
| Nécessite des dépendances Channel déclarées ? | Possible dans le code Behavior, mais communications et abonnements restent ceux de la View ; pas de « Channels propres » au sens de propriété |
| Nécessite sa propre existence ou une part indépendante ? | Ce n'est pas un Behavior ; revoir la décomposition par Composer et View |

---

## 4. Exemples

Les cas suivants fixent des responsabilités ; l'API qui les exprime est celle du §2.0, dont l'exemple reprend le cas 4.1. Les ancres historiques sont conservées pour les références entrantes.

### 4.1 TrackingBehavior — handlers auto-découverts, pas d'altération DOM

Un fragment de tracking déclare ses propres noms de clés et ses dépendances de communication. Sa clé peut viser le même bouton qu'une clé de la View ou d'un autre Behavior si leurs noms sont disjoints. Un clic sur ce bouton produit une seule admission par la View ; les réactions de présentation et de tracking suivent l'ordre déclaré dans le même traitement.

Une Command de tracking n'est possible que si le déclencheur satisfait D18. Un changement de présentation déclenché par un Event du domaine n'autorise pas une Command de tracking par relais. Le fragment ne lit ni état privé, ni clés, ni méthodes de la View ; les valeurs utiles viennent de ses déclarations et de la capture autorisée du fait.

### 4.2 ScrollBehavior — localState et projection N1

Le défilement visé est celui d'un élément déclaré dans la part de la View, hors contenu de slot attribué, jamais une écoute directe de `window`. Position et indicateurs de présentation appartiennent à l'état local de la View. Le traitement peut les actualiser et préparer une projection sur les clés du fragment.

Une notification générale de défilement peut être qualifiée à antécédent inconnu par le protocole navigateur (C.4). Elle n'autorise alors aucune Command, notamment pour demander automatiquement la page suivante au domaine. Un mécanisme de chargement supplémentaire exige un déclencheur autorisé et un protocole causal explicite ; une minuterie ou une Query ne blanchit pas une causalité inconnue.

### 4.3 ContactFormBehavior — formulaire réutilisable (ADR-25, pattern C)

Le code réutilisable peut préparer saisie, erreurs de présentation et projection d'un formulaire dans la part. Le brouillon et les erreurs sont des portions de l'état local de la View ; les invariants métier restent vérifiés par le domaine dans son traitement de Command.

Une soumission admise avec indépendance établie, ou sa continuation autorisée, peut conduire la View à adresser une Command déclarée contenant des valeurs capturées et figées. Il n'y a pas d'appel fonctionnel « Behavior vers View » : le Behavior n'est pas un composant émetteur ; le code de soumission est imputé à la View. Une configuration réutilisable ne doit pas capturer une référence à celle-ci ou désigner ses clés pour appeler ses méthodes.

La forme de configuration d'une destination métier et l'assemblage déclaratif restent à concevoir. L'ancien exemple de callback fermant sur la View n'est donc pas conservé comme contrat. Un calcul de validation indépendant peut être réutilisé sans autorité métier ; la réussite effective de la soumission provient ensuite du domaine. L'Event de confirmation peut actualiser le rendu, pas déclencher une nouvelle Command.

### 4.4 Déclaration dans la View hôte

La View déclare les fragments réutilisables et leur ordre ; leurs noms de clés sont contrôlés ensemble, ainsi que ses propres clés. Les dépendances Channel et sources déclarées sont agrégées sans multiplier les admissions de faits. Le comportement ne dépend pas de l'ordre fortuit de branchement des listeners.

**API livrée (strate 2b) :** `get behaviors()`, `Behavior<TContract>`, `TBehaviorContract`, `TBehaviorCallbacks`, `with()` par valeurs, état local au vocabulaire de la View, contextes `TFactContext`, `TEventContext` et `TLocalContext` (§2.0). **Depuis :** l'exclusion du contenu des slots pour les sélecteurs (I40, ADR-41), par les chemins de la View. **Hors v1 :** un harnais de test autonome (helpers de test publics, [ROADMAP](../../ROADMAP.md)).

---

## Lecture suivante

→ [foundation.md](foundation.md) — ancrage configurable par racine
→ [View, annexe B](view.md#annexe-b--localstate) — état local de la View, dont le Behavior reprend le vocabulaire
→ [Cycle de vie](../2-architecture/lifecycle.md) — occurrences de vie, réservations, cascade et limites du livré
→ [ADR-25](../../adr/ADR-25-formulaires.md) — historique des patterns de formulaire, sans nouvelle API promise ici

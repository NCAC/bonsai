# Réflexion — animer des régions d'une page rendue par un autre serveur

> **Statut : premier étage tranché (1er janvier 2027).** Note d'analyse de
> l'[ADR-46](../adr/ADR-46-element-racine-de-la-view.md), accepté sous une autre forme que le §3 :
> voir le §6. Le second étage (§4) reste ouvert.

## 1. Le besoin

Une page est rendue côté serveur par une technologie quelconque (PHP/Drupal, Java, Python…). Bonsai
en anime certaines régions. Ses templates doivent **s'hydrater** sur ce HTML : la View ne le
réécrit pas, ses listes et ses zones dynamiques le reprennent tel qu'il est, puis le suivent.

## 2. Ce que fait le livré

| Étape | Comportement | Dépendance au serveur |
| --- | --- | --- |
| Trouver l'élément de la View | Le noyau cherche, parmi les **enfants directs du slot**, un élément `data-bonsai-part="<clé>"` libre (H1) ; sinon il crée un `<div data-bonsai-part>` et l'ajoute **à côté** du HTML existant | Le serveur doit écrire l'attribut, avec la clé que choisit le Composer |
| HTML statique | Sur une part adoptée, `markup` n'est pas écrit (H2) | aucune |
| Zones des templates | `setup()` localise les nœuds dynamiques **par parcours des frères** ; une branche `if` est bornée par des **commentaires** ; une structure différente lève `TEMPLATE_MISMATCH` | Le serveur doit reproduire **exactement** la structure du template compilé, commentaires compris |
| État du domaine | `serverState`, un JSON sous le namespace de chaque Feature (H5) | aucune : tout serveur sait produire du JSON |

Une page externe sans annotation obtient donc son contenu **en double**, et une page annotée ne
s'hydrate que si son HTML est une copie conforme du template Pug. L'attribut et la structure forment
un contrat implicite, que rien ne vérifie.

Le problème a **deux étages**, indépendants :

1. **Désigner l'élément de la View** dans le HTML existant ;
2. **Hydrater les zones** des templates à l'intérieur de cet élément.

## 3. Premier étage : `elementRoot`

### 3.1 La proposition

La View déclare l'élément qui la porte :

```typescript
get elementRoot(): string | null { return "div#header-view"; }  // null par défaut
get markup()                     { return `<nav class="ShopHeader-nav">…</nav>`; }
```

- `null` : comportement actuel (une part créée par le noyau, ou adoptée par `data-bonsai-part`).
- un sélecteur : **cet élément est la part de la View**. Trouvé, il est adopté et `markup` n'est pas
  écrit. Sinon, il est créé à partir du sélecteur, puis rempli par `markup`.

### 3.2 Face aux objections de l'ADR-19

L'ADR-19 a écarté `rootElement` sous trois formes. La proposition doit répondre à chacune.

| Objection de l'ADR-19 | Réponse possible |
| --- | --- |
| Une View qui déclare son emplacement entre en conflit avec le Composer, qui décide où elle va | `elementRoot` déclare la **forme** de l'élément, pas son emplacement : le Composer attribue toujours la part (slot, clé, ordre) |
| Un sélecteur résolu dans tout le document peut prendre l'élément d'un autre composant | Le sélecteur est résolu **dans le slot attribué**, jamais dans le document ; un élément déjà occupé est exclu (T7) |
| Une erreur stricte quand l'élément manque interdit le mode SPA | L'élément absent est **créé** à partir du sélecteur, donc le mode SPA et le rendu serveur par Bonsai restent possibles |

La troisième réponse impose une contrainte : le sélecteur doit être **constructible**, c'est-à-dire
réduit à un type, un `id`, des classes et des attributs (`nav.ShopHeader[data-role=main]`). Un
combinateur ou une pseudo-classe sera refusé à la description de la View.

### 3.3 Ce que cela apporte en plus

- **F19** est résolu : plus de `<div data-bonsai-part>` sans classe autour de chaque View. L'élément
  de la View est son Bloc ROCS, que le slot peut disposer.
- Le rendu serveur par Bonsai produit le même élément que le client attend, sans attribut propre au
  framework.
- La règle d'adoption se lit dans la View, et plus dans une convention d'attribut.

### 3.4 Points à trancher

1. **Plusieurs instances d'une même View dans un slot** (clés dynamiques `product:${id}`). Un même
   sélecteur trouve plusieurs candidats : faut-il les apparier par ordre, exiger un `id` construit
   depuis la clé, ou garder `data-bonsai-part` comme discriminant facultatif ?
2. **Identification interne.** Le noyau ne doit plus écrire `data-bonsai-part` sur un élément adopté :
   une écriture contredirait H4, qui exige zéro mutation à l'adoption (voir F15). Il garde la
   correspondance en mémoire.
3. **Pièce manquante en mode adopté seulement.** Créer l'élément convient au SPA. Une région qui ne
   doit jamais être créée côté client (contenu éditorial du CMS) pourrait préférer une erreur.
   Faut-il une seconde forme, ou laisser `markup` vide (`UI_ELEMENT_NOT_FOUND` à l'usage) ?
4. **Nom.** `elementRoot` (proposé) ; `rootElement` est l'ordre usuel en anglais, mais c'est le nom
   rejeté par l'ADR-19 ; `element` est plus court. `templates.root` désigne déjà toute la part : un
   nom en `root` peut prêter à confusion.

## 4. Second étage : hydrater les zones

`elementRoot` désigne l'élément, mais ne dit rien de la structure de ce qu'il contient. Pour
hydrater une liste ou une branche sur un HTML écrit par un autre serveur, quatre pistes :

| Piste | Principe | Qui maîtrise le HTML | Coût |
| --- | --- | --- | --- |
| **1. Contrat vérifié** | Le compilateur publie la structure attendue ; un outil vérifie une page (`curl … \| bonsai check-html`) dans la CI du serveur | le serveur, à l'identique du Pug | faible pour Bonsai, fragile pour le serveur |
| **2. Marqueurs** | `setup()` localise chaque nœud dynamique par un attribut, et non plus par sa position ; les branches sont marquées par attribut, pas par commentaire | le serveur, librement, en émettant les marqueurs | compilateur à revoir ; HTML un peu plus lourd |
| **3. Multi-cibles** | Pug compilé aussi en Twig, Blade, Jinja… | Bonsai, par génération | une sortie par langage ; les expressions JavaScript de Pug à traduire ou à restreindre |
| **4. Rendu délégué** | Le serveur demande le HTML d'une région à un service Node qui exécute l'Application | Bonsai | un processus Node en production |

La piste 1 sert de filet dans tous les cas. La piste 2 est cohérente avec `elementRoot` : le serveur
reste maître de son HTML, et Bonsai sait le reprendre. La piste 4 peut s'ajouter ensuite pour les
hébergements qui acceptent Node. La piste 3 est écartée, car son coût croît avec chaque langage.

## 5. Proposition de séquence

1. **ADR-46** : `elementRoot`, premier étage (§3), après arbitrage des points du §3.4.
2. **ADR suivant** : piste 2, marqueurs dans `setup()`, avec la piste 1 comme outil de vérification.
3. **Gate** : une page écrite à la main, comme le ferait un autre serveur, sans aucun code Bonsai
   côté serveur, hydratée sans mutation, listes comprises.

## 6. Arbitrages du 1er janvier 2027

Le §3 a été remplacé par la forme retenue dans l'ADR-46 :

- **Pas de getter `elementRoot`** : `root` devient une clé réservée du contrat UI, comme il l'est déjà
  dans `templates`. `uiElements.root` porte le sélecteur ; `root` sans sélecteur donne accès aux
  événements de l'élément de la View.
- **`markup` et `uiElements.root` sont exclusifs** : l'un est le HTML produit par Bonsai, l'autre le
  HTML produit ailleurs. Une View à `root` n'est jamais créée côté client, ce qui règle le point 3.
- **Point 1, N instances** : une même View peut bien être composée plusieurs fois dans un slot (les
  champs de même type du guide de style). Chaque entrée de composition porte son propre `root`, à côté
  de `params` ; l'élément doit satisfaire ce sélecteur et celui de la View.
- **Point 2** : aucun attribut écrit à l'adoption (H4).
- **Point 4** : sans objet, faute de getter à nommer.

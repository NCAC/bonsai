# Guide de Style de Code — Pipeline de Build

> **Conventions de codage pour le système de build et les outils internes du framework Bonsai**

---

| Champ | Valeur |
| --- | --- |
| **Périmètre** | Pipeline de build (`lib/build/`, `tools/`) |
| **Ne couvre pas** | Le framework applicatif (voir [FRAMEWORK-STYLE-GUIDE](FRAMEWORK-STYLE-GUIDE.md)) |
| **Statut** | 🟢 Active |
| **Créé le** | 2026-03-10 |
| **Mis à jour** | 2026-12-21 (fichiers nommés selon S4, découpage selon S3 et S7) |

> ## Périmètre
>
> Ce guide s'applique au code **interne du framework** : système de build, bundling,
> cache, orchestration Rollup, scripts npm, outils CLI — c'est-à-dire tout ce qui vit
> dans `lib/`, `tools/` et les fichiers de configuration racine.
>
> Pour les conventions applicatives du framework (Views, Features, Entities, Channels,
> DOM, API TypeScript publique), voir le [Framework Style Guide](FRAMEWORK-STYLE-GUIDE.md).

---

## Table des matières

1. [Introduction](#introduction)
2. [TypeScript](#typescript)
3. [Structure du projet](#structure-du-projet)
4. [Nommage](#nommage)
5. [Formatage](#formatage)
6. [Verbosité du code](#verbosité-du-code)
7. [Documentation](#documentation)
8. [Tests](#tests)
9. [Gestion des erreurs](#gestion-des-erreurs)
10. [Performance](#performance)
11. [Ressources](#ressources)

## Introduction

Ce document définit les conventions de codage et les bonnes pratiques à suivre pour le développement du framework Bonsai. Ces conventions sont conçues pour assurer la cohérence, la lisibilité et la maintenabilité du code à travers l'ensemble du projet.

## TypeScript

### Configuration

- Utiliser la configuration TypeScript stricte (`strict: true`) dans tous les fichiers `tsconfig.json` — ⚠️ **cible** : aucun `tsconfig` du dépôt ne l'active aujourd'hui (`lib/` compile pourtant sans erreur avec `--strict` ; `packages/` et `tests/` non, voir [ADR-14](../adr/ADR-14-contrats-types.md))
- Étendre `tsconfig.base.json` pour maintenir la cohérence entre les packages
- Spécifier explicitement les options TypeScript importantes:

  ```json
  {
    "compilerOptions": {
      "strict": true,
      "noImplicitAny": true,
      "strictNullChecks": true,
      "forceConsistentCasingInFileNames": true
    }
  }
  ```

### Types

- Préférer les types explicites aux types inférés pour les signatures de fonctions et les interfaces publiques
- Utiliser `type` pour les alias de types simples et `interface` pour les structures extensibles
- Éviter l'utilisation de `any`, préférer `unknown` si le type n'est pas connu à l'avance
- Utiliser les génériques pour créer des fonctions et des classes réutilisables avec différents types
- Préfixer les types avec `T` (ex: `TPackage`, `TFramework`)
- Préfixer les interface avec `I` (exemple `IProject`)

> **⚠️ Périmètre** : ces conventions s'appliquent au **code build** (`lib/`, `tools/`) qui utilise `interface` et le préfixe `I`.
> Le **code framework** (`core/`, `packages/`) suit les conventions de [RFC-0002 §3](../spec/6-transversal/conventions-typage.md) qui interdit `interface` au profit de `type` avec préfixe `T`.

- **Emplacement des définitions** : À l'exception des types ambiants, définir et exporter les types/interfaces à côté de leur implémentation, et non dans des fichiers centralisés de types

### Imports

- Utiliser les imports nommés pour une meilleure visibilité des dépendances
- Ne pas inclure l'extension de fichier dans les imports (compatible avec `tsx`)
- Organiser les imports dans l'ordre suivant:
  1. Bibliothèques standard (Node.js)
  2. Dépendances externes
  3. Modules internes du framework
  4. Imports relatifs locaux
- Utiliser les chemins d'alias (`@build/...`) pour les imports entre packages

### Règles supplémentaires sur les imports

- Les imports de bibliothèques standards Node.js doivent obligatoirement utiliser la "version longue" (ex : `import { join } from "node:path";` et non `import path from "path";`).
- Il est interdit d'utiliser les imports par défaut pour les modules Node.js standards : toujours préférer l'import nommé (ex : `import { join, basename } from "node:path";` et non `import path from "node:path";`).
- Cette règle s'applique aussi pour les autres modules qui exposent des exports nommés.
- **Tous les imports doivent être statiques et placés en haut du fichier. Les imports dynamiques (`await import(...)`) sont interdits, sauf cas exceptionnel documenté.**

### Nommage des imports par défaut

- Quand vous importez le défaut d'une bibliothèque externe et que vous avez le choix du nom, **préférez systématiquement un nom explicite et verbeux**.
- Exemple recommandé :

  ```ts
  import fileSystem from "fs-extra";
  // et non : import fs from "fs-extra";
  ```

- Cela améliore la lisibilité et évite les confusions avec les modules natifs Node.js ou d'autres utilitaires.

## Modules et imports (ESM)

- Le projet utilise **exclusivement** les modules ECMAScript (full ESM).
- Tous les imports doivent être placés en haut de chaque fichier, avant tout code d'exécution.
- **L'import dynamique (`import()` dans le code)** est interdit, sauf cas très exceptionnel documenté (ex : lazy loading dans un navigateur).
- Utiliser les imports nommés et les chemins d'alias (`@build/...`) pour la clarté et la maintenabilité.
- Ne pas inclure l'extension de fichier dans les imports (compatible avec `tsx`).
- Organiser les imports dans l'ordre suivant :
  1. Bibliothèques standard (Node.js)
  2. Dépendances externes
  3. Modules internes du framework
  4. Imports relatifs locaux

## Imports internes et chemins d'alias

- **N'utilisez jamais d'import relatif pour les modules internes du framework.**
- Utilisez toujours les chemins d'alias (`@build/...`, `@lib/...`, etc.) définis dans `tsconfig.json` pour tous les imports internes.
- Exemple :

  ```ts
  import { Logger } from "@build/monitoring/build.logger.class";
  // et non : import { Logger } from "../monitoring/build.logger.class";
  ```

- Cette règle est obligatoire pour garantir la maintenabilité, la clarté et la robustesse des imports dans tout le projet.

## Structure du projet

### Organisation des fichiers

- Les règles S2 à S7 du [guide de style du code](CODE-STYLE-GUIDE.md#3-organisation-des-fichiers) s'appliquent à `lib/` et `tools/` comme au framework : une responsabilité par fichier, 400 lignes au plus (SHOULD)
- Nom de fichier `unité.responsabilité[.catégorie].ts` (S4) ; le tiret sépare les mots d'un segment. L'unité de `lib/build/` est `build` (`build.orchestrator.class.ts`, `build.package-cache.class.ts`), celle d'un outil de `tools/` est son dossier (`pug-compiler.generate.ts`)
- Catégories : la liste fermée de S4 (`class`, `types`, `constants`, `errors`). Les interfaces et les types vont dans `.types.ts` ; un module de fonctions n'a pas de catégorie (`build.clean-dist.ts`, et non `build.clean-dist.ts`)
- Un script lancé en ligne de commande porte la responsabilité `cli` (`build.cli.ts`, `invariants.cli.ts`)

### Structure des répertoires

- `/core` - Méta-package barrel `@bonsai/core` (ré-exporte tout, ADR-28) — pas le framework lui-même
- `/packages` - Modules indépendants, un package par composant (implémentation réelle)
- `/lib` - Outils de build et utilitaires
- `/tools` - Scripts et outils de développement
- `/docs` - Documentation technique

## Nommage

### Général

- Noms descriptifs et explicites
- Éviter les abréviations sauf si elles sont largement connues (ex: HTML, DOM)
- Acronymes en majuscules si moins de 3 lettres (ex: `ID`, `IO`), sinon en PascalCase (ex: `HttpRequest`)

### Conventions spécifiques

- **Classes**: PascalCase (ex: `EventManager`)
- **Interfaces**: PascalCase avec préfixe `I` (ex: `IPackageJson`)
- **Types**: PascalCase avec préfixe `T` (ex: `TStoredPackage`)
- **Fonctions**: camelCase (ex: `getFrameworkPackages`)
- **Variables**: camelCase (ex: `buildOptions`)
- **Constantes**: UPPER_SNAKE_CASE (ex: `DEFAULT_TIMEOUT`)
- **Fichiers**: `unité.responsabilité[.catégorie].ts`, mots séparés par un tiret (S4, ex: `build.path-manager.class.ts`)
- **Dossiers**: kebab-case (ex: `pug-compiler`)

## Formatage

- Le code écrit à la main est mis en forme par dprint (`dprint.json`, `pnpm format`, vérifié par `pnpm format:check` en pre-commit et en CI) : règles S8 et S9 du [guide de style du code](CODE-STYLE-GUIDE.md#4-mise-en-forme)
- Prettier reste utilisé programmatiquement pour le code généré (ex: `gulp-prettier` dans les scripts de build ; `tools/pug-compiler` formate lui-même sa sortie)
- Indentation de 2 espaces, largeur de ligne 100, points-virgules, guillemets doubles, opérateur binaire en fin de ligne (appliqués par dprint)
- Au-delà de deux paramètres ou arguments, un par ligne (S9)
- Préférer les fonctions fléchées pour les fonctions anonymes
- Utiliser des accolades même pour les blocs à une seule instruction

## Verbosité du code

- Privilégier la clarté et la lisibilité à la concision
- Éviter les expressions trop complexes ou trop denses
- Décomposer les expressions complexes en variables intermédiaires explicites
- Utiliser des noms de variables descriptifs même pour les variables temporaires
- Ne pas hésiter à ajouter des commentaires explicatifs pour la logique métier
- Favoriser l'expressivité du code plutôt que l'optimisation prématurée

## Documentation

### JSDoc

- Documenter toutes les fonctions, classes et interfaces publiques avec JSDoc
- Inclure une description, les paramètres, le type de retour et les exceptions
- Exemple:

  ```typescript
  /**
   * Nettoie le dossier dist d'un package spécifique
   *
   * @param packagePath Chemin absolu vers le package
   * @returns Promise qui se résout quand le nettoyage est terminé
   * @throws Si le package n'existe pas ou si le nettoyage échoue
   */
  ```

### README

- Chaque package doit avoir son propre README.md (⚠️ aujourd'hui seuls `@bonsai/kernel` et `@bonsai/types` en ont un)
- Inclure une brève description, les fonctionnalités, l'installation et l'utilisation
- Fournir des exemples de code pour les API principales

### Commentaires

- Commenter le code complexe ou non évident
- Écrire les commentaires et la JSDoc en **anglais** ([ADR-34](../adr/ADR-34-documentation-francais.md)) ; les commentaires français existants de `lib/` sont traduits au fil de l'eau
- Privilégier le code auto-documenté (noms descriptifs) aux commentaires excessifs
- Utiliser des commentaires en ligne (`// ...`) pour des explications brèves
- Utiliser des commentaires de bloc (`/* ... */`) pour la documentation plus longue

## Tests

- Écrire des tests unitaires pour toutes les fonctionnalités principales
- ⏳ **Cible, non livré** : `lib/` n'a aujourd'hui aucun fichier de test et aucune dépendance Vitest n'est installée — **Vitest** est le runner visé pour `lib/`, distinct de Jest utilisé par le framework applicatif (`tests/`, voir [TESTING.md](TESTING.md)). Ne pas confondre les deux périmètres — [TESTING.md](TESTING.md) documente le choix de Jest pour le framework, pas la stratégie de test de `lib/`
- Suivre la convention de nommage: `[nom-du-fichier].test.ts`
- Organiser les tests en blocs `describe` et `it`
- Tester les cas nominaux et les cas d'erreur
- Utiliser `vi.fn()` / `vi.spyOn()` pour les mocks (API Vitest, pas Jest)

## Gestion des erreurs

- Utiliser des types d'erreur spécifiques plutôt que l'`Error` générique
- Logger les erreurs avec des messages informatifs
- Capturer et gérer les erreurs au niveau approprié
- Éviter de supprimer silencieusement les erreurs

## Performance

- Éviter les calculs inutiles dans les boucles
- Minimiser les allocations de mémoire pour les opérations fréquentes
- Utiliser des structures de données appropriées pour chaque cas d'usage
- Optimiser la génération des fichiers de définition TypeScript (.d.ts)
- Surveiller l'utilisation de la mémoire pendant les builds

## Style de gestion des fichiers

- **Utilisez `fs-extra` au lieu de `node:fs`** :
  - Préférez toujours la librairie [`fs-extra`](https://github.com/jprichardson/node-fs-extra) pour toutes les opérations sur le système de fichiers.
  - `fs-extra` est plus moderne, propose une API compatible avec `fs` mais enrichie, et intègre nativement les promesses pour toutes ses méthodes.
  - Exemple :

    ```ts
    import fileSystem from "fs-extra";
    // et non : import { promises as fs } from 'node:fs';
    ```

  - **Note** : conformément à la convention de nommage verbeux (§ Imports par défaut), le nom `fileSystem` est préféré à `fs`. ⚠️ Écart : `lib/build/core/build.file-cache.class.ts` et `lib/adr-tested-status.cli.ts` utilisent encore `node:fs`.
  - Cela simplifie le code, améliore la compatibilité et réduit les erreurs potentielles.

### Pattern Singleton pour les services

- Pour tout composant de type « service » (analogue aux services Drupal/Symfony), il est obligatoire d’utiliser le pattern singleton suivant :
  - Le constructeur doit être `private`.
  - Une méthode statique `me()` doit retourner l’unique instance du service.
  - Exemple :

    ```ts
    export class MyService {
      private static instance: MyService;
      private constructor(/* dépendances */) {
        /* ... */
      }
      static me(): MyService {
        if (!MyService.instance) {
          MyService.instance = new MyService(/* ... */);
        }
        return MyService.instance;
      }
    }
    ```

- Ce pattern permet d’injecter d’autres services dans le constructeur privé et garantit l’unicité de l’instance dans tout le projet.
- Voir les exemples dans `/bonsai/lib/build/initializing/build.options.class.ts` et `/bonsai/lib/build/initializing/build.components-registry.class.ts`.

## Ressources

- [TypeScript Documentation](https://www.typescriptlang.org/docs/)
- [Google JavaScript Style Guide](https://google.github.io/styleguide/jsguide.html)
- [Clean Code by Robert C. Martin](https://gist.github.com/wojteklu/73c6914cc446146b8b533c0988cf8d29)

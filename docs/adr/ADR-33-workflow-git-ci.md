# ADR-33 — Workflow git, SemVer, hooks et CI

| Champ | Valeur |
| --- | --- |
| **Statut** | 🟢 Accepted |
| **Livré** | ✅ branches, hooks, CI · ✅ numérotation recalée au jalon `v0.2.0` (le jalon strate 0 avait été tagué `v0.1.0-strate-0`) · ✅ jalon `v1.0.0-rc.1` (29 décembre 2026) · `package.json` du workspace alignés sur le tag · ⚠️ gate de régression limitée à 6 fichiers unitaires (noyau `kernel/root`, Entity, Feature, View, Composer, Foundation — pas Application) |
| **Spec** | [CONTRIBUTING.md](../../CONTRIBUTING.md) · [CHANGELOG.md](../../CHANGELOG.md) |

## Contexte

Un framework se livre par jalons (fins de strate), pas en flux continu. Un
seul mainteneur, pas de registre npm ni de consommateur externe : le processus
doit protéger `main` sans cérémonie, et attraper une régression avant qu'elle
atteigne la branche d'intégration.

## Décision

**Git Flow adapté, sans `release/*` ni `hotfix/*` avant la v1** :
`feature/*` → PR vers **`develop`** (intégration) → merge vers **`main`** aux
jalons seulement. `main` ne porte que des états validés et tagués.

**SemVer `0.x.y` avant la v1** : **MINOR = fin de strate** (`0.2.0` strate 0,
`0.3.0` strate 1, `0.4.0` strate 2), PATCH = correction intra-strate, `1.0.0` =
API publique stable. *Écart assumé* : les strates 1 à 3 ont été livrées sur
`develop` sans jalon intermédiaire ; le jalon suivant `0.2.0` est
`1.0.0-rc.1`, release candidate de la v1 complète. Elle devient `1.0.0` une fois
l'API éprouvée ; un changement cassant d'ici là passe par `1.0.0-rc.N`. Historique dans `CHANGELOG.md` (Keep a Changelog).

**Messages de commit Conventional Commits** : `type(scope)?: description`.

**Vérification à deux niveaux** :

| Niveau | Quand | Quoi | Bloquant |
| --- | --- | --- | --- |
| Hooks Husky | `commit` | `tsc --noEmit` (`lib/`) + `tsc:check:tests` (`packages/` + `tests/`) + `invariants:check` + `test:regression` (< 30 s) + format du message | local (`--no-verify` possible) |
| | `push` | suite complète | local |
| CI GitHub Actions | push `feature/**` et `fix/**`, PR vers `develop` | `tsc --noEmit` (`lib/`) + `tsc:check:tests` + `test:ci` (couverture) + `invariants:check` | oui, via protection de branche |

**Gate de non-régression cumulative** : un fichier `strate-N.regression.test.ts`
qui importe explicitement les suites validées ; chaque PR y ajoute les siennes,
avec son numéro.

## Alternatives rejetées

- **Git Flow complet** (`release/*`, `hotfix/*`) — résout des problèmes qui n'existent pas avant la v1.
- **GitHub Flow / trunk-based** — `main` reçoit du travail en cours ; il faut des jalons, pas du flux.
- **Version codée par strate (`0.<strate>.<patch>`)** ou **labels `alpha.N`** — conventions ambiguës ou verbeuses.
- **Suite complète en pre-commit** — trop lent, donc contourné.
- **Jest `projects` ou tags `@regression`** pour la gate — perdent la trace par PR ou demandent un runner maison.

## Conséquences

- `main` est la seule source contractuelle des artefacts (ADR-30).
- Passer en post-v1 ajoutera `release/*` et `hotfix/*` sans changer de modèle.
- Chaque jalon aligne les `package.json` du workspace sur son tag et date sa section du `CHANGELOG.md`.


## Suivi — 29 décembre 2026

| Proposition | Traitement |
| --- | --- |
| P-S2 (a) | Exclusion des slots livrée avant le tag (PR #50, ADR-41). |
| P-X1 | Code applicatif sous `strict`, vérifié en CI (PR #51). |
| P-T1, P-T2, C2, C4 | Couverture à 100 % partout, seuils à `full`, surface publique figée (PR #52). |
| P-X2 | Catalogue des erreurs typé et généré (PR #53, ADR-42). |
| S2 (requalification) | Quatre écarts réels fermés : I89/I91, I87, I30/I42, I103 (PR #54, ADR-43) ; I75 reste en revue, écart connu. |
| Constat ajouté | Une View ne pouvait pas lire une saisie : capture des valeurs avec le fait (PR #55, ADR-44) ; `TProjectionRead` abandonné (S4). |
| P-S1, S3, S5 | Table des invariants alignée et contrôlée par `invariants:check` ; ⏳ obsolètes retirés ; bandeaux relus ; guide des formulaires réécrit et exécuté par une gate. |
| P-X3, C1, C3, T3, P-X4 | Restent à traiter (build, rangement, ROADMAP). |

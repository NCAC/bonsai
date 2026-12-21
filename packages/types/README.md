# @bonsai/types

Types partagés par les paquets du framework, sans code runtime :

| Type | Rôle |
| --- | --- |
| `CamelCase<TName>` | clé camelCase plate, lettres uniquement (ADR-08) |
| `UnionToIntersection<TUnion>` | intersection des membres d'une union (contrats de handlers, ADR-09, ADR-14) |
| `TCausalContext`, `TOriginKind` | contexte causal partagé par le noyau et les erreurs (ADR-04, ADR-05) |

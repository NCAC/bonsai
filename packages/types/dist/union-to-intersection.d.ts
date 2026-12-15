/**
 * Turns a union into the intersection of its members:
 * `{ a: 1 } | { b: 2 }` becomes `{ a: 1 } & { b: 2 }`.
 *
 * The union is distributed over a function parameter; inferring that
 * parameter back yields the intersection, because parameters are
 * contravariant.
 */
export type UnionToIntersection<TUnion> = (
  TUnion extends unknown ? (member: TUnion) => void : never
) extends (member: infer Intersection) => void
  ? Intersection
  : never;

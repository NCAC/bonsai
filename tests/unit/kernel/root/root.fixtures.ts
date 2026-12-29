/** Fixtures shared by the tests of tests/unit/kernel/root/. */
import { Root, type TUnitContext } from "@bonsai/kernel";

/** Starts a root and returns handles created by `build`. */
export function boot<THandles>(
  build: (context: TUnitContext) => THandles,
  causalBound = 50
): { root: Root; handles: THandles } {
  const root = new Root({ causalBound });
  let handles!: THandles;
  root.start((context) => {
    handles = build(context);
  });
  return { root, handles };
}

export const click = { kind: "independent" } as const;

export function failures(root: Root): unknown[] {
  return root.trace.filter((entry) => entry.type === "unit-failed").map((context) =>
    (context as { error: unknown }).error
  );
}

import type { TInvariant, TInvariantIssue } from "@bonsai/kernel";
import type { TEntitySchema, TSchemaIssue } from "./entity.schema.types";

/** Name of the invariant a schema becomes (ADR-11). */
export const SCHEMA_INVARIANT = "schema";

/**
 * Turns the schema of an Entity into a shape invariant (ADR-11): verified with
 * the other invariants, at the end of every unit that touched the state and at
 * the end of startup (A4.a). An asynchronous schema violates it: a validation
 * unit is synchronous.
 */
export function schemaInvariant<TStructure>(
  schema: TEntitySchema<TStructure>
): TInvariant<TStructure> {
  return {
    name: SCHEMA_INVARIANT,
    check: (state) => {
      const result = schema["~standard"].validate(state);
      if (result instanceof Promise) {
        return [{
          path: "",
          message: "asynchronous schema: an Entity schema validates synchronously (ADR-11)"
        }];
      }
      return (result.issues ?? []).map(toInvariantIssue);
    }
  };
}

/** `{ message, path: [{ key: "items" }, 0] }` → `{ path: "items.0", message }`. */
function toInvariantIssue(issue: TSchemaIssue): TInvariantIssue {
  const path = (issue.path ?? [])
    .map((segment) => String(typeof segment === "object" ? segment.key : segment))
    .join(".");
  return { path, message: issue.message };
}

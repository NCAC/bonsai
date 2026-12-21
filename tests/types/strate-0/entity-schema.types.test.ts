/**
 * Type tests — schema of an Entity (ADR-11)
 *
 * Covers:
 *   I63 — a schema validates and never transforms: `TEntitySchema<TStructure>`
 *         requires input and output types equal to the state type, so a
 *         transformation that changes the type, a default in `v.optional()`
 *         or a schema that diverges from the state does not compile.
 *
 * Known limit: a transformation that keeps the type (`v.trim()`) compiles; it
 * stays a review matter. The runtime part is in
 * tests/unit/domain/entity/entity.schema.test.ts.
 *
 * @jest-environment node
 */

import { Entity, type TEntitySchema } from "@bonsai/entity";
import { Valibot as v } from "@bonsai/valibot";
import { describe, expect, it } from "@jest/globals";

type TCartState = { items: { id: string; quantity: number }[]; total: number };

const item = v.object({ id: v.string(), quantity: v.pipe(v.number(), v.minValue(1)) });

describe("Entity schema [I63]", () => {
  it("I63 — a schema that only validates is accepted", () => {
    const schema: TEntitySchema<TCartState> = v.object({
      items: v.array(item),
      total: v.pipe(v.number(), v.minValue(0))
    });
    abstract class CartEntity extends Entity<TCartState, never> {
      override get schema(): TEntitySchema<TCartState> {
        return schema;
      }
    }
    void CartEntity;
    expect(typeof schema["~standard"].validate).toBe("function");
  });

  it("I63 — a schema that transforms does not compile", () => {
    // @ts-expect-error — I63: a default in v.optional() makes the input differ from the state
    const withDefault: TEntitySchema<TCartState> = v.object({
      items: v.array(item),
      total: v.optional(v.number(), 0)
    });
    // @ts-expect-error — I63: a transformation that changes the type
    const coerced: TEntitySchema<TCartState> = v.object({
      items: v.array(item),
      total: v.pipe(v.string(), v.toNumber())
    });
    void withDefault;
    void coerced;
    expect(true).toBe(true);
  });

  it("I63 — a schema that diverges from the state type does not compile", () => {
    // @ts-expect-error — I63: `total` missing from the schema
    const missing: TEntitySchema<TCartState> = v.object({ items: v.array(item) });
    // @ts-expect-error — I63: `total` of another type
    const wrongType: TEntitySchema<TCartState> = v.object({
      items: v.array(item),
      total: v.string()
    });
    void missing;
    void wrongType;
    expect(true).toBe(true);
  });

  it("I63 — known limit: a transformation that keeps the type compiles (review)", () => {
    const trimmed: TEntitySchema<{ name: string }> = v.object({
      name: v.pipe(v.string(), v.trim())
    });
    expect(typeof trimmed["~standard"].validate).toBe("function");
  });
});

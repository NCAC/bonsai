import { BonsaiError } from "@bonsai/error";

/**
 * I30, I42 — a View or a Behavior holds no field of its own: what it keeps
 * between treatments is its local state (ADR-17). Refuses a declared field
 * (`count = 0`), then makes the instance non-extensible, so that `this.count = 1`
 * in a handler fails its unit. A `#private` field escapes both.
 */
export function sealPart(part: object, component: string): void {
  const fields = Reflect.ownKeys(part).map(String);
  if (fields.length > 0) {
    throw new BonsaiError(
      "AD_HOC_FIELD",
      `${component} declares the field${fields.length > 1 ? "s" : ""} ${
        fields.map((field) => `"${field}"`).join(", ")
      } (I30, I42)`,
      {
        component,
        suggestion: "Keep presentation state in localState, and domain state in an Entity."
      }
    );
  }
  Object.preventExtensions(part);
}

/**
 * Type tests — storage instances typed by their entries (ADR-37).
 *
 * Each `@ts-expect-error` locks a rejection. If the typing is loosened, the
 * compiler reports "Unused '@ts-expect-error' directive".
 *
 * Covers:
 *   - `set` accepts only declared keys, each with the type of its value;
 *   - `get` asks only declared keys and returns present, absent or unavailable;
 *   - a value that is not JSON is refused in the declared entries;
 *   - a storage is an adapter of the domain: a Feature may command it.
 *
 * @jest-environment node
 */

import type { TFeatureContext, TFeatureDependencies } from "@bonsai/feature";
import { LocalStorageAdapter } from "@bonsai/host";
import { describe, expect, it } from "@jest/globals";

type TCartEntries = { readonly items: readonly string[]; readonly coupon: string };
const cartStorage = LocalStorageAdapter.entries<TCartEntries>().scope("cartStorage", {
  prefix: "cart:"
});

const dependencies = {
  adapters: { queries: [cartStorage.channel], triggers: [cartStorage.channel] }
} as const satisfies TFeatureDependencies;
type TContext = TFeatureContext<
  { commands: {}; events: {}; queries: {} },
  never,
  typeof dependencies
>;

// Never executed: the calls are only type-checked.
const calls = (context: TContext): void => {
  context.trigger(
    cartStorage.channel,
    "set",
    { key: "items", value: ["socks"] }
  );
  context.trigger(
    cartStorage.channel,
    "remove",
    { key: "coupon" }
  );
  const read = context.query(
    cartStorage.channel,
    "get",
    { key: "items" }
  );
  if (read.state === "present") read.value satisfies readonly string[] | string;
  context.trigger(
    cartStorage.channel,
    "set",
    // @ts-expect-error — the value of "items" is a list of strings, not a string
    { key: "items", value: "socks" }
  );
  context.trigger(
    cartStorage.channel,
    "set",
    // @ts-expect-error — "total" is not a declared entry
    { key: "total", value: 3 }
  );
  context.query(
    cartStorage.channel,
    "get",
    // @ts-expect-error — "total" is not a declared entry
    { key: "total" }
  );
};

// @ts-expect-error — a function is not a JSON value
const notJson = LocalStorageAdapter.entries<{ readonly callback: () => void }>();

describe("Typed storage entries (ADR-37)", () => {
  it("the calls above hold at the type level", () => {
    expect(typeof calls).toBe("function");
    expect(typeof notJson.scope).toBe("function");
    expect(cartStorage.channel).toEqual({ namespace: "cartStorage", part: "domain" });
  });
});

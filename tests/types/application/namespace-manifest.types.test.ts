/**
 * Type tests — compile-time enforcement of the application manifest (ADR-08)
 *
 * These tests do **not** run: they check that TypeScript
 * rejects malformed manifests, through `@ts-expect-error`.
 *
 * If a `@ts-expect-error` no longer raises an error (because the typing
 * was loosened), the compiler reports "Unused '@ts-expect-error' directive":
 * the regression is caught at once.
 *
 * Covers the invariants of ADR-08:
 *   I21 — camelCase format, at compile time
 *   I28, I57, I71 — reserved words (`local`, `router`)
 *   I68 — no static namespace
 *   I72 — `TSelfNamespace` ↔ key of the manifest
 *   I69 — the manifest is the single source of a Feature's identity: proved
 *         together by I68 (no static namespace) and I72 (TSelfNamespace = key)
 *
 * @jest-environment node
 */

import { Entity } from "@bonsai/entity";
import {
  type CamelCaseNamespace,
  Feature,
  RESERVED_NAMESPACES,
  type ReservedNamespace,
  type StrictManifest
} from "@bonsai/feature";
import { type TChannelDefinition, type TChannelToken } from "@bonsai/kernel";
import { describe, it } from "@jest/globals";

// ─── Fixtures ────────────────────────────────────────────────────────────────

type TNoopState = Record<string, never>;
class NoopEntity extends Entity<TNoopState, never> {
  protected defineInitialState(): TNoopState {
    return {};
  }
}

// These fixtures prove only the namespace invariants of ADR-08 — `TChannel`
// stays generic. `static channel` is now required at compile time by
// `StrictManifest` (ADR-09, I95); `listens` and `queries` are
// instance getters (M1 — I93). The handlers are out of the scope of this test
// (see feature-callbacks.types.test.ts for I92).
class CartFeature extends Feature<NoopEntity, TChannelDefinition, "cart"> {
  static readonly channel: TChannelToken<TChannelDefinition, "cart"> = {
    namespace: "cart"
  };
  get dependencies() {
    return {} as const;
  }
  protected get Entity() {
    return NoopEntity;
  }
}

class UserFeature extends Feature<NoopEntity, TChannelDefinition, "user"> {
  static readonly channel: TChannelToken<TChannelDefinition, "user"> = {
    namespace: "user"
  };
  get dependencies() {
    return {} as const;
  }
  protected get Entity() {
    return NoopEntity;
  }
}

// ─── Type-level assertions (ADR-08) ───────────────────────────────

describe("ADR-08 — Compile-time type enforcement", () => {
  it("CamelCaseNamespace<TName> accepts camelCase strings", () => {
    type TCart = CamelCaseNamespace<"cart">;
    type TUserProfile = CamelCaseNamespace<"userProfile">;
    type TSingleLetter = CamelCaseNamespace<"a">;
    // Asserts via assignability — no runtime work.
    const _first: TCart = "cart";
    const _second: TUserProfile = "userProfile";
    const _third: TSingleLetter = "a";
    void _first;
    void _second;
    void _third;
  });

  it("CamelCaseNamespace<TName> rejects non-camelCase strings (→ never)", () => {
    type TPascalCase = CamelCaseNamespace<"Cart">; // PascalCase
    type TKebabCase = CamelCaseNamespace<"my-cart">; // kebab
    type TSnakeCase = CamelCaseNamespace<"my_cart">; // snake
    type TWithDigit = CamelCaseNamespace<"cart2">; // digit
    type TEmpty = CamelCaseNamespace<"">; // empty

    // @ts-expect-error — TPascalCase resolves to `never`: "Cart" is not assignable
    const _first: TPascalCase = "Cart";
    // @ts-expect-error
    const _second: TKebabCase = "my-cart";
    // @ts-expect-error
    const _third: TSnakeCase = "my_cart";
    // @ts-expect-error
    const _fourth: TWithDigit = "cart2";
    // @ts-expect-error
    const _fifth: TEmpty = "";
    void _first;
    void _second;
    void _third;
    void _fourth;
    void _fifth;
  });

  it("RESERVED_NAMESPACES holds 'local' and 'router' (I28, I57, I71)", () => {
    type Reserved = ReservedNamespace;
    const _local: Reserved = "local";
    const _router: Reserved = "router";
    // @ts-expect-error — "cart" is not reserved
    const _cart: Reserved = "cart";
    void _local;
    void _router;
    void _cart;
    void RESERVED_NAMESPACES;
  });

  it("StrictManifest<TManifest> — a valid key with a matching TSelfNamespace is accepted", () => {
    type AppManifest = {
      cart: unknown;
      user: unknown;
    };
    const _features = {
      cart: CartFeature,
      user: UserFeature
    } satisfies StrictManifest<AppManifest>;
    void _features;
  });

  it("StrictManifest<TManifest> — a TSelfNamespace that differs from the key is an error (I72)", () => {
    type AppManifest = {
      cart: unknown;
      user: unknown;
    };
    const _features = {
      cart: CartFeature,
      // CartFeature has TSelfNamespace="cart"; placed under the key "user",
      // it breaks I72, and satisfies refuses it
      // @ts-expect-error
      user: CartFeature
    } satisfies StrictManifest<AppManifest>;
    void _features;
  });

  it("StrictManifest<TManifest> — a Feature without `static channel` is an error (I95, ADR-09)", () => {
    type AppManifest = {
      cart: unknown;
    };
    class NoChannelFeature extends Feature<
      NoopEntity,
      TChannelDefinition,
      "cart"
    > {
      get dependencies() {
        return {} as const;
      }
      protected get Entity() {
        return NoopEntity;
      }
    }
    const _features = {
      // No `static channel`: it does not satisfy TStrictFeatureClass<"cart">.
      // The compile-time net of M3 (before: the runtime #validateManifest, I73).
      // @ts-expect-error
      cart: NoChannelFeature
    } satisfies StrictManifest<AppManifest>;
    void _features;
  });

  it("StrictManifest<TManifest> — a key that is not camelCase → never (I21)", () => {
    type AppManifest = {
      "my-cart": unknown;
    };
    const _features = {
      // The key "my-cart" is not camelCase: the expected value is `never`,
      // so no class can satisfy it.
      // @ts-expect-error
      "my-cart": CartFeature
    } satisfies StrictManifest<AppManifest>;
    void _features;
  });

  it("StrictManifest<TManifest> — a reserved key → never (I71)", () => {
    type AppManifest = {
      local: unknown;
    };
    const _features = {
      // "local" is reserved: the expected value is `never`
      // @ts-expect-error
      local: CartFeature
    } satisfies StrictManifest<AppManifest>;
    void _features;
  });

  it("StrictManifest<TManifest> — the reserved key `router` → never (I28, I71)", () => {
    type AppManifest = {
      router: unknown;
    };
    const _features = {
      // "router" is reserved for the Router of the framework: the expected value is `never`
      // @ts-expect-error
      router: CartFeature
    } satisfies StrictManifest<AppManifest>;
    void _features;
  });

  it("`static namespace` no longer exists on Feature (I68)", () => {
    // CartFeature carries no `static namespace` any more.
    // @ts-expect-error — Property 'namespace' does not exist on type 'typeof CartFeature'
    const _namespace = CartFeature.namespace;
    void _namespace;
  });
});

/**
 * Tests de type — Compile-time enforcement du manifest applicatif (ADR-08)
 *
 * Ces tests ne s'exécutent **pas** au runtime — ils vérifient que TypeScript
 * rejette correctement les manifestes mal formés via `@ts-expect-error`.
 *
 * Si un `@ts-expect-error` ne déclenche plus d'erreur (parce que le typage
 * a été relâché), le compilateur lève « Unused '@ts-expect-error' directive »
 * → la régression est détectée immédiatement.
 *
 * Couvre les invariants ADR-08 :
 *   I21 — Format camelCase compile-time
 *   I28 / I57 / I71 — Mots réservés (`local`, `router`)
 *   I68 — Pas de static namespace
 *   I72 — `TSelfNamespace` ↔ clé du manifest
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

// Ces fixtures ne prouvent que les invariants namespace d'ADR-08 — `TChannel`
// reste générique. `static channel` est désormais requis au compile-time par
// `StrictManifest` (ADR-09, I95) ; `listens`/`queries` sont des
// getters instance (M1 — I93). Couverture des handlers : hors scope de ce test
// (cf. feature-callbacks.types.test.ts pour I92).
class CartFeature extends Feature<NoopEntity, TChannelDefinition, "cart"> {
  static readonly channel: TChannelToken<TChannelDefinition, "cart"> = {
    namespace: "cart"
  };
  get listens() {
    return [] as const;
  }
  get queries() {
    return [] as const;
  }
  protected get Entity() {
    return NoopEntity;
  }
}

class UserFeature extends Feature<NoopEntity, TChannelDefinition, "user"> {
  static readonly channel: TChannelToken<TChannelDefinition, "user"> = {
    namespace: "user"
  };
  get listens() {
    return [] as const;
  }
  get queries() {
    return [] as const;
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

    // @ts-expect-error — TPascalCase résout à `never`, "Cart" n'est pas assignable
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

  it("RESERVED_NAMESPACES contient 'local' et 'router' (I28, I57, I71)", () => {
    type Reserved = ReservedNamespace;
    const _local: Reserved = "local";
    const _router: Reserved = "router";
    // @ts-expect-error — "cart" n'est pas réservé
    const _cart: Reserved = "cart";
    void _local;
    void _router;
    void _cart;
    void RESERVED_NAMESPACES;
  });

  it("StrictManifest<TManifest> — clé valide + TSelfNamespace aligné = OK", () => {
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

  it("StrictManifest<TManifest> — TSelfNamespace désaligné de la clé → erreur (I72)", () => {
    type AppManifest = {
      cart: unknown;
      user: unknown;
    };
    const _features = {
      cart: CartFeature,
      // CartFeature a TSelfNamespace="cart", on le met sous la clé "user"
      // → violation I72, refusée par satisfies
      // @ts-expect-error
      user: CartFeature
    } satisfies StrictManifest<AppManifest>;
    void _features;
  });

  it("StrictManifest<TManifest> — Feature sans `static channel` → erreur (I95, ADR-09)", () => {
    type AppManifest = {
      cart: unknown;
    };
    class NoChannelFeature extends Feature<
      NoopEntity,
      TChannelDefinition,
      "cart"
    > {
      get listens() {
        return [] as const;
      }
      get queries() {
        return [] as const;
      }
      protected get Entity() {
        return NoopEntity;
      }
    }
    const _features = {
      // Pas de `static channel` → ne satisfait pas TStrictFeatureClass<"cart">.
      // C'est le filet compile-time M3 (avant : runtime #validateManifest I73).
      // @ts-expect-error
      cart: NoChannelFeature
    } satisfies StrictManifest<AppManifest>;
    void _features;
  });

  it("StrictManifest<TManifest> — clé non camelCase → never (I21)", () => {
    type AppManifest = {
      "my-cart": unknown;
    };
    const _features = {
      // La clé "my-cart" est non camelCase → la valeur attendue est `never`
      // → aucune classe ne peut la satisfaire.
      // @ts-expect-error
      "my-cart": CartFeature
    } satisfies StrictManifest<AppManifest>;
    void _features;
  });

  it("StrictManifest<TManifest> — clé réservée → never (I71)", () => {
    type AppManifest = {
      local: unknown;
    };
    const _features = {
      // "local" est réservé → la valeur attendue est `never`
      // @ts-expect-error
      local: CartFeature
    } satisfies StrictManifest<AppManifest>;
    void _features;
  });

  it("StrictManifest<TManifest> — clé `router` réservée → never (I28, I71)", () => {
    type AppManifest = {
      router: unknown;
    };
    const _features = {
      // "router" est réservé au Router framework → la valeur attendue est `never`
      // @ts-expect-error
      router: CartFeature
    } satisfies StrictManifest<AppManifest>;
    void _features;
  });

  it("Le `static namespace` n'existe plus sur Feature (I68)", () => {
    // CartFeature ne porte plus aucun `static namespace`.
    // @ts-expect-error — Property 'namespace' does not exist on type 'typeof CartFeature'
    const _namespace = CartFeature.namespace;
    void _namespace;
  });
});

import type { Entity, TAnyEntity, TJsonSerializable } from "@bonsai/entity";
import type { TChannelDefinition, TChannelToken } from "@bonsai/kernel";
import type { CamelCase } from "@bonsai/types";
import type { TCamelCaseChannel } from "../contract/feature.channel-keys.types";
import type { Feature } from "../feature.class";
import type { RESERVED_NAMESPACES } from "./feature.reserved-namespaces.constants";

/** Union of the reserved namespaces (derived from the constant). */
export type ReservedNamespace = (typeof RESERVED_NAMESPACES)[number];

/**
 * Local alias of `CamelCase` (ADR-08 — `CamelCaseNamespace<TName>`).
 *
 * The generic type lives in `@bonsai/types` (reusable). This alias makes its
 * role explicit in the "Feature namespace" context, as named by the ADR.
 */
export type CamelCaseNamespace<TName extends string> = CamelCase<TName>;

/**
 * Manifest filter: drops reserved keys at compile time.
 *
 * `ValidatedManifest<TManifest>` removes the entries whose key is in
 * `RESERVED_NAMESPACES`. Combined with `StrictManifest<TManifest>`, it guarantees no
 * application Feature takes a framework namespace.
 */
export type ValidatedManifest<TManifest> = {
  [Namespace in keyof TManifest as Namespace extends ReservedNamespace ? never : Namespace]:
    TManifest[Namespace];
};

/**
 * Compile-time constraint on a Feature class that can be registered in a manifest.
 *
 * Requires (ADR-09, I95):
 *   - A `(namespace: TNamespace) => Feature<…, TChannel, TNamespace>` constructor — forces
 *     `TSelfNamespace === TNamespace` (I72).
 *   - A static `channel: TChannelToken<TChannel, TNamespace>` member — presence AND
 *     `channel.namespace === TNamespace` alignment at compile time (I73/I74/I22).
 *
 * **Handler coverage is NOT enforced here** (ADR-09): a type-only manifest
 * with `unknown` values (ADR-08) cannot yield `TChannel` per key, so no handler
 * inference is possible at the manifest. Coverage is guaranteed by I92
 * (`implements TFeatureCallbacks` on each class — same as View, ADR-14),
 * strictly at compile time: unlike View (I82), there is no runtime safety
 * net on the Feature side — see feature.md §3bis.
 *
 * @example
 * ```ts
 * // ✅ CartFeature satisfies TStrictFeatureClass<"cart">
 * // ❌ Class without a static channel → compile error
 * // ❌ channel.namespace ≠ "cart" → compile error
 * ```
 */
export type TStrictFeatureClass<
  TNamespace extends string,
  TChannel extends TChannelDefinition & TCamelCaseChannel<TChannel> = TChannelDefinition
> =
  & (new (
    namespace: TNamespace
  ) => Feature<TAnyEntity, TChannel, TNamespace>)
  & {
    readonly channel: TChannelToken<TChannel, TNamespace>;
  };

/**
 * Structural type of the application value-manifest.
 *
 * For each key `Namespace` of the type-manifest `TManifest`:
 *   - `Namespace` must be flat camelCase (otherwise `never` → `satisfies` error)
 *   - `Namespace` must not be reserved (otherwise `never`)
 *   - The value must be a constructor taking `Namespace` as namespace AND producing
 *     a `Feature<any, Namespace>` — this is what forces `TSelfNamespace === Namespace` at compile
 *     time (I72).
 *
 * Application-side usage:
 *
 * ```ts
 * const features = {
 *   cart: CartFeature,        // ✅
 *   user: UserFeature,        // ✅
 *   // local: BadFeature,     // ❌ never (reserved)
 *   // Cart: CartFeature,     // ❌ never (PascalCase)
 *   // user: CartFeature,     // ❌ TSelfNamespace "cart" ≠ "user"
 * } satisfies StrictManifest<AppManifest>;
 * ```
 */
export type StrictManifest<TManifest> = {
  [Namespace in keyof TManifest & string]: Namespace extends CamelCaseNamespace<Namespace>
    ? Namespace extends ReservedNamespace ? never
    : TStrictFeatureClass<Namespace, TChannelDefinition>
    : never;
};

/**
 * Concrete constructor of a Feature subclass.
 *
 * The constructor always takes `namespace: TSelfNamespace` (ADR-08), which lets
 * `StrictManifest<TManifest>` check at compile time that the class matches its
 * registration key (I72).
 */
export type TFeatureClass<
  TEntity extends Entity<TJsonSerializable, `${TSelfNamespace}:${string}`> = TAnyEntity,
  TChannel extends TChannelDefinition & TCamelCaseChannel<TChannel> = TChannelDefinition,
  TSelfNamespace extends string = string
> = new (namespace: TSelfNamespace) => Feature<TEntity, TChannel, TSelfNamespace>;

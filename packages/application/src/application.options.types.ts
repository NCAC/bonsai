import type { Feature } from "@bonsai/feature";
import type { Foundation } from "@bonsai/foundation";
import type { TManifestEntry, TTraceEntry } from "@bonsai/kernel";

/**
 * Application Features manifest — loose structural type accepted at runtime
 * by `Application`. Strict consistency (camelCase, reserved words,
 * `TSelfNamespace ↔ key` agreement) is enforced on the caller side by
 * `StrictManifest<TManifest>` through `satisfies` (see ADR-08 and `namespace/feature.manifest.types.ts` in `@bonsai/feature`).
 */
export type TFeaturesManifest = Readonly<
  Record<string, new (namespace: string) => Feature<any, any, any, any>>
>;

/**
 * Application constructor options.
 *
 * - `features`: application manifest (key = namespace, value = Feature class).
 *   Compile-time validation happens on the caller side through
 *   `satisfies StrictManifest<AppManifest>`; Application only runs a runtime
 *   safety net in `start()`.
 * - `components`: other children of the root, created after the Features
 *   (the Foundation and the adapters, from lot M6.2 on; probes in tests).
 * - `foundation`: the root of the visual tree. Created after the Features
 *   (I56), it admits the `anchor` and creates its Composers (lot M6.2).
 * - `document`: host document the Foundation's anchor is resolved in.
 *   Required with a `foundation`.
 * - `anchor`: selector of the distributable resource the Foundation admits.
 *   Default `"body"`.
 * - `router`: activates the Feature of navigation (D15), namespace `router`
 *   (reserved: it is not declared among `features`).
 * - `adapters`: built-in adapters of the host (D7, annex B), one per category
 *   (B.2). They are created after the Features and before the Foundation, and
 *   need `document`. A class lists the namespaces it requires (`requires`).
 * - `causalBound`: the bound on causal chains fixed by the Manifest (D9).
 *   Default 50.
 * - `onTrace`: technical sink of the kernel trace (O2), outside the
 *   application transport. Default: `reportToConsole` in development
 *   (`__DEV__`), which reports the failures no component receives; nothing in
 *   production. `null` disables it.
 */
export type TApplicationOptions<
  TManifest extends TFeaturesManifest = TFeaturesManifest
> = {
  readonly features?: TManifest;
  readonly components?: readonly TManifestEntry[];
  readonly foundation?: new () => Foundation;
  readonly document?: Document;
  readonly anchor?: string;
  readonly router?: boolean;
  readonly adapters?: readonly TAdapterClass[];
  /** Serializable creation parameters of the adapters, by category (Manifest, 16.9). */
  readonly adapterOptions?: Readonly<Record<string, Readonly<Record<string, unknown>>>>;
  readonly causalBound?: number;
  readonly onTrace?: ((entry: TTraceEntry) => void) | null;
};

/** A built-in adapter class: a category, the namespaces it needs, and its description for the kernel. */
export type TAdapterClass = (new () => object) & {
  readonly category: string;
  readonly requires?: readonly string[];
};

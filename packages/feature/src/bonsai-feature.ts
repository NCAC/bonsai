/**
 * @bonsai/feature — Feature base class, its contracts and the namespace rules (ADR-08, ADR-09, ADR-14)
 *
 * The 5 capabilities (ADR-01), realised on the kernel (migration lot M6.1):
 *   C1 — context.emit(event, payload) on its own Channel (typed by TChannel, ADR-14)
 *   C2 — handle(command) through auto-discovered on{Name}Command(payload, context) methods
 *   C3 — listen(event) on declared external Channels through on{Channel}{EventName}Event(payload, context)
 *   C4 — reply(query) through auto-discovered on{Name}Query(params, context) methods
 *   C5 — context.query(token, name, params) to the Channels declared in `queries` (P2, ADR-14)
 *
 * Every handler receives a context as second argument: there is no `this.emit`,
 * `this.request` or `this.entity.mutate` any more. A handler runs inside a
 * validation unit of the kernel (G7): its mutations and emissions are
 * applied together or not at all. A Feature never addresses a Command (D17).
 *
 * Invariants:
 *   I1  — A Feature can only emit() on its own Channel, never on another Feature's
 *   I2  — A Feature can listen to Events of declared external Channels
 *   I3  — A Feature can only reply on its own Channel
 *   I6  — An Entity is only accessible to its owning Feature
 *   I21 — Every Feature MUST be registered in the application manifest under
 *         a unique, flat camelCase namespace key (ADR-08)
 *   I22 — namespace ↔ Feature ↔ Entity is a strict 1:1:1 relation
 *   I48 — Handlers are auto-discovered by naming convention
 *   I68 — The namespace is carried by the application manifest, not by a
 *         `static` on the Feature class (ADR-08)
 *   I72 — `TSelfNamespace` must match exactly the key the Feature is registered
 *         under in the manifest (ADR-08)
 *   I73 — Every concrete Feature MUST expose `static readonly channel:
 *         TChannelToken<TChannel, TSelfNamespace>` — the bridge between the class
 *         and its typed Channel (ADR-14)
 *   I74 — `TChannel` is co-located in the domain's `.feature.ts` file
 *         (no separate `.channel.ts`) (ADR-14)
 *   I75 — No `any`/`unknown` in the public surface of Channel/Feature/View;
 *         internal casts are documented and contained (ADR-14)
 *   I76 — The handler contexts (`emit`, `query`, `mutate`) are strictly
 *         typed by `TChannel` — key = `keyof TChannel[lane]`, never a free `string`
 *         (ADR-14)
 *   I79 — The Feature's `context.query` only accepts the typed tokens declared
 *         in the `queries` of its dependencies (`TFeatureDependencies`); the
 *         kernel refuses any other Channel (`UNDECLARED_DEPENDENCY`) (ADR-14)
 *   I93 — The dependencies (`listens`, `queries`, `dependsOn`) are an instance
 *         `abstract get dependencies()` on Feature, typed by its fourth type
 *         parameter (ADR-09 — TS2515 when missing on a concrete class)
 *   I94 — The Feature constructor is inert: assertValidNamespace + #namespace
 *         only. No kernel/Entity side effect.
 *   I96 — Entity handlers `on<Key>EntityUpdated`/`onAnyEntityUpdated` are
 *         auto-discovered on the Feature (same mechanism as I48), dispatched
 *         in alphabetical order of `changedKeys`, then the catch-all. Unknown
 *         key → bootstrap error. The notification is a deferred local message
 *         the Feature sends to itself after the mutation (G5, D8): a throwing
 *         handler fails its own unit, never the one that mutated.
 *
 * @packageDocumentation
 */

export { mergeConsumedChannels } from "./contract/feature.consumed-channels";
export type { TConsumedChannel, TConsumedChannels } from "./contract/feature.consumed-channels";
export { Feature } from "./feature.class";
export type {
  TDomainAdapterToken,
  TFeatureAdapterDependencies,
  TFeatureDependencies,
  TListenedTokens,
  TNoFeatureDependencies,
  TQueriedToken,
  TQueriedTokens,
  TTriggeredToken,
  TTriggeredTokens,
  TValidFeatureDependencies
} from "./feature.dependencies.types";
export { describeFeature } from "./feature.description";
export { RESTORE_ENTITY } from "./feature.mutation";

// ── Namespaces (ADR-08) ─────────────────────────────────────────────────────
export type {
  CamelCaseNamespace,
  ReservedNamespace,
  StrictManifest,
  TFeatureClass,
  TStrictFeatureClass,
  ValidatedManifest
} from "./namespace/feature.manifest.types";
export {
  assertValidNamespace,
  isCamelCaseNamespace,
  isReservedNamespace
} from "./namespace/feature.namespace-check";
export { BonsaiNamespaceError } from "./namespace/feature.namespace.errors";
export type { TBonsaiNamespaceErrorCode } from "./namespace/feature.namespace.errors";
export { RESERVED_NAMESPACES } from "./namespace/feature.reserved-namespaces.constants";

// ── Handler contexts and required handlers (ADR-09, I88) ────────────────────
export type {
  TCommandCallbacks,
  TFeatureCallbacks,
  TListenCallbacks,
  TQueryCallbacks
} from "./handlers/feature.callbacks.types";
export type {
  TFeatureContext,
  TFeatureQueryContext
} from "./handlers/feature.handler-contexts.types";

// ── Consumer contract modules (ADR-14) ──────────────────────────────────────
export type {
  TAdapterContract,
  TAdapterEntries,
  TContractChannels,
  TQueryableAdapterContract
} from "./contract/feature.adapter-contract.types";
export type {
  TChannelCallbacks,
  TChannelHandlerName
} from "./contract/feature.channel-callbacks.types";
export type {
  TFlatListens,
  TFlatQueries,
  TFlatTriggers
} from "./contract/feature.contract-keys.types";
export type {
  TCommandPayloadFor,
  TEventPayloadFor,
  TQueryParamsFor,
  TQueryResultFor
} from "./contract/feature.contract-payloads.types";
export type {
  TFeatureContract,
  TFeatureReference,
  TFeatureReferenceForNamespace
} from "./contract/feature.contract.types";

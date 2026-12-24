import { BonsaiError, isDev } from "@bonsai/error";
import {
  assertValidNamespace,
  BonsaiNamespaceError,
  describeFeature,
  Feature,
  type TFeatureDependencies
} from "@bonsai/feature";
import type { Foundation } from "@bonsai/foundation";
import {
  describeComponent,
  reportToConsole,
  Root,
  type TChannelDefinition,
  type TChannelToken,
  type TManifestEntry,
  type TTraceEntry
} from "@bonsai/kernel";
import { RouterFeature } from "@bonsai/router";
import type {
  TAdapterClass,
  TApplicationOptions,
  TFeaturesManifest
} from "./application.options.types";

export class Application<TManifest extends TFeaturesManifest = TFeaturesManifest> {
  readonly #manifest: TManifest;
  readonly #components: readonly TManifestEntry[];
  readonly #causalBound: number;
  readonly #onTrace: ((entry: TTraceEntry) => void) | null;
  readonly #foundation: (new () => Foundation) | null;
  readonly #document: Document | undefined;
  readonly #anchor: string | undefined;
  readonly #router: boolean;
  readonly #adapters: readonly TAdapterClass[];
  readonly #adapterOptions: Readonly<Record<string, Readonly<Record<string, unknown>>>>;
  readonly #stop = new AbortController();
  #started = false;
  #root: Root | null = null;
  #featureInstances: Feature<any, any, any, any>[] = [];

  constructor(options?: TApplicationOptions<TManifest>) {
    this.#manifest = options?.features ?? ({} as TManifest);
    this.#components = options?.components ?? [];
    this.#causalBound = options?.causalBound ?? 50;
    this.#onTrace = options?.onTrace === undefined
      ? (isDev() ? (entry) => reportToConsole(entry) : null)
      : options.onTrace;
    this.#foundation = options?.foundation ?? null;
    this.#document = options?.document;
    this.#anchor = options?.anchor;
    this.#router = options?.router ?? false;
    this.#adapters = options?.adapters ?? [];
    this.#adapterOptions = options?.adapterOptions ?? {};
    if (this.#foundation !== null && this.#document === undefined) {
      throw new BonsaiError(
        "MISSING_DOCUMENT",
        "a `foundation` needs the host `document` it renders in"
      );
    }
    if (this.#adapters.length > 0 && this.#document === undefined) {
      throw new BonsaiError("MISSING_DOCUMENT", "`adapters` need the host `document` they observe");
    }
    const categories = new Set<string>();
    for (const adapter of this.#adapters) {
      if (categories.has(adapter.category)) {
        throw new BonsaiError(
          "DUPLICATE_ADAPTER",
          `two adapters of the category "${adapter.category}": a source of the host is admitted by one instance only (A5.d, D7)`
        );
      }
      categories.add(adapter.category);
      for (const needed of adapter.requires ?? []) {
        if (needed === "router" && !this.#router) {
          throw new BonsaiError(
            "MISSING_FEATURE",
            `the adapter "${adapter.category}" needs the Feature "${needed}": activate it with \`router: true\``
          );
        }
      }
    }
  }

  // ─── Public API ────────────────────────────────────────────────────────

  /**
   * Phased bootstrap (ADR-07, ADR-09). Can only be called once.
   *
   * @throws when called twice (no re-bootstrap)
   * @throws `BonsaiNamespaceError` when the manifest breaks the invariants
   *   (runtime safety net — compile time should already have caught it
   *   through `StrictManifest<TManifest>`).
   * @throws `ManifestError` when the initial Query dependencies are cyclic (C.1).
   * @throws `StartupError` when a Feature fails during startup: the model
   *   under construction is abandoned (§2.5).
   */
  start(): void {
    if (this.#started) {
      throw new BonsaiError("ALREADY_STARTED", "Cannot start() — already started");
    }

    // ── Phase 0a — format + channel validation (ADR-08 — I70/I71/I73) ───
    this.#validateManifest();

    this.#started = true;

    const entries = Object.entries(this.#manifest) as Array<
      [string, new (namespace: string) => Feature<any, any, any, any>]
    >;

    // ── Phase 0b — pure instantiation ───────────────────────────────────
    // The Feature ctor is inert (I94): assertValidNamespace + #namespace.
    for (const [namespace, FeatureClass] of entries) {
      this.#featureInstances.push(new FeatureClass(namespace));
    }

    // ── Phase 0c — cross-reference validation from the instances (I70) ───
    const known = new Set(entries.map(([namespace]) => namespace));
    if (this.#router) known.add("router");
    for (const [index, [ownNamespace]] of entries.entries()) {
      const { listens = [], queries = [], dependsOn = [] }: TFeatureDependencies =
        this.#featureInstances[index]!.dependencies;
      const queried = new Set(queries.map((token) => token.namespace));
      for (const dependency of dependsOn) {
        // C.1: an initial dependency is a Query made at startup, so it must be a declared one.
        if (!queried.has(dependency.namespace)) {
          throw new BonsaiNamespaceError(
            "FEATURE_DEPENDENCY_NOT_QUERIED",
            `Feature "${ownNamespace}" depends on "${dependency.namespace}" for its startup but does not declare it in \`queries\`.`
          );
        }
      }
      const references = [...listens, ...queries, ...dependsOn].map(
        (token) => token.namespace
      );
      for (const reference of references) {
        if (!known.has(reference)) {
          throw new BonsaiNamespaceError(
            "NAMESPACE_UNKNOWN_REFERENCE",
            `Feature "${ownNamespace}" declares unknown channel "${reference}". ` +
              `Known namespaces: ${[...known].join(", ")}`
          );
        }
      }
    }

    // The Feature of navigation is provided by the framework, outside the manifest (D15, I71).
    const framework = this.#router ? [new RouterFeature("router")] : [];

    // ── Phase 1 — kernel startup (§2.5, C.1) ─────────────────────────────
    this.#root = new Root({
      causalBound: this.#causalBound,
      ...(this.#onTrace === null ? {} : { onTrace: this.#onTrace }),
      ...(this.#document === undefined ? {} : { document: this.#document })
    });
    // Features first (I56), then the adapters of the host, then the Foundation, then the other components.
    const adapters = this.#adapters.map((Adapter) =>
      describeComponent(new Adapter(), {
        ...this.#adapterOptions[Adapter.category],
        root: this.#root,
        document: this.#document,
        signal: this.#stop.signal
      })
    );
    const foundation = this.#foundation === null
      ? []
      : [describeComponent(new this.#foundation(), { anchor: this.#anchor })];
    this.#root.startFromManifest([
      ...[...this.#featureInstances, ...framework].map((instance) => describeFeature(instance)),
      ...adapters,
      ...foundation,
      ...this.#components
    ]);
  }

  /** The communication root (one per Application, G6); `null` before start(). */
  get root(): Root | null {
    return this.#root;
  }

  /**
   * Removes the observers that Bonsai registered on the host (B.2). The model
   * is not destroyed: this is the only part of a stop that exists yet.
   */
  stop(): void {
    this.#stop.abort();
  }

  /** Whether the application has started. */
  get started(): boolean {
    return this.#started;
  }

  // ─── Private — runtime safety net (ADR-08) ─────────────────

  /**
   * Validates the manifest before any side effect. Safety net — most of these
   * violations are already caught at compile time by `StrictManifest<TManifest>` on
   * the caller side. Still useful for `as any` casts, dynamic manifests and
   * plain JS.
   *
   * Checks (Phase 0a):
   *   - camelCase format of each key (I21)
   *   - no reserved key (I57, I71)
   *   - each Feature class exposes a `static readonly channel` (I73, ADR-14)
   *   - `channel.namespace` matches the manifest key (I22, I73)
   *
   * Note: the cross-references of the Features' dependencies are validated in Phase 0c
   * (read from the instances — ADR-09 — I70/I93).
   */
  #validateManifest(): void {
    const namespaces = Object.keys(this.#manifest);

    // I21/I57/I71 — delegates to assertValidNamespace
    for (const namespace of namespaces) {
      assertValidNamespace(namespace);
    }

    // I73 — each Feature MUST expose `static readonly channel`
    // I22 — channel.namespace must match the manifest key
    type TWithChannel = {
      channel?: TChannelToken<TChannelDefinition>;
    };
    for (const [ownNamespace, FeatureClass] of Object.entries(this.#manifest)) {
      const featureClass = FeatureClass as unknown as TWithChannel;
      const token = featureClass.channel;
      if (
        token === undefined ||
        token === null ||
        typeof token !== "object" ||
        typeof (token as { namespace?: unknown }).namespace !== "string"
      ) {
        throw new BonsaiNamespaceError(
          "FEATURE_MISSING_CHANNEL",
          `Feature "${ownNamespace}" does not declare \`static readonly channel: ` +
            `TChannelToken<TChannel, "${ownNamespace}">\` (I73 — ADR-14). Add ` +
            `\`static readonly channel = { namespace: "${ownNamespace}" }\` ` +
            `to the class.`
        );
      }
      if (token.namespace !== ownNamespace) {
        throw new BonsaiNamespaceError(
          "FEATURE_CHANNEL_NAMESPACE_MISMATCH",
          `Feature registered under "${ownNamespace}" declares ` +
            `channel.namespace="${token.namespace}" — must match the manifest ` +
            `key (I22, I73). The channel token namespace and the manifest key ` +
            `are the authoritative identity of the Feature.`
        );
      }
    }
  }
}

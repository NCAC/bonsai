import { BonsaiError, isDev } from "@bonsai/error";
import {
  assertValidNamespace,
  BonsaiNamespaceError,
  describeFeature,
  Feature,
  type TFeatureDependencies
} from "@bonsai/feature";
import type { Foundation } from "@bonsai/foundation";
import { claimHost } from "@bonsai/host";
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
import {
  checkAdapterDependencies,
  checkFeatureAdapterReferences,
  hostClaims,
  resolveAdapters,
  type TResolvedAdapter
} from "./application.adapters";
import {
  createDevTools,
  type TBonsaiDevTools,
  type TDevToolsBinding
} from "./application.devtools";
import type {
  TApplicationOptions,
  TFeaturesManifest,
  TStartOptions
} from "./application.options.types";

/**
 * The Application: the single entry point of a Bonsai program. It takes the
 * Manifest of the Features and the Foundation, starts the root (§2.5, C.1),
 * adopts the state rendered by the server (ADR-24), and stops everything.
 */
export class Application<TManifest extends TFeaturesManifest = TFeaturesManifest> {
  readonly #manifest: TManifest;
  readonly #components: readonly TManifestEntry[];
  readonly #causalBound: number;
  readonly #onTrace: ((entry: TTraceEntry) => void) | null;
  readonly #foundation: (new () => Foundation) | null;
  readonly #document: Document | undefined;
  readonly #anchor: string | undefined;
  readonly #router: boolean;
  readonly #adapters: readonly TResolvedAdapter[];
  readonly #stop = new AbortController();
  /** Releases what this root reserved on its host (B.2, B.3); nothing before start(). */
  #release: () => void = () => undefined;
  #started = false;
  #root: Root | null = null;
  #featureInstances: Feature<any, any, any, any>[] = [];
  /** The state rendered by the server, by namespace (ADR-24 H5); only during start(). */
  #serverState: Readonly<Record<string, unknown>> | null = null;
  readonly #traceLimit: number | undefined;
  /** The DevTools and the sink of their listeners, if enabled (ADR-40). */
  readonly #devTools: TDevToolsBinding | null;

  constructor(options?: TApplicationOptions<TManifest>) {
    this.#manifest = options?.features ?? ({} as TManifest);
    this.#components = options?.components ?? [];
    this.#causalBound = options?.causalBound ?? 50;
    this.#onTrace = options?.onTrace === undefined
      ? (isDev() ? (entry) => reportToConsole(entry) : null)
      : options.onTrace;
    this.#traceLimit = options?.traceLimit;
    this.#devTools = options?.devTools === true ? createDevTools(() => this.#root) : null;
    this.#foundation = options?.foundation ?? null;
    this.#document = options?.document;
    this.#anchor = options?.anchor;
    this.#router = options?.router ?? false;
    this.#adapters = resolveAdapters(options?.adapters ?? []);
    if (this.#foundation !== null && this.#document === undefined) {
      throw new BonsaiError(
        "MISSING_DOCUMENT",
        "a `foundation` needs the host `document` it renders in"
      );
    }
    if (this.#adapters.length > 0 && this.#document === undefined) {
      throw new BonsaiError("MISSING_DOCUMENT", "`adapters` need the host `document` they observe");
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
  start(options: TStartOptions = {}): void {
    if (this.#started) {
      throw new BonsaiError("ALREADY_STARTED", "Cannot start() — already started");
    }
    this.#serverState = options.serverState ?? null;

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
    for (const { namespace } of this.#adapters) known.add(namespace);
    checkAdapterDependencies(this.#adapters, known);
    for (const [index, [ownNamespace]] of entries.entries()) {
      const dependencies: TFeatureDependencies = this.#featureInstances[index]!.dependencies;
      const { listens = [], queries = [], dependsOn = [], adapters = {} } = dependencies;
      checkFeatureAdapterReferences(
        ownNamespace,
        dependencies,
        this.#adapters
      );
      // C.1, ADR-37: a Feature may wait for a queried Feature or a queried adapter of the domain.
      const queried = new Set(
        [...queries, ...(adapters.queries ?? [])].map((token) => token.namespace)
      );
      for (const dependency of dependsOn) {
        // C.1: an initial dependency is a Query made at startup, so it must be a declared one.
        if (!queried.has(dependency.namespace)) {
          throw new BonsaiNamespaceError(
            "FEATURE_DEPENDENCY_NOT_QUERIED",
            `Feature "${ownNamespace}" depends on "${dependency.namespace}" for its startup but does not declare it in \`queries\` or \`adapters.queries\`.`
          );
        }
      }
      const references = [
        ...listens,
        ...queries,
        ...dependsOn,
        ...(adapters.listens ?? []),
        ...(adapters.queries ?? []),
        ...(adapters.triggers ?? [])
      ].map(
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

    // ADR-39: a state for a namespace that names no Feature is a mistake, not a silent no-op.
    if (this.#serverState !== null) {
      const known = new Set(
        [...this.#featureInstances, ...framework].map((instance) => instance.namespace)
      );
      const unknown = Object.keys(this.#serverState).filter((namespace) => !known.has(namespace));
      if (unknown.length > 0) {
        throw new BonsaiError(
          "UNKNOWN_SERVER_STATE",
          `serverState names no Feature: ${
            unknown.map((name) => `"${name}"`).join(", ")
          } (ADR-24 H5)`
        );
      }
    }

    // B.2, B.3, ADR-37: the categories of one instance per host and the perimeters
    // are reserved against the other roots of the host, before any effect.
    if (this.#document !== undefined && this.#adapters.length > 0) {
      this.#release = claimHost(
        this.#document,
        this,
        hostClaims(this.#adapters)
      );
    }

    try {
      this.#startRoot(framework);
    } catch (error) {
      this.#release(); // a root abandoned at startup reserves nothing (§2.5)
      throw error;
    }
  }

  // ── Phase 1 — kernel startup (§2.5, C.1) ─────────────────────────────
  #startRoot(framework: readonly Feature<any, any, any, any>[]): void {
    this.#root = new Root({
      causalBound: this.#causalBound,
      ...this.#traceSink(),
      ...(this.#traceLimit === undefined ? {} : { traceLimit: this.#traceLimit }),
      ...(this.#document === undefined ? {} : { document: this.#document })
    });
    // Features first (I56), then the adapters of the host, then the Foundation, then the other components.
    const adapters = this.#adapters.map(({ instance, namespace, params }) =>
      describeComponent(instance, {
        namespace,
        params,
        root: this.#root,
        document: this.#document,
        signal: this.#stop.signal
      })
    );
    const foundation = this.#foundation === null
      ? []
      : [describeComponent(new this.#foundation(), { anchor: this.#anchor })];
    this.#root.startFromManifest([
      ...[...this.#featureInstances, ...framework].map((instance) => {
        const serverState = this.#serverState;
        return serverState !== null &&
            Object.prototype.hasOwnProperty.call(serverState, instance.namespace)
          ? describeFeature(instance, { state: serverState[instance.namespace] })
          : describeFeature(instance);
      }),
      ...adapters,
      ...foundation,
      ...this.#components
    ]);
  }

  /** The communication root (one per Application, G6); `null` before start(). */
  get root(): Root | null {
    return this.#root;
  }

  /** The DevTools (ADR-40): with the option `devTools`, `null` otherwise. */
  get devTools(): TBonsaiDevTools | null {
    return this.#devTools?.devTools ?? null;
  }

  /** The sink of the trace: the option `onTrace`, then the listeners of the DevTools. */
  #traceSink(): { onTrace?: (entry: TTraceEntry) => void } {
    const own = this.#onTrace;
    const devTools = this.#devTools?.sink ?? null;
    if (devTools === null) return own === null ? {} : { onTrace: own };
    return {
      onTrace: (entry) => {
        try {
          own?.(entry);
        } finally {
          devTools(entry);
        }
      }
    };
  }

  /**
   * Removes the observers that Bonsai registered on the host (B.2). The model
   * is not destroyed: this is the only part of a stop that exists yet.
   */
  stop(): void {
    this.#stop.abort();
    this.#release();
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
            `TChannelToken<TChannel, "${ownNamespace}">\` (I73 — ADR-14)`,
          {
            suggestion:
              `Add \`static readonly channel = { namespace: "${ownNamespace}" }\` to the class.`
          }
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

import {
  bindEntityState,
  describeEntity,
  type Entity,
  type TAnyEntity,
  type TEntityEvent,
  type TEntityRecipe,
  type TJsonSerializable,
  type TMutationParams
} from "@bonsai/entity";
import { BonsaiError, hardInvariant } from "@bonsai/error";
import type {
  TChannelDefinition,
  TChannelToken,
  TManifestEntry,
  TReadContext,
  TUnitContext
} from "@bonsai/kernel";
import type {
  TFeatureDependencies,
  TNoFeatureDependencies,
  TValidFeatureDependencies
} from "./feature.dependencies.types";
import { DESCRIBE } from "./feature.description";
import type {
  TFeatureContext,
  TFeatureQueryContext
} from "./handlers/feature.handler-contexts.types";
import { assertValidNamespace } from "./namespace/feature.namespace-check";

/** Name of the local message a Feature sends itself after a mutation (I96). */
const ENTITY_UPDATED = "entityUpdated";

const lowerFirst = (text: string): string => text[0]!.toLowerCase() + text.slice(1);

// ─── Feature abstract class ──────────────────────────────────────────────────

/**
 * Feature — business unit parameterised by its Entity class, its Channel
 * contract and its namespace.
 *
 * Type parameters:
 *   - `TEntity`     : the Entity class (ADR-09 — encodes I22 at type level)
 *   - `TChannel` : the contract of its own Channel — command, event and
 *                     request types (ADR-14 — I74, I76). Defaults to
 *                     `TChannelDefinition` (all lanes `Record<string, unknown>`)
 *                     for untyped use.
 *   - `TSelfNamespace` : the namespace this Feature expects to be registered
 *                     under in the application manifest (ADR-08 — I72).
 *                     Defaults to `string` for unparameterised subclasses.
 *   - `TDependencies`  : the Channels it listens to, queries and depends on at
 *                     startup (P2, D16 — I2, I17, C.1), declared once as a
 *                     constant and returned by `get dependencies()`. Every
 *                     handler context is typed by it: `context.query` accepts
 *                     only the queried tokens. Defaults to no dependency.
 *
 * **The namespace is not declared on the class** (no `static namespace`,
 * ADR-08 — I68). It is:
 *   - injected by the constructor (immutable from construction)
 *   - derived from the application manifest key (source of truth — I69)
 *   - checked at compile time by `StrictManifest<TManifest>` through `satisfies`
 *   - checked at runtime by `assertValidNamespace()` (safety net — I71)
 *
 * **The Events a Feature may emit are declared on its `static readonly
 * channel` token** (`events`, D16): the kernel refuses an emission that was
 * not declared.
 */
export abstract class Feature<
  // ADR-12, I104: every intent of the Entity starts with the Feature's namespace.
  TEntity extends Entity<TJsonSerializable, `${TSelfNamespace}:${string}`> = TAnyEntity,
  TChannel extends TChannelDefinition = TChannelDefinition,
  TSelfNamespace extends string = string,
  TDependencies extends TValidFeatureDependencies<TDependencies> = TNoFeatureDependencies
> {
  /**
   * Dependencies of this Feature (P2, D16): the Channels it listens to
   * (`listens` — C3, I2), queries (`queries` — C5, I17) and queries during its
   * own initial unit (`dependsOn` — C.1). Nothing else is reachable: the
   * kernel refuses a Query towards an undeclared Channel
   * (`UNDECLARED_DEPENDENCY`).
   *
   * **Instance** declaration (`abstract get`, ADR-09): every concrete Feature
   * MUST implement it (TS2515 otherwise), returning exactly `TDependencies`.
   */
  abstract get dependencies(): TDependencies;

  readonly #namespace: TSelfNamespace;
  #entity: TEntity | null = null;

  // ─── Constructor ───────────────────────────────────────────────────────

  /**
   * Creates a Feature bound to the given namespace.
   *
   * Called only by `Application.start()`, which passes the manifest key.
   *
   * @throws `BonsaiNamespaceError` when the namespace is invalid or reserved.
   */
  constructor(namespace: TSelfNamespace) {
    // A class provided by the framework (static `framework`, e.g. the router) may take a reserved namespace.
    // The Application manifest still refuses a reserved key: only the Application instantiates it (I71).
    assertValidNamespace(namespace, {
      framework: (new.target as { framework?: boolean }).framework === true
    });
    this.#namespace = namespace;
  }

  // ─── Abstract ──────────────────────────────────────────────────────────

  /**
   * Feature → concrete Entity binding (ADR-09).
   *
   * Every concrete Feature MUST provide this getter returning its Entity
   * constructor. The return type is TEntity (the concrete class), so
   * `this.entity` is typed without a cast.
   */
  protected abstract get Entity(): new () => TEntity;

  // ─── Public API ────────────────────────────────────────────────────────

  /**
   * Namespace of this instance — immutable, set by the constructor.
   */
  get namespace(): TSelfNamespace {
    return this.#namespace;
  }

  /**
   * Access to the Entity description and read methods (I6 — exclusive owner).
   * `protected`: only the Feature and its subclasses reach it. Its `state` is
   * readable only inside a handler; mutation goes through `context.mutate`.
   */
  protected get entity(): TEntity {
    if (this.#entity === null) {
      throw new BonsaiError(
        "NOT_STARTED",
        `"${this.#namespace}": the Entity exists only once the Feature is started by its Application (I94).`
      );
    }
    return this.#entity;
  }

  // ─── Lifecycle hooks ───────────────────────────────────────────────────

  /**
   * Hook called inside the startup unit, after the Entity exists (I56).
   * Override it in subclasses. It receives the same context as a handler.
   */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  onInit(_context: TFeatureContext<TChannel, TEntity, TDependencies>): void {
    // Default no-op — subclasses override
  }

  // ─── Framework description (internal) ──────────────────────────────────

  [DESCRIBE](): TManifestEntry {
    const namespace = this.#namespace;

    // I22 — 1:1 Entity creation through the Entity getter (ADR-09)
    const EntityClass = this.Entity;
    const entity = new EntityClass();
    this.#entity = entity;
    const definition = describeEntity(entity);

    const methods = this.#methodNames();
    this.#checkEntityHandlers(methods, definition.initial);

    const token = (this.constructor as { channel?: TChannelToken<TChannelDefinition> }).channel;
    const events = token?.events ?? [];

    const commands: Record<string, (payload: unknown, context: TUnitContext) => void> = {};
    const queries: Record<string, (params: unknown, context: TReadContext) => unknown> = {};
    const listens: Array<
      {
        namespace: string;
        event: string;
        handler: (payload: unknown, context: TUnitContext) => void;
      }
    > = [];
    const self = this as unknown as Record<string, (...args: unknown[]) => unknown>;

    // Handler auto-discovery (I48)
    for (const method of methods) {
      let match = method.match(/^on([A-Z][a-zA-Z]*)Command$/);
      if (match) {
        commands[lowerFirst(match[1]!)] = (payload, context) =>
          this.#run(context, () => self[method]!(payload, this.#featureContext(context)));
        continue;
      }
      match = method.match(/^on([A-Z][a-zA-Z]*)Query$/);
      if (match) {
        queries[lowerFirst(match[1]!)] = (params, context) =>
          this.#run(context, () => self[method]!(params, this.#queryContext(context)));
      }
    }

    const dependencies: TFeatureDependencies = this.dependencies;

    // Subscriptions to the declared external Channels, Features and adapters (C3, I2, I48)
    for (
      const external of [...(dependencies.listens ?? []), ...(dependencies.adapters?.listens ?? [])]
    ) {
      const channelPascal = external.namespace[0]!.toUpperCase() + external.namespace.slice(1);
      const prefix = `on${channelPascal}`;
      for (const method of methods) {
        if (!method.startsWith(prefix) || !method.endsWith("Event")) continue;
        const eventPascal = method.slice(prefix.length, -"Event".length);
        if (eventPascal.length === 0) continue;
        listens.push({
          namespace: external.namespace,
          event: lowerFirst(eventPascal),
          handler: (payload, context) =>
            this.#run(context, () => self[method]!(payload, this.#featureContext(context)))
        });
      }
    }

    return {
      name: namespace,
      channel: { namespace, events, commands, queries },
      queriedNamespaces: [
        ...(dependencies.queries ?? []),
        ...(dependencies.adapters?.queries ?? [])
      ]
        .map((token) => token.namespace),
      listens,
      locals: {
        [ENTITY_UPDATED]: (event, context) =>
          this.#run(
            context,
            () => this.#dispatchEntityEvent(event as TEntityEvent, this.#featureContext(context))
          )
      },
      entity: definition,
      init: (context) => this.#run(context, () => this.onInit(this.#featureContext(context))),
      dependsOn: (dependencies.dependsOn ?? []).map((token) => token.namespace)
    };
  }

  // ─── Private ───────────────────────────────────────────────────────────

  /**
   * Names of the methods declared on the concrete class and its ancestors up
   * to `Feature` (I48). A subclass that overrides one handler keeps those it
   * inherits; the most derived implementation is the one called.
   */
  #methodNames(): string[] {
    const names = new Set<string>();
    for (
      let prototype = Object.getPrototypeOf(this) as object | null;
      prototype !== null && prototype !== Feature.prototype;
      prototype = Object.getPrototypeOf(prototype) as object | null
    ) {
      for (const name of Object.getOwnPropertyNames(prototype)) names.add(name);
    }
    return [...names];
  }

  /**
   * Binds the Entity to the kernel's current state for the duration of a
   * handler, so that its read methods see the state of the running unit.
   */
  #run<TResult>(context: TReadContext, action: () => TResult): TResult {
    const entity = this.#entity!;
    const restore = bindEntityState(entity, () => context.state());
    try {
      return action();
    } finally {
      restore();
    }
  }

  #queryContext(context: TReadContext): TFeatureQueryContext<TDependencies> {
    // The tokens are restricted by the type (P2, I17); the kernel checks the namespace again.
    const query = (
      token: { readonly namespace: string },
      name: string,
      params: unknown
    ): unknown =>
      context.query(
        token.namespace,
        name,
        params
      );
    return {
      cause: context.cause,
      query: query as TFeatureQueryContext<TDependencies>["query"]
    };
  }

  #featureContext(context: TUnitContext): TFeatureContext<TChannel, TEntity, TDependencies> {
    const mutate = (
      intent: string,
      paramsOrRecipe: TMutationParams | TEntityRecipe<any>,
      maybeRecipe?: TEntityRecipe<any>
    ): TEntityEvent<any> | null => {
      const params = typeof paramsOrRecipe === "function" ? null : paramsOrRecipe;
      const recipe = typeof paramsOrRecipe === "function" ? paramsOrRecipe : maybeRecipe!;
      const change = context.mutate<any>(recipe);
      if (change === null) return null; // no-op: no notification
      const event: TEntityEvent<any> = {
        intent,
        payload: params?.payload,
        context: context.cause,
        // Keys derived from the first path segment of each patch (I97)
        changedKeys: [...new Set(change.patches.map((patch) => String(patch.path[0])))],
        patches: [...change.patches],
        inversePatches: [...change.inversePatches],
        previousState: change.previous,
        nextState: change.next,
        timestamp: Date.now()
      };
      // The notification is a deferred local message (G5, D8).
      context.local(ENTITY_UPDATED, event);
      return event;
    };
    // The tokens are restricted by the type (ADR-36, D17); checked again here, a
    // Feature addressing a Command elsewhere than to a declared adapter of the domain.
    const triggered = new Set(
      ((this.dependencies as TFeatureDependencies).adapters?.triggers ?? []).map((token) =>
        token.namespace
      )
    );
    const trigger = (
      token: { readonly namespace: string },
      command: string,
      payload: unknown
    ): void => {
      if (!triggered.has(token.namespace)) {
        throw new BonsaiError(
          "UNDECLARED_DEPENDENCY",
          `Feature "${this.#namespace}" addresses "${token.namespace}:${command}" without declaring it ` +
            `in \`adapters.triggers\`. A Feature commands only the adapters of the domain it declares (D17).`
        );
      }
      context.trigger(
        token.namespace,
        command,
        payload
      );
    };
    const featureContext = {
      ...this.#queryContext(context),
      emit: (event, payload) => context.emit(event, payload),
      mutate: mutate as TFeatureContext<TChannel, TEntity, TDependencies>["mutate"]
    } as TFeatureContext<TChannel, TEntity, TDependencies>;
    // Present only when the Feature commands an adapter of the domain: otherwise it commands nothing (D17).
    return triggered.size > 0
      ? { ...featureContext, trigger: trigger as typeof featureContext.trigger }
      : featureContext;
  }

  /**
   * Runtime safety net: an `on<Key>EntityUpdated` method whose `<Key>`
   * matches no key of the Entity state → bootstrap error (I96).
   */
  #checkEntityHandlers(methods: string[], initial: TJsonSerializable): void {
    const stateKeys = new Set(Object.keys(initial as object));
    for (const method of methods) {
      const match = method.match(/^on([A-Z][a-zA-Z]*)EntityUpdated$/);
      if (!match || match[1] === "Any") continue;
      const key = lowerFirst(match[1]!);
      hardInvariant(stateKeys.has(key), {
        message:
          `Feature "${this.#namespace}" declares entity handler "${method}" for unknown key "${key}"`,
        invariant: "I96",
        component: this.#namespace
      });
    }
  }

  /**
   * Routes a `TEntityEvent` to the per-key handlers (alphabetical order of
   * `changedKeys`), then to the catch-all, when present (I96).
   */
  #dispatchEntityEvent(
    event: TEntityEvent,
    context: TFeatureContext<TChannel, TEntity, TDependencies>
  ): void {
    const self = this as unknown as Record<string, (...args: unknown[]) => void>;

    for (const key of [...event.changedKeys].sort()) {
      const handlerName = `on${key[0]!.toUpperCase()}${key.slice(1)}EntityUpdated`;
      if (typeof self[handlerName] !== "function") continue;
      const keyPatches = event.patches.filter((patch) => String(patch.path[0]) === key);
      const previous = (event.previousState as Record<string, unknown>)[key];
      const next = (event.nextState as Record<string, unknown>)[key];
      self[handlerName](
        previous,
        next,
        keyPatches,
        context
      );
    }

    if (typeof self["onAnyEntityUpdated"] === "function") {
      self["onAnyEntityUpdated"](event, context);
    }
  }
}

import { BonsaiError } from "@bonsai/error";
import {
  mergeConsumedChannels,
  type TConsumedChannels,
  type TFeatureContract
} from "@bonsai/feature";
import { partElement, type TResourceHandle, type TUnitContext } from "@bonsai/kernel";
import { eventContextOf, factContextOf, localContextOf } from "../handlers/view.handler-contexts";
import { declaredMethodNames, localHandlerName } from "../handlers/view.handler-names";
import type { TEventContext, TFactContext } from "../handlers/view.handlers.types";
import { LocalStateHolder } from "../local/view.local-state";
import type { TLocalState } from "../local/view.local.types";
import type { TProjectionNode } from "../projection/view.projection.types";
import type { TViewTemplates } from "../render/view.template-bindings.types";
import { checkTemplates, type TDeclaredTemplates } from "../render/view.template-check";
import type { TCheckedBinding } from "../render/view.template-check.types";
import { projectBindings } from "../render/view.template-project";
import type { ExtractElement, TUIContract, TUIElements } from "../ui/view.ui-contract.types";
import type { TViewContract } from "../view.contract.types";
import { refuseAttributedContent, uiElementOf } from "./view.part-elements";
import { sealPart } from "./view.part-seal";
import type { TPartOptions, TPartRuntime } from "./view.part.types";

/** @internal Reads the declarations of a part and gives the description its runtime. */
export const DESCRIBE_PART = Symbol("bonsai.describePart");
/** @internal Creation parameters of a part: the View's from its Composer, a Behavior's from `with()`. */
export const PART_PARAMS = Symbol("bonsai.partParams");

/**
 * What a View and its Behaviors share (ADR-21): declarations of the same form
 * (`features`, `uiEvents`, `uiElements`, `localState`, `templates`), projection
 * on their own keys, a confined part of the local state (ADR-17) and the
 * handler context machinery. Not exported: a part is either a View or a Behavior.
 *
 * @internal
 */
export abstract class PresentationPart<TContract extends TViewContract = TViewContract> {
  /** The unit context of the handler being run, for `getUI` and `params`. */
  #current: TUnitContext | null = null;
  #selectors: Readonly<Record<string, string>> = {};
  /** Keys covered by a template binding (`root` covers the whole part), I41. */
  #templated: ReadonlySet<string> = new Set();
  /** The host View covers its whole part with `templates.root`: this part projects nothing. */
  #hostRoot = false;
  /**
   * Last output projected by each binding: confined local state of the View
   * (16.5), journaled so that a failed unit restores it (G7).
   */
  readonly #projected = new Map<string, unknown>();
  /** Nodes located by `setup()`, per container; read and written only at engagement (C.3). */
  readonly #nodes = new WeakMap<Element, unknown>();
  /** This part of the local state of the View (16.5, ADR-17): journaled, ended with the View (T3). */
  readonly #local = new LocalStateHolder(this.constructor.name);
  #bindings: readonly TCheckedBinding[] = [];

  // ─── Abstract: sources of truth (ADR-14 / I81) ──────────────────────

  /** Features: Events it listens to, Queries it asks, Commands it addresses. */
  abstract get features(): TContract["features"];

  /**
   * Adapters of the host (ADR-36): same shape as `features`, kept apart so
   * that the code says which Channels belong to the host. None by default.
   */
  get adapters(): TContract["adapters"] {
    return {} as TContract["adapters"];
  }

  /** UI keys with their element subtype and the host events they declare. */
  abstract get uiEvents(): TContract["ui"];

  /** CSS selector of each UI key, resolved inside the View's part. */
  abstract get uiElements(): TUIElements<TContract["ui"]>;

  // ─── Optional declarations ──────────────────────────────────────────

  /**
   * Template bindings (ADR-26): for each zone, the template, the declared
   * Query that feeds it and the Events that re-run it. `null` (default): no
   * template. Projected when the View is created, then after each Event of
   * an `on`, unless the output is shallow-equal to the last one projected.
   */
  get templates(): TViewTemplates<TContract> {
    return null;
  }

  /**
   * Initial local state (ADR-17), typed by `TContract["local"]`. Evaluated
   * once, when the View is created, in the unit of its creator (§2.5); the
   * handlers then read it by `context.local` and change it by
   * `context.updateLocal(recipe)`. Without a `local` in the contract: none.
   */
  get localState(): TContract["local"] {
    return {} as TContract["local"];
  }

  // ─── Handler-only API ───────────────────────────────────────────────

  /** Creation parameters, frozen (6.2, A3.d). Only inside a handler. */
  protected get params(): Readonly<TContract["params"]> {
    return this[PART_PARAMS](this.#unit("params")) as Readonly<TContract["params"]>;
  }

  /**
   * I39 — typed projection on a UI key. Every operation is *prepared*: it is
   * engaged after the unit validates (C.3). Only inside a handler.
   */
  getUI<TKey extends keyof TContract["ui"] & string>(
    key: TKey
  ): TProjectionNode<ExtractElement<TContract["ui"][TKey]>> {
    const context = this.#unit(`getUI("${key}")`);
    if (this.#templated.has(key) || this.#templated.has("root") || this.#hostRoot) {
      throw new BonsaiError(
        "TEMPLATE_OWNED_KEY",
        `UI key "${key}" is covered by a template binding; getUI() cannot write there (I41).`,
        {
          component: this.constructor.name,
          suggestion: "Project this zone through its template, or remove the binding."
        }
      );
    }
    // ADR-46: `root` is the element of the part itself, whatever its selector.
    const isRoot = key === "root";
    const selector = isRoot ? "" : this.#selectors[key];
    if (selector === undefined) {
      throw new BonsaiError(
        "UNKNOWN_UI_KEY",
        `Unknown UI key "${key}". Declared keys: ${Object.keys(this.#selectors).join(", ")}`
      );
    }
    const part = context.resolve(context.designation()!);
    const component = this.constructor.name;
    const write = (label: string, apply: (element: HTMLElement) => void): void => {
      context.project(
        part,
        `${key}.${label}`,
        (root) =>
          apply(
            isRoot ? root as HTMLElement : uiElementOf({ part: root, key, selector, component })
          )
      );
    };
    // ADR-47: each write first compares the value in place, so that re-projecting
    // what is already there (the HTML of the server, at adoption) changes nothing (H4).
    return {
      text: (value) => {
        const guarded = `ui.${key}.text()`;
        // I32: refused in the handler when the part is materialized, so that the unit fails (G7).
        context.checkPart(part, (root) => {
          const element = isRoot ? root : partElement(root, selector);
          if (element !== null) {
            refuseAttributedContent({ node: element, write: guarded, component });
          }
        });
        write("text", (element) => {
          refuseAttributedContent({ node: element, write: guarded, component });
          if (element.textContent !== value) element.textContent = value;
        });
      },
      attribute: (name, value) =>
        write(`attr:${name}`, (element) => {
          if (element.getAttribute(name) !== value) element.setAttribute(name, value);
        }),
      toggleClass: (className, force) =>
        write(`class:${className}`, (element) => {
          // With `force`, the DOM leaves a class already in the requested state untouched.
          element.classList.toggle(className, force);
        }),
      visible: (show) =>
        write("visible", (element) => {
          const display = show ? "" : "none";
          if (element.style.display !== display) element.style.display = display;
        }),
      style: (property, value) =>
        write(`style:${property}`, (element) => {
          if (element.style.getPropertyValue(property) !== value) {
            element.style.setProperty(property, value);
          }
        })
    };
  }

  // ─── Description (internal) ────────────────────────────────────────

  /** @internal Creation parameters of the part, given the unit context. */
  abstract [PART_PARAMS](context: TUnitContext): Readonly<Record<string, unknown>>;

  /** @internal Reads the declarations once (I81) and returns what the description drives. */
  [DESCRIBE_PART](options: TPartOptions, base: object): TPartRuntime {
    sealPart(this, this.constructor.name);
    const features = mergeConsumedChannels(
      this.features as TConsumedChannels,
      this.adapters as TConsumedChannels,
      this.constructor.name
    ) as TFeatureContract;
    const uiEvents = this.uiEvents as TUIContract;
    const selectors = this.uiElements as Readonly<Record<string, string>>;
    this.#selectors = selectors;
    this.#hostRoot = options.hostRoot;
    const bindings = checkTemplates({
      declared: this.templates as TDeclaredTemplates | null,
      features,
      selectors,
      initial: options.initial,
      allowRoot: options.allowRoot,
      component: this.constructor.name
    });
    this.#templated = new Set(bindings.map((binding) => binding.key));
    this.#bindings = bindings;
    return {
      name: this.constructor.name,
      features,
      uiEvents,
      selectors,
      bindings,
      methods: declaredMethodNames(this, base),
      receiver: this as unknown as Record<string, (...args: unknown[]) => void>,
      run: (context, action) => this.#run(context, action),
      startLocal: (context) => this.#run(context, () => this.#startLocal()),
      snapshot: () => this.#local.value,
      notify: (context, before) => this.#notify(context, before),
      project: (
        context,
        checked,
        creation,
        part
      ) =>
        this.#projectBindings(
          context,
          checked,
          creation,
          part
        ),
      eventContext: (context) => this.#eventContext(context),
      factContext: (context) => this.#factContext(context)
    };
  }

  // ─── Private ───────────────────────────────────────────────────────

  /** One projection pass on bindings, over the part's confined state. */
  #projectBindings(
    context: TUnitContext,
    bindings: readonly TCheckedBinding[],
    creation: boolean,
    part?: TResourceHandle
  ): void {
    projectBindings({
      context,
      bindings,
      creation,
      state: {
        projected: this.#projected,
        nodes: this.#nodes,
        selectors: this.#selectors,
        component: this.constructor.name,
        local: () => this.#local.value,
        params: () => this[PART_PARAMS](context)
      },
      ...(part === undefined ? {} : { part })
    });
  }

  /** Evaluates `localState` and checks the `local` keys of the bindings against it (ADR-17). */
  #startLocal(): void {
    this.#local.start(this.localState as TLocalState);
    const keys = Object.keys(this.#local.value!);
    for (const binding of this.#bindings) {
      const unknown = binding.local.filter((key) => !keys.includes(key));
      if (unknown.length > 0) {
        throw new BonsaiError(
          "UNDECLARED_LOCAL_KEY",
          `templates.${binding.key} is re-run by the local keys ${unknown.join(", ")}, ` +
            `which localState does not declare.`,
          {
            component: this.constructor.name,
            suggestion: "Declare these keys in localState, or remove them from `local`."
          }
        );
      }
    }
  }

  /** N1 — one callback per key changed since `before`, update refused meanwhile (ADR-17). */
  #notify(context: TUnitContext, before: TLocalState | null): ReadonlySet<string> {
    const changes = this.#local.changesSince(before);
    if (changes.length > 0) {
      const receiver = this as unknown as Record<string, unknown>;
      this.#run(context, () =>
        this.#local.notifying(() => {
          for (const { key, previous, actual } of changes) {
            const callback = receiver[localHandlerName(key)];
            if (typeof callback === "function") {
              callback.call(
                this,
                { actual, previous },
                localContextOf<TContract>(context, this.#local)
              );
            }
          }
        }));
    }
    return new Set(changes.map((change) => change.key));
  }

  #unit(operation: string): TUnitContext {
    if (this.#current === null) {
      throw new BonsaiError(
        "OUTSIDE_HANDLER",
        `${operation} is usable only inside a handler of the View (C.3)`
      );
    }
    return this.#current;
  }

  /** Makes the unit context available to `getUI` and `params` while a handler runs. */
  #run<TResult>(context: TUnitContext, action: () => TResult): TResult {
    const previous = this.#current;
    this.#current = context;
    try {
      return action();
    } finally {
      this.#current = previous;
    }
  }

  // These two only delegate: their return types are where `TContract` is
  // inferred from a View or a Behavior (`TViewParamsOf`, `View<infer C>`).
  #eventContext(context: TUnitContext): TEventContext<TContract> {
    return eventContextOf<TContract>(context, this.#local);
  }

  #factContext(context: TUnitContext): TFactContext<TContract> {
    return factContextOf<TContract>(context, this.#local);
  }
}

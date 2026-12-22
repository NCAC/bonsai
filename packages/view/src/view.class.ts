import { BonsaiError } from "@bonsai/error";
import type { TFeatureContract } from "@bonsai/feature";
import {
  DESCRIBE,
  type TComponentDeclaration,
  type TResourceHandle,
  type TUnitContext
} from "@bonsai/kernel";
import { eventContextOf, factContextOf, localContextOf } from "./handlers/view.handler-contexts";
import { declaredMethodNames, localHandlerName } from "./handlers/view.handler-names";
import type { TEventContext, TFactContext } from "./handlers/view.handlers.types";
import { LocalStateHolder } from "./local/view.local-state";
import type { TLocalState } from "./local/view.local.types";
import type { TProjectionNode } from "./projection/view.projection.types";
import type { TViewTemplates } from "./render/view.template-bindings.types";
import { checkTemplates, type TDeclaredTemplates } from "./render/view.template-check";
import type { TCheckedBinding } from "./render/view.template-check.types";
import { projectBindings } from "./render/view.template-project";
import type { ExtractElement, TUIContract, TUIElements } from "./ui/view.ui-contract.types";
import type { TViewContract, TViewSlotDeclaration } from "./view.contract.types";
import { describeView } from "./view.description";

/**
 * View — presentation layer parameterised by a single generic: `TViewContract`.
 *
 * ```ts
 * class CartView
 *   extends View<TCartViewContract>
 *   implements TViewCallbacks<TCartViewContract>
 * {
 *   get features()   { return cartViewFeatures; }
 *   get uiEvents()   { return cartViewUiEvents; }
 *   get uiElements() { return cartViewUiElements; }
 *   get template()   { return `<button data-ui="addButton">Add</button><span data-ui="itemCount"></span>`; }
 *
 *   onAddButtonClick(_fact: TFact, context: TFactContext<TCartViewContract>): void {
 *     context.trigger("cart:addItem", { productId: "p1", quantity: 1, price: 10 });
 *   }
 *   onCartItemAddedEvent(payload: { item: TCartItem }, context: TEventContext<TCartViewContract>): void {
 *     this.getUI("itemCount").text(String(context.query("cart:itemCount", null)));
 *   }
 * }
 * ```
 */
export abstract class View<TContract extends TViewContract = TViewContract> {
  /** The unit context of the handler being run, for `getUI` and `params`. */
  #current: TUnitContext | null = null;
  #selectors: Readonly<Record<string, string>> = {};
  /** Keys covered by a template binding (`root` covers the whole part), I41. */
  #templated: ReadonlySet<string> = new Set();
  /**
   * Last output projected by each binding: confined local state of the View
   * (16.5), journaled so that a failed unit restores it (G7).
   */
  readonly #projected = new Map<string, unknown>();
  /** Nodes located by `setup()`, per container; read and written only at engagement (C.3). */
  readonly #nodes = new WeakMap<Element, unknown>();
  /** Local state of the View (16.5, ADR-17): journaled, ended with the instance (T3). */
  readonly #local = new LocalStateHolder(this.constructor.name);
  /** Template bindings checked at description, for the passes the local state triggers. */
  #bindings: readonly TCheckedBinding[] = [];

  // ─── Abstract: sources of truth (ADR-14 / I81) ──────────────────────

  /** Features: Events it listens to, Queries it asks, Commands it addresses. */
  abstract get features(): TContract["features"];

  /** UI keys with their element subtype and the host events they declare. */
  abstract get uiEvents(): TContract["ui"];

  /** CSS selector of each UI key, resolved inside the View's part. */
  abstract get uiElements(): TUIElements<TContract["ui"]>;

  // ─── Optional declarations ──────────────────────────────────────────

  /** Initial content of the part (HTML). Projected when the part exists. */
  get template(): string {
    return "";
  }

  /**
   * Slots of the part and their Composers (Composer §1.3). Keys are disjoint
   * from the UI keys; each slot selector matches exactly one element of the
   * part, in the content produced by `template`.
   */
  get composers(): Readonly<Record<string, TViewSlotDeclaration>> {
    return {};
  }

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

  /** Creation parameters given by the Composer, frozen (6.2). Only inside a handler. */
  protected get params(): Readonly<TContract["params"]> {
    return (this.#unit("params").params<TContract["params"]>() ?? {}) as Readonly<
      TContract["params"]
    >;
  }

  /**
   * I39 — typed projection on a UI key. Every operation is *prepared*: it is
   * engaged after the unit validates (C.3). Only inside a handler.
   */
  getUI<TKey extends keyof TContract["ui"] & string>(
    key: TKey
  ): TProjectionNode<ExtractElement<TContract["ui"][TKey]>> {
    const context = this.#unit(`getUI("${key}")`);
    if (this.#templated.has(key) || this.#templated.has("root")) {
      throw new BonsaiError(
        "TEMPLATE_OWNED_KEY",
        `UI key "${key}" is covered by a template binding; getUI() cannot write there (I41).`,
        {
          component: this.constructor.name,
          suggestion: "Project this zone through its template, or remove the binding."
        }
      );
    }
    const selector = this.#selectors[key];
    if (selector === undefined) {
      throw new BonsaiError(
        "UNKNOWN_UI_KEY",
        `Unknown UI key "${key}". Declared keys: ${Object.keys(this.#selectors).join(", ")}`
      );
    }
    const part = context.resolve(context.designation()!);
    const write = (label: string, apply: (element: HTMLElement) => void): void => {
      context.project(
        part,
        `${key}.${label}`,
        (root) => {
          const element = root.querySelector(selector) as HTMLElement | null;
          if (element === null) {
            throw new BonsaiError(
              "UI_ELEMENT_NOT_FOUND",
              `UI element "${key}" not found with selector "${selector}" in the part`
            );
          }
          apply(element);
        }
      );
    };
    return {
      text: (value) =>
        write("text", (element) => {
          element.textContent = value;
        }),
      attribute: (name, value) =>
        write(`attr:${name}`, (element) => {
          element.setAttribute(name, value);
        }),
      toggleClass: (className, force) =>
        write(`class:${className}`, (element) => {
          element.classList.toggle(className, force);
        }),
      visible: (show) =>
        write("visible", (element) => {
          element.style.display = show ? "" : "none";
        }),
      style: (property, value) =>
        write(`style:${property}`, (element) => {
          element.style.setProperty(property, value);
        })
    };
  }

  // ─── Kernel description (internal) ─────────────────────────────────

  /** @internal Description given to the kernel by the Composer that creates the View. */
  [DESCRIBE](): TComponentDeclaration {
    const features = this.features as TFeatureContract;
    const uiEvents = this.uiEvents as TUIContract;
    const selectors = this.uiElements as Readonly<Record<string, string>>;
    this.#selectors = selectors;
    const initial = this.template;
    const bindings = this.#checkTemplates(
      features,
      selectors,
      initial
    );
    return describeView({
      component: this.constructor.name,
      features,
      uiEvents,
      selectors,
      initial,
      bindings,
      composers: () => this.composers,
      methods: declaredMethodNames(this, View.prototype),
      receiver: this as unknown as Record<string, (...args: unknown[]) => void>,
      run: (context, action) => this.#run(context, action),
      handle: (
        context,
        action,
        rerun
      ) =>
        this.#handle(
          context,
          action,
          rerun
        ),
      startLocal: () => this.#startLocal(),
      eventContext: (context) => this.#eventContext(context),
      factContext: (context) => this.#factContext(context),
      projectBindings: (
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
        )
    });
  }

  // ─── Private ───────────────────────────────────────────────────────

  /** Reads `templates` once, checks it against the contract and records the keys it covers (I41). */
  #checkTemplates(
    features: TFeatureContract,
    selectors: Readonly<Record<string, string>>,
    initial: string
  ): TCheckedBinding[] {
    const checked = checkTemplates({
      declared: this.templates as TDeclaredTemplates | null,
      features,
      selectors,
      initial,
      component: this.constructor.name
    });
    this.#templated = new Set(checked.map((binding) => binding.key));
    this.#bindings = checked;
    return checked;
  }

  /** One projection pass on bindings, over the View's confined state. */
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
        local: () => this.#local.value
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

  /**
   * Runs a handler, then the reactions to the local state it changed (ADR-17):
   * one N1 callback per changed key, then one pass on `rerun` and on every
   * binding that declares a changed key, in declaration order.
   */
  #handle(
    context: TUnitContext,
    action: () => void,
    rerun: readonly TCheckedBinding[]
  ): void {
    this.#run(context, () => {
      const before = this.#local.value;
      action();
      const changes = this.#local.changesSince(before);
      if (changes.length > 0) {
        const receiver = this as unknown as Record<string, unknown>;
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
        });
      }
      const changed = new Set(changes.map((change) => change.key));
      const bindings = this.#bindings.filter((binding) =>
        rerun.includes(binding) || binding.local.some((key) => changed.has(key))
      );
      if (bindings.length > 0) {
        this.#projectBindings(
          context,
          bindings,
          false
        );
      }
    });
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

  // These two stay on the class although they only delegate: their return types are the
  // places where `TContract` is inferred from a View (`TViewParamsOf`, `View<infer C>`).
  #eventContext(context: TUnitContext): TEventContext<TContract> {
    return eventContextOf<TContract>(context, this.#local);
  }

  #factContext(context: TUnitContext): TFactContext<TContract> {
    return factContextOf<TContract>(context, this.#local);
  }
}

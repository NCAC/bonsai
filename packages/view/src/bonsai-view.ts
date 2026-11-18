/**
 * @bonsai/view — View base class (ADR-14, migration lot M6.2)
 *
 * A View projects the domain onto the part of the document its Composer
 * attributed to it. It is a child of a Composer only (D11).
 *
 * Every handler receives a context as its second argument (D18):
 *   - `on{UiKey}{DomEvent}(fact, context: TFactContext)` — a fact of the host
 *     admitted in the View's part: `context.query` and `context.trigger`
 *   - `on{Ns}{Event}Event(payload, context: TEventContext)` — an Event of a Feature:
 *     `context.query` only. No `trigger`: an Event grants no right to command.
 *
 * A handler runs inside a validation unit (G7). Its projections (`getUI(key)`)
 * are *prepared* during the unit and engaged after it validates (C.3); a
 * handler therefore never reads the document.
 *
 * Declarations (read once, when the View is described to the kernel):
 *   1. `get features()`   — Features it listens to, queries and addresses
 *   2. `get uiEvents()`   — UI keys, their element subtype and host events
 *   3. `get uiElements()` — CSS selector of each key, inside the View's part
 *   4. `get template()`   — initial content of the part (HTML string; default empty)
 *   5. `get composers()`  — slots of the part and the Composer of each
 *   6. `get templates()`  — template bindings (N2/N3, ADR-26): the Query that
 *      feeds each zone and the Events that re-run it
 *
 * Removed with this lot: `this.trigger`, `this.request`, `mount()`, `onAttach()`,
 * and `TProjectionNode.element()` (a raw element contradicts I39 and cannot be
 * given before engagement).
 *
 * Invariants:
 *   I4  — A View NEVER has emit() — absent from the type
 *   I36 — A View never composes other Views directly (only declares Composers)
 *   I39 — DOM access only through getUI(key) or a template binding, as prepared effects
 *   I41 — A key covered by a template binding is not a target of getUI(key)
 *   I48 — Handlers are auto-discovered by naming convention
 *   I80 — No TChannelToken in the consumer public surface
 *   I81 — `features` / `uiEvents` / `uiElements` are the sources of truth
 *   I82 — Missing handler → compile error through `implements TViewCallbacks`;
 *         optional for an Event cited in the `on` of a template binding (ADR-26)
 *   I84 — A non-empty `events: [E, ...]` requires the matching DOM handlers
 *   I85 — `ui<TEl>()(events)` is the only TUIEntry helper (curried form)
 *   I86 — `events` is always present in TUIEntry (never optional)
 *   I87 — object key ≡ namespace of the referenced Feature
 *   I88 — Contract/Callbacks symmetry
 *   I89–I91 — events belong to TEventsFor<TEl> ⊆ keyof HTMLElementEventMap (ADR-15)
 *
 * Known limit (view.md §4.4): a projection receives the whole part, slot
 * contents included; writing there is forbidden by review, not by construction.
 *
 * @packageDocumentation
 */

import {
  DESCRIBE,
  type TComponentSpec,
  type TResourceHandle,
  type TUnitContext
} from "@bonsai/kernel";
import type { TFeatureContract } from "@bonsai/feature";
import { BonsaiError } from "@bonsai/error";
import type { TUIContract, TUIEntry, TUIElements, ExtractEl } from "./ui/view.ui-contract.types";
import type { TViewContract, TViewSlotDeclaration } from "./view.contract.types";
import { describeView } from "./view.description";
import { eventContextOf, factContextOf } from "./view.handler-contexts";
import type { TEventContext, TFactContext } from "./view.handlers.types";
import { declaredMethodNames } from "./view.handler-names";
import { projectBindings } from "./render/view.template-project";
import { checkTemplates, type TDeclaredTemplates } from "./render/view.template-check";
import type { TCheckedBinding } from "./render/view.template-check.types";
import type { TProjectionNode } from "./projection/view.projection.types";
import type { TViewTemplates } from "./render/view.template-bindings.types";

export { ProjectionList, type TProjectionListOptions } from "./projection-list";
export { ProjectionSwitch, type TSwitchCreate, type TSwitchSetup } from "./projection-switch";

// ─── UI contract module (ADR-14) ───────────────────────────────────────────

export type {
  TUIPointerEvents,
  TUIFocusEvents,
  TUIKeyboardEvents,
  TUIClipboardEvents,
  TUIDragEvents,
  TUIAnimationEvents,
  TUIBaseEvents,
  TUIFormValueEvents,
  TUIFormContainerEvents,
  TUIScrollEvents,
  TUIMediaEvents,
  TUIToggleEvents,
  TEventsFor
} from "./ui/view.dom-events.types";

export type {
  HasNoDuplicates,
  TUIEntry,
  TUIEntryOptions,
  TUIContract,
  TUIElements,
  ExtractEl,
  ExtractData
} from "./ui/view.ui-contract.types";
export { ui } from "./ui/view.ui-builder";
export type {
  TFact,
  TQueryContext,
  TFactContext,
  TEventContext,
  TDOMEventFor,
  TUIEntryHandlers,
  TUICallbacks,
  TEventCallbacks
} from "./view.handlers.types";
export type {
  TViewParams,
  TViewContract,
  TViewParamsOf,
  TViewClass,
  TViewSlotDeclaration
} from "./view.contract.types";

// ─── Projection (ADR-14, C.3) ───────────────────────────────────────────────
export type { TProjectionNode } from "./projection/view.projection.types";
export type {
  TProjectionTemplate,
  TQueryBinding,
  TBindingEvents,
  TStaticBinding,
  TTemplateBinding,
  TViewTemplates,
  TTemplateEvents,
  TBind,
  TViewCallbacks
} from "./render/view.template-bindings.types";
export { bind } from "./render/view.template-bind";

// ─── View abstract class (ADR-14) ─────────────────────────────────────────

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
 *     context.trigger("cart:addItem", { productId: "p1", qty: 1, price: 10 });
 *   }
 *   onCartItemAddedEvent(payload: { item: TCartItem }, context: TEventContext<TCartViewContract>): void {
 *     this.getUI("itemCount").text(String(context.query("cart:getItemCount", null)));
 *   }
 * }
 * ```
 */
export abstract class View<TVC extends TViewContract = TViewContract> {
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

  // ─── Abstract: sources of truth (ADR-14 / I81) ──────────────────────

  /** Features: Events it listens to, Queries it asks, Commands it addresses. */
  abstract get features(): TVC["features"];

  /** UI keys with their element subtype and the host events they declare. */
  abstract get uiEvents(): TVC["ui"];

  /** CSS selector of each UI key, resolved inside the View's part. */
  abstract get uiElements(): TUIElements<TVC["ui"]>;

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
  get templates(): TViewTemplates<TVC> {
    return null;
  }

  // ─── Handler-only API ───────────────────────────────────────────────

  /** Creation parameters given by the Composer, frozen (6.2). Only inside a handler. */
  protected get params(): Readonly<TVC["params"]> {
    return (this.#unit("params").params<TVC["params"]>() ?? {}) as Readonly<TVC["params"]>;
  }

  /**
   * I39 — typed projection on a UI key. Every operation is *prepared*: it is
   * engaged after the unit validates (C.3). Only inside a handler.
   */
  getUI<K extends keyof TVC["ui"] & string>(key: K): TProjectionNode<ExtractEl<TVC["ui"][K]>> {
    const c = this.#unit(`getUI("${key}")`);
    if (this.#templated.has(key) || this.#templated.has("root")) {
      throw new BonsaiError("TEMPLATE_OWNED_KEY", `UI key "${key}" is covered by a template binding; getUI() cannot write there (I41).`, {
        component: this.constructor.name,
        suggestion: "Project this zone through its template, or remove the binding."
      });
    }
    const selector = this.#selectors[key];
    if (selector === undefined) {
      throw new BonsaiError("UNKNOWN_UI_KEY", `Unknown UI key "${key}". Declared keys: ${Object.keys(this.#selectors).join(", ")}`);
    }
    const part = c.resolve(c.designation()!);
    const write = (label: string, apply: (el: HTMLElement) => void): void => {
      c.project(part, `${key}.${label}`, (root) => {
        const el = root.querySelector(selector) as HTMLElement | null;
        if (el === null) throw new BonsaiError("UI_ELEMENT_NOT_FOUND", `UI element "${key}" not found with selector "${selector}" in the part`);
        apply(el);
      });
    };
    return {
      text: (value) => write("text", (el) => { el.textContent = value; }),
      attr: (name, value) => write(`attr:${name}`, (el) => { el.setAttribute(name, value); }),
      toggleClass: (className, force) => write(`class:${className}`, (el) => { el.classList.toggle(className, force); }),
      visible: (show) => write("visible", (el) => { el.style.display = show ? "" : "none"; }),
      style: (property, value) => write(`style:${property}`, (el) => { el.style.setProperty(property, value); })
    };
  }

  // ─── Kernel description (internal) ─────────────────────────────────

  /** @internal Description given to the kernel by the Composer that creates the View. */
  [DESCRIBE](): TComponentSpec {
    const features = this.features as TFeatureContract;
    const uiEvents = this.uiEvents as TUIContract;
    const selectors = this.uiElements as Readonly<Record<string, string>>;
    this.#selectors = selectors;
    const initial = this.template;
    const bindings = this.#checkTemplates(features, selectors, initial);
    return describeView({
      component: this.constructor.name,
      features,
      uiEvents,
      selectors,
      initial,
      bindings,
      composers: () => this.composers,
      methods: declaredMethodNames(this, View.prototype),
      receiver: this as unknown as Record<string, (...argumentList: unknown[]) => void>,
      run: (context, action) => this.#run(context, action),
      eventContext: (context) => this.#eventContext(context),
      factContext: (context) => this.#factContext(context),
      projectBindings: (context, checked, creation, part) => this.#projectBindings(context, checked, creation, part)
    });
  }

  // ─── Private ───────────────────────────────────────────────────────

  /** Reads `templates` once, checks it against the contract and records the keys it covers (I41). */
  #checkTemplates(features: TFeatureContract, selectors: Readonly<Record<string, string>>, initial: string): TCheckedBinding[] {
    const checked = checkTemplates({
      declared: this.templates as TDeclaredTemplates | null,
      features,
      selectors,
      initial,
      component: this.constructor.name
    });
    this.#templated = new Set(checked.map((binding) => binding.key));
    return checked;
  }

  /** One projection pass on bindings, over the View's confined state. */
  #projectBindings(context: TUnitContext, bindings: readonly TCheckedBinding[], creation: boolean, part?: TResourceHandle): void {
    projectBindings({
      context,
      bindings,
      creation,
      state: { projected: this.#projected, nodes: this.#nodes, selectors: this.#selectors },
      ...(part === undefined ? {} : { part })
    });
  }

  #unit(operation: string): TUnitContext {
    if (this.#current === null) {
      throw new BonsaiError("OUTSIDE_HANDLER", `${operation} is usable only inside a handler of the View (C.3)`);
    }
    return this.#current;
  }

  /** Makes the unit context available to `getUI` and `params` while a handler runs. */
  #run<R>(c: TUnitContext, fn: () => R): R {
    const previous = this.#current;
    this.#current = c;
    try {
      return fn();
    } finally {
      this.#current = previous;
    }
  }

  // These two stay on the class although they only delegate: their return types are the
  // places where `TVC` is inferred from a View (`TViewParamsOf`, `View<infer C>`).
  #eventContext(context: TUnitContext): TEventContext<TVC> {
    return eventContextOf<TVC>(context);
  }

  #factContext(context: TUnitContext): TFactContext<TVC> {
    return factContextOf<TVC>(context);
  }
}

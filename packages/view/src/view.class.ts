import { BonsaiError } from "@bonsai/error";
import { DESCRIBE, type TComponentDeclaration, type TUnitContext } from "@bonsai/kernel";
import { Behavior } from "./behavior/behavior.class";
import { readBehaviors } from "./behavior/behavior.entries";
import type { TBehaviorEntry } from "./behavior/behavior.types";
import { DESCRIBE_PART, PART_PARAMS, PresentationPart } from "./part/view.part.class";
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
 *   get markup()     { return `<button data-ui="addButton">Add</button><span data-ui="itemCount"></span>`; }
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
export abstract class View<TContract extends TViewContract = TViewContract>
  extends PresentationPart<TContract>
{
  // ─── Optional declarations of the View only ─────────────────────────

  /**
   * Static markup of the part (HTML): the skeleton that places its UI keys,
   * its slots and the zones of its templates. Projected once, when the part
   * exists; what changes with the data goes through `templates`.
   */
  get markup(): string {
    return "";
  }

  /**
   * Slots of the part and their Composers (Composer §1.3). Keys are disjoint
   * from the UI keys; each slot selector matches exactly one element of the
   * part, in the content produced by `markup`.
   */
  get composers(): Readonly<Record<string, TViewSlotDeclaration>> {
    return {};
  }

  /**
   * Behaviors of the View (ADR-21), read once: a Behavior class, or
   * `Behavior.with(values)` for a parameterised one. They react after the
   * View, in this order, within the same treatment.
   */
  get behaviors(): readonly TBehaviorEntry[] {
    return [];
  }

  // ─── Kernel description (internal) ─────────────────────────────────

  /** @internal Creation parameters given by the Composer, frozen (6.2). */
  [PART_PARAMS](context: TUnitContext): Readonly<Record<string, unknown>> {
    return context.params<Readonly<Record<string, unknown>>>() ?? {};
  }

  /** @internal Description given to the kernel by the Composer that creates the View. */
  [DESCRIBE](): TComponentDeclaration {
    refuseRenamedTemplate(this, this.constructor.name);
    const initial = this.markup;
    const view = this[DESCRIBE_PART](
      { initial, allowRoot: true, hostRoot: false },
      View.prototype
    );
    const hostRoot = view.bindings.some((binding) => binding.key === "root");
    const behaviors = readBehaviors({
      entries: this.behaviors,
      component: this.constructor.name
    }).map((behavior) =>
      behavior[DESCRIBE_PART](
        { initial: "", allowRoot: false, hostRoot },
        Behavior.prototype
      )
    );
    const templated = behaviors.find((behavior) => behavior.bindings.length > 0);
    if (hostRoot && templated !== undefined) {
      throw new BonsaiError(
        "ROOT_TEMPLATE_EXCLUSIVE",
        `templates.root covers the whole part of ${this.constructor.name}; ` +
          `its Behavior ${templated.name} cannot bind templates (I41).`,
        { component: this.constructor.name }
      );
    }
    return describeView({
      component: this.constructor.name,
      initial,
      composers: () => this.composers,
      parts: [view, ...behaviors]
    });
  }
}

/**
 * 1.0.0-rc.2 — `get markup()` is renamed `get markup()`, so that "template"
 * only names what projects data (`templates`, the `template` of a binding).
 * A View that still declares it would silently lose its markup: it is refused.
 */
function refuseRenamedTemplate(view: object, component: string): void {
  if ("template" in view) {
    throw new BonsaiError(
      "RENAMED_DECLARATION",
      `${component} declares \`template\`, renamed \`markup\` in 1.0.0-rc.2`,
      { component, suggestion: "Rename `get template()` to `get markup()`." }
    );
  }
}

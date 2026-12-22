import { capture } from "@bonsai/kernel";
import { PART_PARAMS, PresentationPart } from "../part/view.part.class";
import type {
  TBehaviorClass,
  TBehaviorContract,
  TBehaviorParamsOf,
  TBehaviorWith
} from "./behavior.types";

/** @internal Gives a Behavior instance the parameters its View declared. */
export const GIVE_PARAMS = Symbol("bonsai.giveParams");

/**
 * Behavior — reusable, blind part of the code of a View (ADR-21, théorie 16.7).
 * Same declarations as a View (`features`, `uiEvents`, `uiElements`,
 * `localState`, `templates` on its own keys) and the same handler contexts;
 * no `template`, no `composers`, no `behaviors`: it has no part.
 *
 * ```ts
 * class TooltipBehavior
 *   extends Behavior<TTooltipContract>
 *   implements TBehaviorCallbacks<TTooltipContract>
 * {
 *   get features()   { return {}; }
 *   get uiEvents()   { return tooltipUi; }
 *   get uiElements() { return { tip: "[data-tip]" }; }
 *   get localState() { return { shown: 0 }; }
 *   onTipMouseenter(_fact: TFact, context: TFactContext<TTooltipContract>): void {
 *     context.updateLocal((draft) => { draft.shown += 1; });
 *   }
 * }
 *
 * class CartView extends View<TCartContract> {
 *   get behaviors() { return [TooltipBehavior, TrackingBehavior.with({ category: "cart" })] as const; }
 * }
 * ```
 *
 * Its code designates neither its View nor the View's keys (I44): `getUI`,
 * `context.local` and `this.params` are its own.
 */
export abstract class Behavior<TContract extends TBehaviorContract = TBehaviorContract>
  extends PresentationPart<TContract>
{
  #params: Readonly<Record<string, unknown>> = Object.freeze({});

  /**
   * Declares this Behavior with its parameters, for `get behaviors()`:
   * values only, captured and frozen (A3.d). Read by `this.params`.
   */
  static with<TClass extends TBehaviorClass>(
    this: TClass,
    params: TBehaviorParamsOf<TClass>
  ): TBehaviorWith<TClass> {
    return Object.freeze({
      behavior: this,
      params: capture(params) as Readonly<TBehaviorParamsOf<TClass>>
    });
  }

  /** @internal */
  [PART_PARAMS](): Readonly<Record<string, unknown>> {
    return this.#params;
  }

  /** @internal */
  [GIVE_PARAMS](params: Readonly<Record<string, unknown>>): void {
    this.#params = params;
  }
}

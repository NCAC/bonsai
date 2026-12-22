import { BonsaiError } from "@bonsai/error";
import type { TFeatureContract } from "@bonsai/feature";
import {
  describeComponent,
  type TComponentDeclaration,
  type TResourceHandle,
  type TUnitContext
} from "@bonsai/kernel";
import { channelHandlerName, uiHandlerName } from "./handlers/view.handler-names";
import type { TFact } from "./handlers/view.handlers.types";
import type { TCheckedBinding } from "./render/view.template-check.types";
import type { TUIContract } from "./ui/view.ui-contract.types";
import type { TViewSlotDeclaration } from "./view.contract.types";
import { admitDomEvents } from "./view.dom-admission";

/**
 * Builds the description given to the kernel (I48): the DOM admissions, one
 * handler per listened Event, the fact dispatch and the creation of the part.
 * The View keeps its state; what it must do with it comes in as `run`,
 * `handle`, `startLocal` and `projectBindings`.
 */
export function describeView(parameters: {
  component: string;
  features: TFeatureContract;
  uiEvents: TUIContract;
  selectors: Readonly<Record<string, string>>;
  initial: string;
  bindings: readonly TCheckedBinding[];
  composers: () => Readonly<Record<string, TViewSlotDeclaration>>;
  methods: readonly string[];
  /** The View itself, receiver of its handlers. */
  receiver: Record<string, (...args: unknown[]) => void>;
  /** Makes the unit context available to `getUI` and `params` while the action runs. */
  run: <Result>(context: TUnitContext, action: () => Result) => Result;
  /**
   * Runs a handler, then, at its end, the reactions to its changes of the
   * local state (ADR-17) and one pass on `rerun` and on the bindings those
   * changes re-run.
   */
  handle: (
    context: TUnitContext,
    action: () => void,
    rerun: readonly TCheckedBinding[]
  ) => void;
  /** Evaluates the initial local state, in the unit that creates the View (§2.5). */
  startLocal: (context: TUnitContext) => void;
  /** Contexts given to the handlers, typed by the View's contract. */
  eventContext: (context: TUnitContext) => unknown;
  factContext: (context: TUnitContext) => unknown;
  projectBindings: (
    context: TUnitContext,
    bindings: readonly TCheckedBinding[],
    creation: boolean,
    part?: TResourceHandle
  ) => void;
}): TComponentDeclaration {
  const {
    component,
    features,
    uiEvents,
    selectors,
    initial,
    bindings,
    composers,
    methods,
    receiver,
    run,
    handle,
    startLocal,
    eventContext,
    factContext,
    projectBindings
  } = parameters;

  // I48 UI — one handler per declared (key, event); a missing one is a safety net (I84).
  const dom = admitDomEvents({ uiEvents, selectors, methods, component });

  // I48 channel — on{NS}{Event}Event for each listened Event, then one pass
  // on the bindings it re-runs (ADR-26). The handler is optional for an
  // Event cited in an `on` (I82 amended).
  const listens: NonNullable<TComponentDeclaration["listens"]>[number][] = [];
  for (const [namespace, entry] of Object.entries(features)) {
    for (const event of entry.listens) {
      const handlerName = channelHandlerName(namespace, event);
      const rerun = bindings.filter((binding) => binding.on.includes(`${namespace}:${event}`));
      const handler = typeof receiver[handlerName] === "function" ? receiver[handlerName] : null;
      if (handler === null && rerun.length === 0) {
        throw new BonsaiError(
          "MISSING_HANDLER",
          `Missing handler "${handlerName}" for declared listen "${namespace}:${event}". ` +
            `Add the method, cite "${namespace}:${event}" in the \`on\` of a template binding, ` +
            `or remove "${event}" from features.${namespace}.listens.`
        );
      }
      listens.push({
        namespace,
        event,
        handler: (payload, context) =>
          handle(
            context,
            () => {
              if (handler !== null) {
                handler.call(
                  receiver,
                  payload,
                  eventContext(context)
                );
              }
            },
            rerun
          )
      });
    }
  }

  return {
    name: component,
    ui: true,
    dom,
    listens,
    locals: {
      fact: (payload, context) => {
        const fact = payload as TFact;
        if (fact.ui === null || !uiEvents[fact.ui]?.events.includes(fact.type as never)) return;
        const handlerName = uiHandlerName(fact.ui, fact.type);
        handle(
          context,
          () => receiver[handlerName]!(fact, factContext(context)),
          []
        );
      }
    },
    init: (context) => {
      run(context, () => {
        startLocal(context);
        const part = context.resolve(context.designation()!);
        if (initial !== "") {
          context.project(
            part,
            "template",
            (element) => {
              element.innerHTML = initial;
            }
          );
        }
        if (bindings.length > 0) {
          projectBindings(
            context,
            bindings,
            true,
            part
          );
        }
        for (const [key, { slot, composer }] of Object.entries(composers())) {
          if (key in uiEvents) {
            throw new BonsaiError(
              "SLOT_KEY_COLLISION",
              `slot key "${key}" collides with a UI key (D13)`
            );
          }
          const ComposerClass = composer as unknown as new () => object;
          context.create(describeComponent(new ComposerClass()), {
            part: { resource: part, portion: key, host: slot }
          });
        }
      });
    }
  };
}

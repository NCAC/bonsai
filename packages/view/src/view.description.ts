import { BonsaiError } from "@bonsai/error";
import {
  describeComponent,
  type TComponentDeclaration,
  type TDomAdmission,
  type TUnitContext,
  wasAdopted
} from "@bonsai/kernel";
import { channelHandlerName, CREATED_HANDLER, uiHandlerName } from "./handlers/view.handler-names";
import type { TFact } from "./handlers/view.handlers.types";
import type { TPartRuntime } from "./part/view.part.types";
import type { TCheckedBinding } from "./render/view.template-check.types";
import type { TViewSlotDeclaration } from "./view.contract.types";
import { admitDomEvents } from "./view.dom-admission";

/** One reaction of a treatment: a part, and what its handler does. */
type TReaction = { readonly part: TPartRuntime; readonly action: () => void };

/** What the kernel captures for one key: its `data`, and the values of its form control (ADR-44). */
type TKeyCapture = {
  readonly ui: string | null;
  readonly data?: TFact<string>["data"];
  readonly value?: string;
  readonly checked?: boolean;
};

/** A fact as the kernel admits it: one key, or `matches` when several designate the target. */
type TAdmittedFact = TKeyCapture & {
  readonly type: string;
  readonly matches?: ReadonlyArray<TKeyCapture>;
};

/**
 * Builds the description given to the kernel (I48) for a View and its
 * Behaviors (ADR-21): the merged DOM admissions, one subscription per Event,
 * the fact dispatch and the creation of the part. Each part keeps its state;
 * the description drives it through its runtime (`TPartRuntime`).
 */
export function describeView(parameters: {
  component: string;
  initial: string;
  composers: () => Readonly<Record<string, TViewSlotDeclaration>>;
  /** The View first, then its Behaviors in declaration order. */
  parts: readonly TPartRuntime[];
  /** Selector of the element rendered by the server that the View adopts (ADR-46). */
  root?: string;
}): TComponentDeclaration {
  const { component, initial, composers, parts, root } = parameters;
  const [view] = parts as [TPartRuntime, ...TPartRuntime[]];
  checkKeys(parts, component);

  // I48 UI — one handler per declared (key, event) of each part, merged per host event type.
  const dom = mergeAdmissions(parts.map((part) =>
    admitDomEvents({
      uiEvents: part.uiEvents,
      selectors: part.selectors,
      methods: part.methods,
      component: part.name
    })
  ));

  return {
    name: component,
    ui: true,
    ...(root === undefined ? {} : { root }),
    dom,
    queriedNamespaces: describeQueriedNamespaces(parts),
    listens: describeListens(parts),
    locals: {
      fact: (payload, context) => {
        const fact = payload as TAdmittedFact;
        const matches: ReadonlyArray<TKeyCapture> = fact.matches ?? [fact];
        const reactions: TReaction[] = [];
        for (const part of parts) {
          // A3.d / D13: each part receives the fact with its own key, the first that designates the target.
          const match = matches.find((candidate) =>
            part.uiEvents[candidate.ui!]?.events.includes(fact.type as never) === true
          );
          if (match === undefined) continue;
          // Each part sees what its own key captures: its data, its control's values (ADR-44).
          const { ui: key, ...carried } = match;
          const own = { type: fact.type, ui: key, ...carried } as TFact<string>;
          const handler = part.receiver[uiHandlerName(match.ui!, fact.type)]!;
          reactions.push({
            part,
            action: () =>
              handler.call(
                part.receiver,
                own,
                part.factContext(context)
              )
          });
        }
        treat(context, { parts, reactions, rerun: new Map() });
      }
    },
    init: (context) => {
      for (const part of parts) part.startLocal(context);
      view.run(context, () => {
        const part = context.resolve(context.designation()!);
        if (initial !== "") {
          context.project(
            part,
            "markup",
            (element) => {
              // ADR-24 H2: a part adopted from the server already holds its markup.
              if (wasAdopted(element)) return;
              element.innerHTML = initial;
            }
          );
        }
        for (const each of parts) {
          if (each.bindings.length > 0) {
            each.run(context, () =>
              each.project(
                context,
                each.bindings,
                true,
                part
              ));
          }
        }
        // ADR-47: the first projection, the View's first, then its Behaviors'.
        treat(context, { parts, reactions: createdReactions(parts, context), rerun: new Map() });
        for (const [key, { slot, composer }] of Object.entries(composers())) {
          if (key in view.uiEvents) {
            throw new BonsaiError(
              "SLOT_KEY_COLLISION",
              `slot key "${key}" collides with a UI key (D13)`
            );
          }
          const owner = parts.find((each) => key in each.uiEvents);
          if (owner !== undefined) {
            throw new BonsaiError(
              "BEHAVIOR_KEY_COLLISION",
              `slot key "${key}" of ${component} collides with a UI key of ${owner.name} (D13, I43)`,
              { component }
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

/** I43 — the UI keys of the View and of each of its Behaviors are disjoint, between Behaviors too. */
function checkKeys(parts: readonly TPartRuntime[], component: string): void {
  const owners = new Map<string, string>();
  for (const part of parts) {
    for (const key of Object.keys(part.uiEvents)) {
      const owner = owners.get(key);
      if (owner !== undefined) {
        throw new BonsaiError(
          "BEHAVIOR_KEY_COLLISION",
          `UI key "${key}" is declared by ${owner} and by ${part.name} (D13, I43).`,
          {
            component,
            suggestion: "Rename one of the keys; two names may designate the same element."
          }
        );
      }
      owners.set(key, part.name);
    }
  }
}

/** Merges the admissions of the parts per host event type, the View's keys first. */
function mergeAdmissions(
  admissions: ReadonlyArray<Record<string, TDomAdmission>>
): Record<string, TDomAdmission> {
  const merged: Record<string, TDomAdmission> = {};
  for (const admission of admissions) {
    for (const [type, entry] of Object.entries(admission)) {
      const previous = merged[type];
      if (previous === undefined) {
        merged[type] = entry;
        continue;
      }
      const cancelDefault = [...(previous.cancelDefault ?? []), ...(entry.cancelDefault ?? [])];
      merged[type] = {
        local: "fact",
        keys: { ...previous.keys, ...entry.keys },
        data: { ...previous.data, ...entry.data },
        ...(cancelDefault.length > 0 ? { cancelDefault } : {})
      };
    }
  }
  return merged;
}

/**
 * P2, D16 — the Channels the View and its Behaviors may query: those whose
 * `features[namespace].queries` is not empty. The kernel refuses any other.
 */
function describeQueriedNamespaces(parts: readonly TPartRuntime[]): string[] {
  const namespaces = new Set<string>();
  for (const part of parts) {
    for (const [namespace, entry] of Object.entries(part.features)) {
      if (entry.queries.length > 0) namespaces.add(namespace);
    }
  }
  return [...namespaces];
}

/**
 * I48 channel — one subscription per listened Event, whatever the number of
 * parts listening; each part has a handler, or cites the Event in the `on` of
 * one of its bindings (I82 amended).
 */
function describeListens(
  parts: readonly TPartRuntime[]
): NonNullable<TComponentDeclaration["listens"]>[number][] {
  const order: Array<{ namespace: string; event: string }> = [];
  const byEvent = new Map<
    string,
    Array<
      {
        part: TPartRuntime;
        handler: ((...args: unknown[]) => void) | null;
        rerun: TCheckedBinding[];
      }
    >
  >();
  for (const part of parts) {
    for (const [namespace, entry] of Object.entries(part.features)) {
      for (const event of entry.listens) {
        const key = `${namespace}:${event}`;
        const handlerName = channelHandlerName(namespace, event);
        const rerun = part.bindings.filter((binding) => binding.on.includes(key));
        const candidate = part.receiver[handlerName];
        const handler = typeof candidate === "function" ? candidate : null;
        if (handler === null && rerun.length === 0) {
          throw new BonsaiError(
            "MISSING_HANDLER",
            `Missing handler "${handlerName}" in ${part.name} for declared listen "${key}".`,
            {
              component: part.name,
              suggestion:
                `Add the method ${handlerName}, cite "${key}" in the \`on\` of a template binding, ` +
                `or remove "${event}" from features.${namespace}.listens.`
            }
          );
        }
        if (!byEvent.has(key)) {
          byEvent.set(key, []);
          order.push({ namespace, event });
        }
        byEvent.get(key)!.push({ part, handler, rerun });
      }
    }
  }
  return order.map(({ namespace, event }) => {
    const listeners = byEvent.get(`${namespace}:${event}`)!;
    return {
      namespace,
      event,
      handler: (payload: unknown, context: TUnitContext) =>
        treat(context, {
          parts,
          reactions: listeners
            .filter((listener) => listener.handler !== null)
            .map(({ part, handler }) => ({
              part,
              action: () =>
                handler!.call(
                  part.receiver,
                  payload,
                  part.eventContext(context)
                )
            })),
          rerun: new Map(listeners.map(({ part, rerun }) => [part, rerun]))
        })
    };
  });
}

/**
 * One treatment (théorie 16.7, ADR-17): the reactions, the View's first, then
 * the N1 callbacks of each part whose local state changed, then one pass on
 * the bindings re-run by the Event or by those changes — all in the same unit.
 */
function treat(
  context: TUnitContext,
  { parts, reactions, rerun }: {
    readonly parts: readonly TPartRuntime[];
    readonly reactions: readonly TReaction[];
    readonly rerun: ReadonlyMap<TPartRuntime, readonly TCheckedBinding[]>;
  }
): void {
  const before = parts.map((part) => part.snapshot());
  for (const { part, action } of reactions) part.run(context, action);
  const changed = parts.map((part, index) => part.notify(context, before[index]!));
  parts.forEach((part, index) => {
    const keys = changed[index]!;
    const events = rerun.get(part) ?? [];
    const bindings = part.bindings.filter((binding) =>
      events.includes(binding) || binding.local.some((key) => keys.has(key))
    );
    if (bindings.length > 0) {
      part.run(context, () =>
        part.project(
          context,
          bindings,
          false
        ));
    }
  });
}

/** ADR-47 — the `onCreated` handler of each part that declares one, with its context. */
function createdReactions(parts: readonly TPartRuntime[], context: TUnitContext): TReaction[] {
  const reactions: TReaction[] = [];
  for (const part of parts) {
    const handler = part.receiver[CREATED_HANDLER];
    if (typeof handler !== "function") continue;
    reactions.push({
      part,
      action: () =>
        (handler as (context: unknown) => void).call(part.receiver, part.eventContext(context))
    });
  }
  return reactions;
}

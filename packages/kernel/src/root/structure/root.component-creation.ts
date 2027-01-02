/**
 * Creation of a component within its creator's unit (§2.5), journaled so
 * that a failing unit never publishes it (G7, C.7).
 *
 * @internal
 */

import { capture } from "../../kernel.capture";
import { TransportError } from "../../kernel.errors";
import type {
  TComponentDeclaration,
  TComponentHandle,
  TCreateOptions
} from "../../types/kernel.component.types";
import { createUnitContext } from "../contexts/root.unit-context";
import type {
  TComponentRecord,
  TResourceRecord,
  TSubscriptionRecord,
  TUnitScope
} from "../root.records.types";
import { nextId, type TRootState } from "../root.state";
import { captureInUnit, failUnit } from "../units/root.unit-failure";
import { preparePartMaterialization } from "./root.part-materialization";

/**
 * Creates a component inside the current unit: its record, its Channel if it
 * has one, its subscriptions, then its initialization (§2.5).
 *
 * @internal
 */
export function createComponent(
  state: TRootState,
  scope: TUnitScope & {
    readonly parent: TComponentRecord;
    readonly declaration: TComponentDeclaration;
    readonly options?: TCreateOptions;
  }
): TComponentHandle {
  return initializeComponent(
    state,
    declareComponent(state, scope),
    scope
  );
}

/**
 * Declares a component (C.1): its record, its Channel established, its
 * subscriptions and its part — not yet ready to consult. A Query towards it
 * fails as not ready (`TARGET_NOT_READY`) until its initialization succeeds.
 */
export function declareComponent(
  state: TRootState,
  { parent, declaration, options = {}, cause, unit }: TUnitScope & {
    readonly parent: TComponentRecord;
    readonly declaration: TComponentDeclaration;
    readonly options?: TCreateOptions;
  }
): TComponentRecord {
  const record: TComponentRecord = {
    handle: Object.freeze({ occurrence: nextId(state, "c"), name: declaration.name }),
    declaration,
    parent,
    children: [],
    status: "initializing",
    channel: null,
    subscriptions: [],
    entity: null,
    resources: [],
    params: undefined,
    designation: null
  };
  if (declaration.entity !== undefined) {
    // Initial state captured by copy and frozen; checked at the end of the unit (A4.a).
    record.entity = { definition: declaration.entity, state: capture(declaration.entity.initial) };
    unit.touched.add(record);
  }
  if (declaration.channel !== undefined) {
    const existing = state.registry.get(declaration.channel.namespace);
    if (existing !== undefined && existing.alive) {
      failUnit(
        unit,
        new TransportError(
          "DUPLICATE_NAMESPACE",
          `namespace "${declaration.channel.namespace}" already used in this root`
        )
      );
    }
    // A4.b (reception): a Channel of the user interface is not received by a component of the domain,
    // including a subscription made before this Channel exists.
    if (declaration.ui === true) {
      const foreign = state.subscriptions.find((subscription) =>
        subscription.alive && subscription.namespace === declaration.channel!.namespace &&
        subscription.owner.declaration.ui !== true
      );
      if (foreign !== undefined) {
        failUnit(
          unit,
          new TransportError(
            "NOT_AUTHORIZED",
            `${foreign.owner.handle.name} is not a component of the user interface: it may not receive "${declaration.channel.namespace}:${foreign.event}" (A4.b)`
          )
        );
      }
    }
    record.channel = { namespace: declaration.channel.namespace, owner: record, alive: true };
    state.registry.set(declaration.channel.namespace, record.channel);
  }
  // A4.b (reception): only a component of the user interface subscribes to a Channel of the interface.
  // Checked before any subscription is registered, so a refusal leaves nothing behind.
  for (const listen of declaration.listens ?? []) {
    const target = state.registry.get(listen.namespace);
    if (
      target !== undefined && target.alive && target.owner.declaration.ui === true &&
      declaration.ui !== true
    ) {
      failUnit(
        unit,
        new TransportError(
          "NOT_AUTHORIZED",
          `${declaration.name} is not a component of the user interface: it may not receive "${listen.namespace}:${listen.event}" (A4.b)`
        )
      );
    }
  }
  for (const listen of declaration.listens ?? []) {
    const subscription: TSubscriptionRecord = {
      owner: record,
      namespace: listen.namespace,
      event: listen.event,
      handler: listen.handler,
      alive: true
    };
    record.subscriptions.push(subscription);
    state.subscriptions.push(subscription);
  }
  record.params = captureInUnit(unit, options.params);
  if (options.part !== undefined) {
    attributePart(state, { record, placement: options.part, cause, unit });
  }
  parent.children.push(record);
  state.components.set(record.handle.occurrence, record);
  unit.undo.push(() => {
    // An abandoned creation is never published (§2.5, C.7).
    record.status = "destroyed";
    if (record.channel !== null) {
      record.channel.alive = false;
      if (state.registry.get(record.channel.namespace) === record.channel) {
        state.registry.delete(record.channel.namespace);
      }
    }
    for (const subscription of record.subscriptions) {
      subscription.alive = false;
      const index = state.subscriptions.indexOf(subscription);
      if (index >= 0) state.subscriptions.splice(index, 1);
    }
    const index = parent.children.indexOf(record);
    if (index >= 0) parent.children.splice(index, 1);
    state.components.delete(record.handle.occurrence);
  });
  return record;
}

/**
 * Initializes a declared component (C.1), in the unit of its creator (§2.5);
 * on success, it is ready to consult.
 */
export function initializeComponent(
  state: TRootState,
  record: TComponentRecord,
  { cause, unit }: TUnitScope
): TComponentHandle {
  const { init } = record.declaration;
  if (init !== undefined) {
    // The child's initialisation belongs to its creator's unit (§2.5).
    state.activeComponents.push(record);
    try {
      init(createUnitContext(state, { self: record, cause, unit }));
    } finally {
      state.activeComponents.pop();
    }
  }
  record.status = "ready";
  return record.handle;
}

/**
 * Attribution (6.5): only by the container's owner (A1.b), only to a child
 * (A2.d), never overlapping (T7).
 */
function attributePart(
  state: TRootState,
  { record, placement, cause, unit }: TUnitScope & {
    readonly record: TComponentRecord;
    readonly placement: NonNullable<TCreateOptions["part"]>;
  }
): void {
  const parent = record.parent!;
  const container = state.resources.get(placement.resource.id);
  if (container === undefined || !container.alive || container.owner !== parent) {
    failUnit(
      unit,
      new TransportError(
        "NOT_OWNER",
        `${parent.handle.name} does not own resource ${placement.resource.label} (A1.b)`
      )
    );
  }
  if (container!.portions.has(placement.portion)) {
    failUnit(
      unit,
      new TransportError(
        "PORTION_TAKEN",
        `portion "${placement.portion}" of ${placement.resource.label} is already attributed (T7)`
      )
    );
  }
  const part: TResourceRecord = {
    handle: Object.freeze({
      id: nextId(state, "part"),
      label: `${container!.handle.label}/${placement.portion}`
    }),
    owner: record,
    container: { resource: container!, portion: placement.portion },
    portions: new Map(),
    alive: true,
    element: null
  };
  container!.portions.set(placement.portion, part);
  preparePartMaterialization(state, { record, part, placement, cause, unit });
  state.resources.set(part.handle.id, part);
  record.resources.push(part);
  record.designation = Object.freeze({
    resource: container!.handle.id,
    portion: placement.portion,
    attribution: part.handle.id
  });
  unit.undo.push(() => {
    part.alive = false;
    if (container!.portions.get(placement.portion) === part) {
      container!.portions.delete(placement.portion);
    }
    state.resources.delete(part.handle.id);
  });
}

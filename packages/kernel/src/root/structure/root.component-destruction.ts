/**
 * Destruction of a component and its descendants: a cascade, bottom-up,
 * provisional until the unit validates (C.7).
 *
 * @internal
 */

import type { TComponentRecord, TResourceRecord, TUnitScope } from "../root.records.types";
import type { TRootState } from "../root.state";

/**
 * Destroys a component and its descendants, bottom up, inside the current unit;
 * its parts leave the host once the unit validates (T3, A4.e).
 *
 * @internal
 */
export function destroyComponent(
  state: TRootState,
  { record, cause, unit }: TUnitScope & { readonly record: TComponentRecord }
): void {
  const order: TComponentRecord[] = [];
  const visit = (node: TComponentRecord): void => {
    for (const child of node.children) visit(child);
    order.push(node);
  };
  visit(record);
  const parent = record.parent!;
  const position = parent.children.indexOf(record);
  const saved = order.map((node) => ({
    node,
    status: node.status,
    channelAlive: node.channel?.alive ?? false,
    subscriptions: node.subscriptions.map((subscription) => ({
      subscription,
      alive: subscription.alive,
      index: state.subscriptions.indexOf(subscription)
    }))
  }));
  const snapshots = new Map<TResourceRecord, Array<[string, TResourceRecord]>>();
  const ended: TResourceRecord[] = [];
  for (const node of order) {
    // Bottom-up: each restitution is imputed to the container's owner, still present here (§2.5, T3).
    for (const resource of node.resources) {
      if (
        resource.container !== null &&
        resource.container.resource.portions.get(resource.container.portion) === resource
      ) {
        const { resource: container, portion } = resource.container;
        if (!snapshots.has(container)) snapshots.set(container, [...container.portions.entries()]);
        container.portions.delete(portion);
        unit.restitutions.push({
          type: "restitution",
          portion,
          container: container.handle.label,
          imputedTo: container.owner.handle.name,
          endedOwner: node.handle.name
        });
      }
      if (resource.alive) {
        resource.alive = false;
        ended.push(resource);
      }
    }
    node.status = "destroyed";
    if (node.channel !== null) {
      node.channel.alive = false;
      if (state.registry.get(node.channel.namespace) === node.channel) {
        state.registry.delete(node.channel.namespace);
      }
    }
    for (const subscription of node.subscriptions) {
      subscription.alive = false;
      const index = state.subscriptions.indexOf(subscription);
      if (index >= 0) state.subscriptions.splice(index, 1);
    }
  }
  parent.children.splice(position, 1);
  // Physical cleanup, post-validation (C.7): only parts whose container survives; nested elements go with them.
  const destroyed = new Set(order);
  for (const resource of ended) {
    if (resource.container === null || destroyed.has(resource.container.resource.owner)) continue;
    unit.effects.push({
      owner: resource.container.resource.owner,
      label: `remove ${resource.handle.label}`,
      context: cause,
      target: { part: resource },
      run: () => {
        resource.element?.remove();
        resource.element = null;
      }
    });
  }
  unit.undo.push(() => {
    // Cancellation keeps the same occurrences, Channels and reservations (C.2).
    parent.children.splice(
      position,
      0,
      record
    );
    const restored = saved.flatMap((entry) => entry.subscriptions).filter((item) => item.index >= 0)
      .sort((first, second) => first.index - second.index);
    for (const entry of saved) {
      entry.node.status = entry.status;
      if (entry.node.channel !== null) {
        entry.node.channel.alive = entry.channelAlive;
        if (entry.channelAlive) {
          state.registry.set(entry.node.channel.namespace, entry.node.channel);
        }
      }
    }
    for (const { subscription, alive, index } of restored) {
      subscription.alive = alive;
      state.subscriptions.splice(
        index,
        0,
        subscription
      );
    }
    // Same parts and designations as before: neither a new creation nor a transfer (C.7).
    for (const resource of ended) resource.alive = true;
    // Exact restoration, order of attribution included.
    for (const [container, entries] of snapshots) {
      container.portions.clear();
      for (const [portion, part] of entries) container.portions.set(portion, part);
    }
  });
}

/**
 * Deferred delivery (G5, D8): the queue is drained one unit at a time, never
 * reentrantly, and only once the Root has started.
 *
 * @internal
 */

import type { TDeferredHandler } from "../../types/kernel.component.types";
import type { TComponentRecord, TDelivery } from "../root.records.types";
import { recordTrace, type TRootState } from "../root.state";
import { reportLongRun, runUnit } from "./root.unit-run";

/** Delivers deferred messages one unit at a time, never reentrantly (G5). */
export function drain(state: TRootState): void {
  if (state.draining || state.currentUnit !== null || state.lifecycle !== "started") return;
  state.draining = true;
  // ADR-35: the queue is drained in one go, without yielding to the host.
  const startedAt = state.now();
  const context = state.queue[0]?.context;
  let units = 0;
  try {
    while (state.queue.length > 0) {
      const delivery = state.queue.shift()!;
      deliver(state, delivery);
      units++;
    }
  } finally {
    state.draining = false;
    if (context !== undefined) {
      reportLongRun(
        state,
        "long-drain",
        startedAt,
        { units, context }
      );
    }
  }
}

function deliver(state: TRootState, delivery: TDelivery): void {
  let owner: TComponentRecord;
  let handler: TDeferredHandler | undefined;
  switch (delivery.kind) {
    case "command":
      if (!delivery.channel.alive) {
        return abandon(
          state,
          "channel destroyed",
          delivery
        );
      }
      owner = delivery.channel.owner;
      handler = owner.declaration.channel?.commands?.[delivery.name];
      break;
    case "event":
      if (!delivery.subscription.alive) {
        return abandon(
          state,
          "subscription destroyed",
          delivery
        );
      }
      owner = delivery.subscription.owner;
      handler = delivery.subscription.handler;
      break;
    case "local":
      owner = delivery.target;
      handler = owner.declaration.locals?.[delivery.name];
      break;
  }
  if (owner.status === "destroyed") {
    return abandon(
      state,
      "recipient destroyed",
      delivery
    );
  }
  if (handler === undefined) {
    return abandon(
      state,
      "no declared handler",
      delivery
    );
  }
  recordTrace(state, {
    type: "delivered",
    kind: delivery.kind,
    to: owner.handle.name,
    name: delivery.name,
    context: delivery.context
  });
  const run = handler;
  // D18: an Event never grants the right; a Command or a local message carries its producer's.
  if (delivery.kind === "event") state.rights.set(delivery.context.id, false);
  const right = state.rights.get(delivery.context.id) ?? false;
  runUnit(
    state,
    owner,
    delivery.context,
    (context) => run(delivery.payload, context),
    right
  );
}

function abandon(
  state: TRootState,
  reason: string,
  delivery: TDelivery
): void {
  recordTrace(state, {
    type: "delivery-abandoned",
    reason,
    name: delivery.name,
    context: delivery.context
  });
}

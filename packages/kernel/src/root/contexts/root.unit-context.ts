/**
 * The context a treatment receives (A5.a): every operation is checked against
 * the unit it belongs to, journaled for G7, and its messages and effects are
 * held back until the unit validates (G5, C.3).
 *
 * @internal
 */

import { BonsaiError } from "@bonsai/error";
import { Immer } from "@bonsai/immer";
import type { Draft, Patch } from "immer";
import { TransportError } from "../../kernel.errors";
import type { TCausalContext } from "../../types/kernel.component.types";
import type {
  TCorrelationToken,
  TStateChange,
  TUnitContext
} from "../../types/kernel.contexts.types";
import { childContext } from "../root.causal-contexts";
import type { TComponentRecord, TResourceRecord, TUnitScope } from "../root.records.types";
import { nextId, type TRootState } from "../root.state";
import { createComponent } from "../structure/root.component-creation";
import { destroyComponent } from "../structure/root.component-destruction";
import { captureInUnit, failUnit } from "../units/root.unit-failure";
import { runQuery } from "./root.queries";

Immer.enablePatches();

/**
 * The context given to a component for one validation unit: its operations
 * are valid only while that unit is open (A5.a).
 *
 * @internal
 */
export function createUnitContext(
  state: TRootState,
  { self, cause, unit }: TUnitScope & { readonly self: TComponentRecord }
): TUnitContext {
  const guard = (): void => {
    if (state.currentUnit !== unit || !unit.open) {
      throw new TransportError("NO_UNIT", "context used outside its validation unit (A5.a)");
    }
  };
  const submit = (): TCausalContext => {
    const child = childContext(state, cause);
    if (child.depth > state.causalBound) {
      failUnit(
        unit,
        new TransportError(
          "CAUSAL_BOUND",
          `depth ${child.depth} exceeds bound ${state.causalBound}`
        )
      );
    }
    state.rights.set(child.id, unit.right);
    return child;
  };
  const ownedResource = (
    resource: { readonly id: string; readonly label: string },
    reference: string
  ): TResourceRecord => {
    const record = state.resources.get(resource.id);
    if (record === undefined || !record.alive || record.owner !== self) {
      failUnit(
        unit,
        new TransportError(
          "NOT_OWNER",
          `${self.handle.name} does not own resource ${resource.label}${reference}`
        )
      );
    }
    return record!;
  };

  return {
    self: self.handle,
    cause,
    query: <TResult>(
      namespace: string,
      name: string,
      params?: unknown
    ): TResult => {
      guard();
      return runQuery<TResult>(state, { author: self, namespace, name, params, cause, unit });
    },
    trigger: (
      namespace,
      command,
      payload
    ) => {
      guard();
      const channel = state.registry.get(namespace);
      if (channel === undefined || !channel.alive) {
        failUnit(
          unit,
          new TransportError("UNKNOWN_TARGET", `no Channel "${namespace}" in this root`)
        );
      }
      if (channel!.owner.declaration.channel?.commands?.[command] === undefined) {
        failUnit(
          unit,
          new TransportError("UNDECLARED_MESSAGE", `command "${namespace}:${command}" not declared`)
        );
      }
      // A4.b: only a component of the user interface addresses a Command to an adapter of the interface.
      if (channel!.owner.declaration.ui === true && self.declaration.ui !== true) {
        failUnit(
          unit,
          new TransportError(
            "NOT_AUTHORIZED",
            `${self.handle.name} is not a component of the user interface: it may not address "${namespace}:${command}" (A4.b)`
          )
        );
      }
      if (self.declaration.ui === true && !unit.right) {
        failUnit(
          unit,
          new TransportError(
            "NOT_AUTHORIZED",
            `${self.handle.name} may not command: the trigger of this reaction grants no right (D18)`
          )
        );
      }
      const context = submit();
      unit.staged.push({
        kind: "command",
        channel: channel!,
        name: command,
        payload: captureInUnit(unit, payload),
        context
      });
    },
    emit: (event, payload) => {
      guard();
      const channel = self.channel;
      if (channel === null || !channel.alive) {
        failUnit(
          unit,
          new TransportError("NOT_OWNER", `${self.handle.name} owns no Channel to emit on (A3.e)`)
        );
      }
      if (!(self.declaration.channel?.events ?? []).includes(event)) {
        failUnit(
          unit,
          new TransportError(
            "UNDECLARED_MESSAGE",
            `event "${event}" not declared by ${self.handle.name}`
          )
        );
      }
      const context = submit();
      const value = captureInUnit(unit, payload);
      // D8 / C.6: reservations fixed now, on the subscriptions present now.
      for (const subscription of state.subscriptions) {
        if (
          subscription.alive && subscription.namespace === channel!.namespace &&
          subscription.event === event
        ) {
          unit.staged.push({ kind: "event", subscription, name: event, payload: value, context });
        }
      }
    },
    local: (name, payload) => {
      guard();
      if (self.declaration.locals?.[name] === undefined) {
        failUnit(unit, new TransportError("UNDECLARED_MESSAGE", `local "${name}" not declared`));
      }
      const context = submit();
      unit.staged.push({
        kind: "local",
        target: self,
        name,
        payload: captureInUnit(unit, payload),
        context
      });
    },
    create: (declaration, options) => {
      guard();
      return createComponent(state, { parent: self, declaration, options, cause, unit });
    },
    params: <TParams>(): TParams => self.params as TParams,
    designation: () => self.designation,
    admitDistributable: (label) => {
      guard();
      let element: Element | null = null;
      if (state.document !== null) {
        element = state.document.querySelector(label);
        if (element === null) {
          failUnit(
            unit,
            new TransportError("HOST_NOT_FOUND", `no host element matches "${label}" (D3)`)
          );
        }
      }
      const resource: TResourceRecord = {
        handle: Object.freeze({ id: nextId(state, "res"), label }),
        owner: self,
        container: null,
        portions: new Map(),
        alive: true,
        element
      };
      state.resources.set(resource.handle.id, resource);
      self.resources.push(resource);
      unit.undo.push(() => {
        resource.alive = false;
        state.resources.delete(resource.handle.id);
        self.resources.splice(self.resources.indexOf(resource), 1);
      });
      return resource.handle;
    },
    resolve: (designation) => {
      guard();
      const part = state.resources.get(designation.attribution);
      const valid = part !== undefined && part.alive && part.owner === self &&
        part.container !== null &&
        part.container.resource.handle.id === designation.resource &&
        part.container.portion === designation.portion &&
        part.container.resource.portions.get(designation.portion) === part;
      if (!valid) {
        failUnit(
          unit,
          new TransportError(
            "INVALID_DESIGNATION",
            `designation of portion "${designation.portion}" does not resolve to a living part owned by ${self.handle.name} (8.5, 9.10)`
          )
        );
      }
      return part!.handle;
    },
    project: (
      resource,
      label,
      write
    ) => {
      guard();
      const record = ownedResource(resource, " (A1.b)");
      unit.effects.push({
        owner: self,
        label,
        context: cause,
        target: { part: record },
        run: () => {
          if (!record.alive) return;
          if (record.element === null) {
            throw new BonsaiError(
              "NOT_MATERIALIZED",
              `${record.handle.label} is not materialized (9.10)`
            );
          }
          write(record.element);
        }
      });
    },
    checkPart: (resource, check) => {
      guard();
      const record = ownedResource(resource, " (A1.b)");
      if (record.alive && record.element !== null) check(record.element);
    },
    simulate: (resource, type) => {
      guard();
      const record = ownedResource(resource, " (A1.b)");
      state.rights.set(cause.id, unit.right);
      const token: TCorrelationToken = Object.freeze({
        kind: "correlation",
        occurrence: self.handle.occurrence,
        context: cause
      });
      unit.effects.push({
        owner: self,
        label: `simulate ${type}`,
        context: cause,
        target: { part: record },
        run: () => {
          const element = record.element;
          if (element === null) {
            throw new BonsaiError(
              "NOT_MATERIALIZED",
              `${record.handle.label} is not materialized (9.10)`
            );
          }
          state.simulating = { element, type, token };
          try {
            // dispatchEvent, not element.click(): the drain may run inside the host's own dispatch of a
            // click on this element, and the host ignores a nested click() while one is in progress.
            const view = element.ownerDocument.defaultView!;
            const event = type === "click"
              ? new view.MouseEvent(type, { bubbles: true })
              : new view.Event(type, { bubbles: true });
            element.dispatchEvent(event);
          } finally {
            state.simulating = null;
          }
        }
      });
    },
    attributed: (resource) => [...ownedResource(resource, "").portions.keys()],
    destroy: (child) => {
      guard();
      const record = state.components.get(child.occurrence);
      if (record === undefined || record.parent !== self) {
        failUnit(
          unit,
          new TransportError(
            "NOT_OWNER",
            `${self.handle.name} is not the parent of ${child.name} (A1.b, T1)`
          )
        );
      }
      destroyComponent(state, { record: record!, cause, unit });
    },
    state: <TState>(): TState => {
      if (self.entity === null) {
        failUnit(unit, new TransportError("NOT_OWNER", `${self.handle.name} owns no Entity`));
      }
      return self.entity!.state as TState;
    },
    mutate: <TState>(recipe: (draft: Draft<TState>) => void): TStateChange<TState> | null => {
      guard();
      const entity = self.entity;
      if (entity === null) {
        failUnit(
          unit,
          new TransportError("NOT_OWNER", `${self.handle.name} owns no Entity (16.2)`)
        );
      }
      const previous = entity!.state as TState;
      const [next, patches, inversePatches] = Immer.produceWithPatches(previous, recipe) as [
        TState,
        Patch[],
        Patch[]
      ];
      if (next === previous) return null;
      entity!.state = next;
      // Immutable states: restoring the previous reference is an exact undo (G7).
      unit.undo.push(() => {
        entity!.state = previous;
      });
      unit.touched.add(self);
      return { previous, next, patches, inversePatches };
    },
    journal: (undo) => {
      guard();
      unit.undo.push(undo);
    },
    mayCommand: () => {
      guard();
      return unit.right;
    },
    prepareEffect: (
      label,
      run,
      options
    ) => {
      guard();
      unit.effects.push({
        owner: self,
        label,
        run,
        context: cause,
        target: { owner: self, key: options?.target ?? "" }
      });
    },
    correlate: (): TCorrelationToken => {
      guard();
      state.rights.set(cause.id, unit.right);
      return Object.freeze({
        kind: "correlation",
        occurrence: self.handle.occurrence,
        context: cause
      });
    }
  };
}

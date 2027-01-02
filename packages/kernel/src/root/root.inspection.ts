import type { TComponentHandle } from "../types/kernel.component.types";
import type { TRootState } from "./root.state";
import { checkEntityState } from "./units/root.unit-run";

/**
 * A reading of the state of a root, for the DevTools (ADR-40): outside the
 * application transport (O2), it admits nothing and creates no message.
 */

/** A living Channel, with what it declares and who listens to it. */
export type TChannelRegistryEntry = {
  readonly namespace: string;
  /** The component that owns the Channel. */
  readonly owner: string;
  readonly commands: readonly string[];
  readonly queries: readonly string[];
  /** Each declared Event, with its subscribers in the order of delivery. */
  readonly events: Readonly<Record<string, readonly string[]>>;
};

/** A read-only view of a root, for the DevTools and the tests. */
export type TRootInspection = {
  /** The living Channels, in the order of their creation. */
  channels(): TChannelRegistryEntry[];
  /** The current state of each living Entity, by namespace of its Channel (frozen). */
  entities(): Record<string, unknown>;
  /** The handle of the living component that owns a Channel, to admit an occurrence to it. */
  ownerOf(namespace: string): TComponentHandle | null;
  /**
   * The invariants of the Entity of a Channel, checked on a candidate state,
   * without changing anything (A4.a). `null`: the state is valid.
   *
   * @throws when the Channel has no Entity.
   */
  checkEntity(namespace: string, candidate: unknown): { readonly error: unknown } | null;
};

/** Builds the read-only view of a root; it reads the state, never changes it. */
export function inspectRoot(state: TRootState): TRootInspection {
  const living = () => Array.from(state.registry.values()).filter((channel) => channel.alive);
  const recordOf = (namespace: string) => {
    const channel = state.registry.get(namespace);
    return channel?.alive === true ? channel.owner : null;
  };
  return Object.freeze({
    channels: () =>
      living().map(({ namespace, owner }) => {
        const declaration = owner.declaration.channel;
        const events: Record<string, string[]> = {};
        for (const event of declaration?.events ?? []) events[event] = [];
        for (const subscription of state.subscriptions) {
          if (!subscription.alive || subscription.namespace !== namespace) continue;
          (events[subscription.event] ??= []).push(subscription.owner.handle.name);
        }
        return Object.freeze({
          namespace,
          owner: owner.handle.name,
          commands: Object.freeze(Object.keys(declaration?.commands ?? {})),
          queries: Object.freeze(Object.keys(declaration?.queries ?? {})),
          events: Object.freeze(events)
        });
      }),
    entities: () => {
      const entities: Record<string, unknown> = {};
      for (const { namespace, owner } of living()) {
        if (owner.entity !== null) entities[namespace] = owner.entity.state;
      }
      return entities;
    },
    ownerOf: (namespace) => recordOf(namespace)?.handle ?? null,
    checkEntity: (namespace, candidate) => {
      const entity = recordOf(namespace)?.entity ?? null;
      if (entity === null) throw new Error(`the Channel "${namespace}" has no Entity`);
      return checkEntityState(entity.definition, candidate);
    }
  });
}

import { reasonOf } from "@bonsai/error";
import { ScopedAdapter, type TAdapterHost, type TAdapterInstance } from "../adapter/adapter.class";
import type { TNoAdapterDependencies } from "../adapter/adapter.dependencies.types";
import { notification, operation } from "../adapter/adapter.description";
import type { TAdapterDescription, TAdapterReaction } from "../adapter/adapter.description.types";
import type {
  TStorageChannel,
  TStorageEntries,
  TStorageEntryState,
  TStorageObservation,
  TStorageParams,
  TStorageValue
} from "./storage.channel.types";

type TStorageReaction = TAdapterReaction<
  "domain",
  TStorageChannel,
  TStorageObservation,
  TNoAdapterDependencies
>;

/** What is known of a raw value of the host. */
const parse = (raw: string): TStorageEntryState => {
  try {
    return Object.freeze({ state: "present", value: JSON.parse(raw) as TStorageValue });
  } catch {
    return Object.freeze({ state: "unavailable", reason: "the stored value is not JSON" });
  }
};

/** The observation with some entries replaced or removed (`undefined`). */
const withEntries = (
  observation: TStorageObservation,
  changes: Readonly<Record<string, TStorageEntryState | undefined>>
): TStorageObservation => {
  const entries: Record<string, TStorageEntryState> = { ...observation.entries };
  for (const [key, state] of Object.entries(changes)) {
    if (state === undefined) delete entries[key];
    else entries[key] = state;
  }
  return Object.freeze({ entries: Object.freeze(entries), unavailable: observation.unavailable });
};

/**
 * StorageAdapter — the common base of the local and session storage adapters
 * (sheets `docs/adaptateurs/stockage-local.md` and `docs/adaptateurs/stockage-session.md`, ADR-37).
 *
 * An adapter of the domain with several instances, one per key prefix, whose
 * perimeters never extend one another (B.3). It exchanges JSON values: it
 * serializes on writing, parses on reading, and keeps what it knows of each
 * entry — present, known to be absent, or unavailable.
 *
 *   - Commands `<ns>:set|remove|clear|refresh`, engaged after validation (C.3).
 *   - Queries `<ns>:get|keys`, on the integrated observation only (C.5).
 *   - Events `<ns>:changed|changedElsewhere|refreshed|failed`.
 *
 * A change made by another document reaches it as a `storage` notification of
 * unknown antecedent: it is integrated and announced, and grants no right to
 * command (D18). The source is fixed by the class (`area`), never by the
 * application (B.4).
 *
 * Known limits: a `clear` interrupted by the host has removed some entries and
 * is announced by `failed`, the observation unchanged (a `refresh` reads the
 * host again); `get` returns the union of the value types of the entries.
 */
export abstract class StorageAdapter extends ScopedAdapter<
  "domain",
  TStorageChannel,
  TStorageObservation,
  TStorageObservation,
  TNoAdapterDependencies,
  TStorageParams
> {
  static override readonly part = "domain";
  /** The storage of the host this category reads and writes. */
  static readonly area: "localStorage" | "sessionStorage";

  /** The perimeter of an instance is its key prefix (B.3). */
  static override perimeter(params: TStorageParams): string {
    return params.prefix;
  }

  /**
   * Types the entries of the instances declared next (ADR-37):
   * `LocalStorageAdapter.entries<TCartEntries>().scope("cartStorage", { prefix: "cart:" })`.
   * Types only: nothing is checked at runtime.
   */
  static entries<TEntries extends TStorageEntries>(
    this: typeof StorageAdapter & (abstract new () => StorageAdapter)
  ): {
    scope<TNamespace extends string>(
      namespace: TNamespace,
      params: TStorageParams
    ): TAdapterInstance<TStorageChannel<TEntries>, TNamespace, "domain">;
  } {
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const category = this;
    return Object.freeze({
      scope: <TNamespace extends string>(namespace: TNamespace, params: TStorageParams) =>
        (category as unknown as typeof ScopedAdapter).scope.call(
          category,
          namespace,
          params
          // The scope of the erased base is retyped with the entries of this category.
        ) as never
    });
  }

  get dependencies(): TNoAdapterDependencies {
    return {};
  }

  protected describe(
    host: TAdapterHost<TStorageParams>
  ): TAdapterDescription<
    "domain",
    TStorageChannel,
    TStorageObservation,
    TNoAdapterDependencies,
    TStorageObservation,
    "storage"
  > {
    const { window } = host;
    const { prefix } = host.params;
    const area = (this.constructor as typeof StorageAdapter).area;
    const storage = (): Storage => window[area];
    const ownKeys = (): string[] => {
      const keys: string[] = [];
      const source = storage();
      for (let index = 0; index < source.length; index++) {
        const key = source.key(index);
        if (key !== null && key.startsWith(prefix)) keys.push(key);
      }
      return keys;
    };
    const read = (): TStorageObservation => {
      try {
        const entries: Record<string, TStorageEntryState> = {};
        for (const key of ownKeys()) {
          // Listed just above, in the same synchronous read: the entry is present.
          entries[key.slice(prefix.length)] = parse(storage().getItem(key)!);
        }
        return Object.freeze({ entries: Object.freeze(entries), unavailable: null });
      } catch (error) {
        return Object.freeze({ entries: Object.freeze({}), unavailable: reasonOf(error) });
      }
    };
    const announce = (
      reaction: TStorageReaction,
      operation: "set" | "remove" | "clear",
      keys: string[]
    ) => reaction.emit("changed", { operation, keys: Object.freeze(keys) });

    return {
      read,
      initial: (observation) => observation,
      refresh: {
        react: (observation, reaction) => reaction.observe(observation),
        refreshed: (observation) => ({ count: Object.keys(observation.entries).length })
      },
      events: { changed: true, changedElsewhere: true },
      notifications: {
        // Only another document changes a storage behind this one: never correlatable (C.4).
        storage: notification<TStorageReaction, { key: string | null; raw: string | null }>({
          target: "window",
          type: "storage",
          origin: "unknown",
          admits: (event) => {
            const { key, storageArea } = event as StorageEvent;
            try {
              return storageArea === storage() && (key === null || key.startsWith(prefix));
            } catch {
              return false;
            }
          },
          capture: (event) => {
            const { key, newValue } = event as StorageEvent;
            return { key: key === null ? null : key.slice(prefix.length), raw: newValue };
          },
          react: (
            { key, raw },
            reaction,
            classification
          ) => {
            const previous = reaction.observation;
            // A key of null: the whole storage was cleared elsewhere.
            const keys = key === null ? Object.keys(previous.entries) : [key];
            const changes: Record<string, TStorageEntryState | undefined> = {};
            for (const own of keys) {
              changes[own] = key === null || raw === null
                ? undefined
                : parse(raw);
            }
            reaction.observe(withEntries(previous, changes));
            reaction.emit("changedElsewhere", { keys: Object.freeze(keys), classification });
          }
        })
      },
      operations: {
        set: operation<
          TStorageReaction,
          { readonly key: string; readonly value: TStorageValue },
          { readonly key: string; readonly value: TStorageValue }
        >({
          prepare: ({ key, value }) => {
            if (typeof key !== "string" || key === "") {
              throw new Error("a storage entry needs a key");
            }
            const json = JSON.stringify(value);
            if (json === undefined) throw new Error(`the value of "${key}" is not JSON`);
            return { key, value: JSON.parse(json) as TStorageValue };
          },
          effect: ({ key, value }) => {
            storage().setItem(prefix + key, JSON.stringify(value));
            return { key, value };
          },
          react: ({ key, value }, reaction) => {
            reaction.observe(
              withEntries(reaction.observation, {
                [key]: Object.freeze({ state: "present", value })
              })
            );
            announce(
              reaction,
              "set",
              [key]
            );
          }
        }),
        remove: operation<TStorageReaction, { readonly key: string }, string>({
          prepare: ({ key }) => {
            if (typeof key !== "string" || key === "") {
              throw new Error("a storage entry needs a key");
            }
            return { key };
          },
          effect: ({ key }) => {
            storage().removeItem(prefix + key);
            return key;
          },
          react: (key, reaction) => {
            reaction.observe(withEntries(reaction.observation, { [key]: undefined }));
            announce(
              reaction,
              "remove",
              [key]
            );
          }
        }),
        clear: operation<TStorageReaction, null, string[]>({
          effect: () => {
            const removed = ownKeys();
            for (const key of removed) storage().removeItem(key);
            return removed.map((key) => key.slice(prefix.length));
          },
          react: (keys, reaction) => {
            reaction.observe(
              Object.freeze({
                entries: Object.freeze({}),
                unavailable: reaction.observation.unavailable
              })
            );
            announce(
              reaction,
              "clear",
              keys
            );
          }
        })
      },
      queries: {
        get: (observation, { key }) => {
          if (observation.unavailable !== null) {
            return { state: "unavailable", reason: observation.unavailable };
          }
          return observation.entries[key] ?? { state: "absent" };
        },
        keys: (observation) => Object.freeze(Object.keys(observation.entries).sort())
      }
    };
  }
}

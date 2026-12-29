/**
 * Fixtures of tests/unit/domain/host/ — an adapter of the domain with several
 * instances, written on the base as a class of the catalogue would be. It
 * exercises what the history does not: `scope` and perimeters, a notification
 * never correlatable, a resource held on the host, a domain part (no `trigger`).
 */
import {
  notification,
  operation,
  ScopedAdapter,
  type TAdapterChannel,
  type TAdapterDescription,
  type TAdapterHost,
  type TAdapterReaction
} from "@bonsai/host";
// The registry of the catalogue is internal to @bonsai/host: only its modules and these tests use it.
import { builtin } from "../../../../packages/host/src/adapter/adapter.builtin";

export type TEntries = Readonly<Record<string, string>>;

export type TPrefixStoreChannel = TAdapterChannel<{
  readonly commands: {
    readonly set: { readonly key: string; readonly value: string };
    readonly guard: null;
    readonly release: null;
  };
  readonly events: {
    readonly changed: { readonly key: string; readonly value: string };
    readonly changedElsewhere: { readonly key: string; readonly classification: string };
  };
  readonly queries: {
    readonly get: { readonly params: { readonly key: string }; readonly result: string | null };
  };
}, { readonly count: number }>;

type TParams = { readonly prefix: string };
type TNoDependencies = Readonly<Record<never, never>>;
type TReaction = TAdapterReaction<"domain", TPrefixStoreChannel, TEntries, TNoDependencies>;

/** Counts the exit guards currently installed on the host, for the tests. */
export const guards = { installed: 0 };

export class PrefixStoreAdapter extends ScopedAdapter<
  "domain",
  TPrefixStoreChannel,
  TEntries,
  TEntries,
  TNoDependencies,
  TParams
> {
  static override readonly category = "prefixStore";
  static override readonly part = "domain";

  static override perimeter(params: TParams): string {
    return params.prefix;
  }

  get dependencies(): TNoDependencies {
    return {};
  }

  protected describe(
    host: TAdapterHost<TParams>
  ): TAdapterDescription<
    "domain",
    TPrefixStoreChannel,
    TEntries,
    TNoDependencies,
    TEntries,
    "storage"
  > {
    const { window } = host;
    const { prefix } = host.params;
    const read = (): TEntries => {
      const entries: Record<string, string> = {};
      for (let index = 0; index < window.localStorage.length; index++) {
        const key = window.localStorage.key(index)!;
        if (key.startsWith(prefix)) {
          entries[key.slice(prefix.length)] = window.localStorage.getItem(key)!;
        }
      }
      return Object.freeze(entries);
    };
    const onExit = (): void => undefined;
    return {
      read,
      initial: (entries) => entries,
      refresh: {
        react: (entries, reaction) => reaction.observe(entries),
        refreshed: (entries) => ({ count: Object.keys(entries).length })
      },
      events: { changed: true, changedElsewhere: true },
      notifications: {
        storage: notification<TReaction, { key: string; value: string | null }>({
          target: "window",
          type: "storage",
          origin: "unknown",
          capture: (event) => {
            const { key, newValue } = event as StorageEvent;
            return { key: key ?? "", value: newValue };
          },
          react: (
            { key, value },
            reaction,
            classification
          ) => {
            if (!key.startsWith(prefix)) return;
            const own = key.slice(prefix.length);
            reaction.observe(Object.freeze({ ...reaction.observation, [own]: value ?? "" }));
            reaction.emit("changedElsewhere", { key: own, classification });
          }
        })
      },
      operations: {
        set: operation<
          TReaction,
          { readonly key: string; readonly value: string },
          { key: string; value: string }
        >({
          prepare: (payload) => {
            if (payload.key === "") throw new Error("an entry needs a key");
            return payload;
          },
          effect: ({ key, value }) => {
            window.localStorage.setItem(prefix + key, value);
            return { key, value };
          },
          react: ({ key, value }, reaction) => {
            reaction.observe(Object.freeze({ ...reaction.observation, [key]: value }));
            reaction.emit("changed", { key, value });
          }
        }),
        guard: operation<TReaction, null, null>({
          effect: (_payload, holds) => {
            window.addEventListener("beforeunload", onExit);
            guards.installed++;
            holds.hold("guard", () => {
              window.removeEventListener("beforeunload", onExit);
              guards.installed--;
            });
            return null;
          }
        }),
        release: operation<TReaction, null, null>({
          effect: (_payload, holds) => {
            holds.release("guard");
            return null;
          }
        })
      },
      queries: { get: (entries, { key }) => entries[key] ?? null }
    };
  }
}

builtin(PrefixStoreAdapter);

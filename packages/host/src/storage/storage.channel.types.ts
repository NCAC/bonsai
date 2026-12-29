import type { TAdapterChannel } from "../adapter/adapter.channel.types";
import type { TNotificationClassification } from "../adapter/adapter.description.types";

/**
 * A JSON value, read-only (ADR-37): what a storage writes and gives back.
 * Read-only arrays and objects are accepted, so that the entries of the
 * application can be declared `readonly`.
 */
export type TStorageValue =
  | string
  | number
  | boolean
  | null
  | readonly TStorageValue[]
  | { readonly [key: string]: TStorageValue };

/**
 * The entries of a storage instance, as the application declares them
 * (ADR-37): key → JSON value. A declaration, not a validation: a value written
 * by another script is checked by the schema of the Entity that receives it.
 */
export type TStorageEntries = Readonly<Record<string, TStorageValue>>;

/**
 * What a storage knows of one entry (sheet, rubric 17): present with its
 * value, known to be absent, or unavailable — unreadable, or not JSON.
 */
export type TStorageRead<TValue> =
  | { readonly state: "present"; readonly value: TValue }
  | { readonly state: "absent" }
  | { readonly state: "unavailable"; readonly reason: string };

/** The state of an entry integrated in the observation. */
export type TStorageEntryState =
  | { readonly state: "present"; readonly value: TStorageValue }
  | { readonly state: "unavailable"; readonly reason: string };

/**
 * The observation of a storage instance: its entries, by key without the
 * prefix, or the reason why the storage of the host cannot be read at all.
 */
export type TStorageObservation = {
  readonly entries: Readonly<Record<string, TStorageEntryState>>;
  readonly unavailable: string | null;
};

/** Creation parameters of a storage instance: its perimeter. */
export type TStorageParams = {
  /** Prefix of the keys of the instance; no prefix may extend another (B.3). */
  readonly prefix: string;
};

/** Operations of a storage that change entries. */
export type TStorageOperation = "set" | "remove" | "clear";

/** One `set` per key of the declared entries, each with the type of its value. */
type TSetPayload<TEntries extends TStorageEntries> = {
  readonly [TKey in keyof TEntries & string]: {
    readonly key: TKey;
    readonly value: TEntries[TKey];
  };
}[keyof TEntries & string];

/**
 * The Channel of a storage instance (sheets of the local and session storage).
 *
 *   - Commands: `set`, `remove`, `clear`, and `refresh` (common trunk).
 *   - Queries: `get` (present, absent or unavailable), `keys` — the integrated
 *     observation only, never a fresh reading of the host (C.5).
 *   - Events: `changed` (a confirmed change), `changedElsewhere` (a change seen
 *     from another document, always of unknown antecedent), `refreshed`, `failed`.
 */
export type TStorageChannel<TEntries extends TStorageEntries = TStorageEntries> = TAdapterChannel<{
  readonly commands: {
    readonly set: TSetPayload<TEntries>;
    readonly remove: { readonly key: keyof TEntries & string };
    readonly clear: null;
  };
  readonly events: {
    readonly changed: { readonly operation: TStorageOperation; readonly keys: readonly string[] };
    readonly changedElsewhere: {
      readonly keys: readonly string[];
      readonly classification: TNotificationClassification;
    };
  };
  readonly queries: {
    readonly get: {
      readonly params: { readonly key: keyof TEntries & string };
      readonly result: TStorageRead<TEntries[keyof TEntries & string]>;
    };
    readonly keys: { readonly params: null; readonly result: readonly string[] };
  };
}, { readonly count: number }>;

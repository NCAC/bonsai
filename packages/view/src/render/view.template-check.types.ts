import type { TProjectionTemplate } from "./view.template-bindings.types";

/** A template binding after its checks at description (internal). */
export type TCheckedBinding = {
  readonly key: string;
  readonly template: TProjectionTemplate;
  readonly query:
    | { readonly namespace: string; readonly name: string; readonly key: string }
    | null;
  readonly params: unknown;
  readonly on: readonly string[];
  /** Keys of the local state that re-run the binding (ADR-17); empty when it reads none. */
  readonly local: readonly string[];
  /** With a Query: `(result, local?)`; without: `(local)`. */
  readonly select: ((first: unknown, local?: unknown) => unknown) | null;
};

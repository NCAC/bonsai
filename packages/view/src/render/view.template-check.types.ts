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
  readonly select: ((result: unknown) => unknown) | null;
};

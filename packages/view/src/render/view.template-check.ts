import { BonsaiError, type TBonsaiErrorCode } from "@bonsai/error";
import type { TFeatureContract } from "@bonsai/feature";
import type { TViewContract } from "../view.contract.types";
import { parseNamespacedKey } from "../view.namespaced-key";
import type { TProjectionTemplate, TQueryBinding } from "./view.template-bindings.types";
import type { TCheckedBinding } from "./view.template-check.types";

/** What `templates` declares, before any check. */
export type TDeclaredTemplates = Readonly<
  Record<
    string,
    & Partial<Omit<TQueryBinding<TViewContract, never>, "local">>
    & { template?: TProjectionTemplate; local?: readonly string[] }
  >
>;

/**
 * Checks the declared `templates` against the contract (O2, ADR-26): keys are
 * UI keys or a lone `root`, every `query` and every Event of `on` is declared,
 * a binding with a Query has a non-empty `on` or `local`, a binding without
 * Query reads the local state or nothing (ADR-17). The keys of `local` are
 * checked against the local state when the View is created.
 */
export function checkTemplates(parameters: {
  declared: TDeclaredTemplates | null;
  features: TFeatureContract;
  selectors: Readonly<Record<string, string>>;
  initial: string;
  /** Whether `root` is allowed: a Behavior has no part to cover (ADR-21). */
  allowRoot: boolean;
  component: string;
}): TCheckedBinding[] {
  const { declared, features, selectors, initial, allowRoot, component } = parameters;
  if (declared === null) return [];
  const fail = (
    code: TBonsaiErrorCode,
    message: string,
    suggestion?: string
  ): never => {
    throw new BonsaiError(
      code,
      message,
      suggestion === undefined ? { component } : { component, suggestion }
    );
  };
  const keys = Object.keys(declared);
  if (keys.includes("root") && !allowRoot) {
    fail(
      "UNKNOWN_TEMPLATE_KEY",
      "templates.root is refused: a Behavior has no part, it binds templates on its own UI keys only (ADR-21)."
    );
  }
  if (keys.includes("root")) {
    if (keys.length > 1) {
      fail(
        "ROOT_TEMPLATE_EXCLUSIVE",
        `templates.root covers the whole part; it excludes the keys ${
          keys.filter((key) => key !== "root").join(", ")
        }.`
      );
    }
    if (initial !== "") {
      fail(
        "ROOT_TEMPLATE_EXCLUSIVE",
        "templates.root covers the whole part; `template` must stay empty."
      );
    }
  }
  return keys.map((key): TCheckedBinding => {
    const binding = declared[key]!;
    if (key !== "root" && selectors[key] === undefined) {
      fail(
        "UNKNOWN_TEMPLATE_KEY",
        `templates.${key} is neither a UI key nor "root".`,
        `Declare "${key}" in uiEvents and uiElements.`
      );
    }
    if (typeof binding.template?.create !== "function") {
      fail("MISSING_TEMPLATE", `templates.${key} has no template (create/setup/project).`);
    }
    const local = (binding.local ?? []) as readonly string[];
    if (!Array.isArray(local) || local.some((name) => typeof name !== "string")) {
      fail("INVALID_LOCAL_KEYS", `templates.${key}.local must be a list of local state keys.`);
    }
    const select = (binding.select as TCheckedBinding["select"] | undefined) ?? null;
    if (binding.query === undefined) {
      if (
        binding.on !== undefined || binding.params !== undefined ||
        (select !== null && local.length === 0)
      ) {
        fail(
          "MISSING_QUERY",
          `templates.${key} declares on, select or params without a query nor local keys.`,
          "Add the Query that feeds it, list in `local` the local state keys it reads, or make it static."
        );
      }
      return { key, template: binding.template!, query: null, params: null, on: [], local, select };
    }
    const query = parseNamespacedKey(binding.query);
    if (!features[query.namespace]?.queries.includes(query.name)) {
      fail(
        "UNDECLARED_QUERY",
        `templates.${key} reads "${binding.query}", which is not declared.`,
        `Add "${query.name}" to features.${query.namespace}.queries.`
      );
    }
    const on = (binding.on ?? []) as readonly string[];
    if (on.length === 0 && local.length === 0) {
      fail(
        "MISSING_ON",
        `templates.${key} reads "${binding.query}" but no Event nor local key re-runs it.`,
        "List in `on` the Events that change its result, or in `local` the local state keys it depends on."
      );
    }
    for (const eventKey of on) {
      const event = parseNamespacedKey(eventKey);
      if (!features[event.namespace]?.listens.includes(event.name)) {
        fail(
          "UNDECLARED_LISTEN",
          `templates.${key} is re-run by "${eventKey}", which is not listened to.`,
          `Add "${event.name}" to features.${event.namespace}.listens.`
        );
      }
    }
    return {
      key,
      template: binding.template!,
      query: { ...query, key: binding.query },
      params: binding.params ?? null,
      on,
      local,
      select
    };
  });
}

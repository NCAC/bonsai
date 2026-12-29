import { BonsaiError } from "@bonsai/error";
import { type Behavior, GIVE_PARAMS } from "./behavior.class";
import type { TBehaviorClass, TBehaviorEntry } from "./behavior.types";

/**
 * Reads the `behaviors` of a View once (ADR-21): one instance per entry, given
 * its parameters, in declaration order. The same Behavior twice is refused.
 *
 * @internal
 */
export function readBehaviors(parameters: {
  entries: readonly TBehaviorEntry[];
  component: string;
}): Behavior[] {
  const { entries, component } = parameters;
  const seen = new Set<TBehaviorClass>();
  return entries.map((entry) => {
    const declared = typeof entry === "function" ? { behavior: entry, params: {} } : entry;
    if (typeof declared?.behavior !== "function") {
      throw new BonsaiError(
        "INVALID_BEHAVIOR",
        `${component}.behaviors lists something that is neither a Behavior class nor Behavior.with(values).`,
        { component }
      );
    }
    if (seen.has(declared.behavior)) {
      throw new BonsaiError(
        "DUPLICATE_BEHAVIOR",
        `${component} declares ${declared.behavior.name} twice (ADR-21).`,
        {
          component,
          suggestion: "For two configurations, declare two subclasses of the Behavior."
        }
      );
    }
    seen.add(declared.behavior);
    const BehaviorClass = declared.behavior as unknown as new () => Behavior;
    const instance = new BehaviorClass();
    instance[GIVE_PARAMS](declared.params as Readonly<Record<string, unknown>>);
    return instance;
  });
}

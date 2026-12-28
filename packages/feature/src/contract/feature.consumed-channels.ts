import { BonsaiError } from "@bonsai/error";

/** The token a contract entry references: of its Feature, or of its adapter. */
type TReferencedToken = { readonly namespace: string; readonly events?: readonly string[] };

/** What a consumer declares for one Channel, Feature or adapter alike. */
export type TConsumedChannel = {
  readonly feature?: { readonly channel: TReferencedToken };
  readonly adapter?: { readonly channel: TReferencedToken };
  readonly listens: readonly string[];
  readonly triggers?: readonly string[];
  readonly queries: readonly string[];
};

/** Every Channel a consumer reaches, by namespace. */
export type TConsumedChannels = Readonly<Record<string, TConsumedChannel>>;

/**
 * Joins the `features` and the `adapters` a View, a Behavior or a Composer
 * declares (ADR-36): both reach a Channel the same way (A3), so the rest of
 * the description reads them as one table.
 *
 * Refuses a namespace declared in both: the flat keys (`"history:back"`)
 * would no longer say which Channel they name.
 *
 * @internal
 */
export function mergeConsumedChannels(
  features: TConsumedChannels,
  adapters: TConsumedChannels,
  component: string
): TConsumedChannels {
  for (const [key, entry] of [...Object.entries(features), ...Object.entries(adapters)]) {
    checkEntry(
      key,
      entry,
      component
    );
  }
  const merged: Record<string, TConsumedChannel> = { ...features };
  for (const [namespace, entry] of Object.entries(adapters)) {
    if (Object.prototype.hasOwnProperty.call(features, namespace)) {
      throw new BonsaiError(
        "DUPLICATE_CHANNEL",
        `${component} declares "${namespace}" both in \`features\` and in \`adapters\`. ` +
          `A namespace names one Channel: keep a single declaration.`
      );
    }
    merged[namespace] = entry;
  }
  return merged;
}

/**
 * I87 — the key of an entry is the namespace of the Channel it references,
 * which the types check only where a message is used; and D16 — every listened
 * Event is one the owner declares, so that a typo does not silently listen to
 * nothing.
 */
function checkEntry(
  key: string,
  entry: TConsumedChannel,
  component: string
): void {
  // Every entry references a Feature or an adapter, whose class carries its token (I73, ADR-36).
  const token = (entry.feature ?? entry.adapter)!.channel;
  if (token.namespace !== key) {
    throw new BonsaiError(
      "CONTRACT_KEY_MISMATCH",
      `${component} declares under "${key}" the Channel "${token.namespace}" (I87)`,
      { component, suggestion: `Rename the key "${key}" to "${token.namespace}".` }
    );
  }
  const declared = token.events;
  if (declared === undefined) return;
  for (const event of entry.listens) {
    if (!declared.includes(event)) {
      throw new BonsaiError(
        "UNDECLARED_MESSAGE",
        `${component} listens to "${key}:${event}", which "${key}" does not emit (D16)`,
        {
          component,
          suggestion: `Listen to one of the Events of "${key}": ${declared.join(", ")}.`
        }
      );
    }
  }
}

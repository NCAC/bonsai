import { BonsaiError } from "@bonsai/error";

/** What a consumer declares for one Channel, Feature or adapter alike. */
export type TConsumedChannel = {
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
  adapters: TConsumedChannels | undefined,
  component: string
): TConsumedChannels {
  if (adapters === undefined) return features;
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

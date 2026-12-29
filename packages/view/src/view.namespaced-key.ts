import { BonsaiError } from "@bonsai/error";

/** Splits a `"namespace:name"` key; a malformed key is an error (MALFORMED_KEY). */
export function parseNamespacedKey(key: string): { namespace: string; name: string } {
  const separatorIndex = key.indexOf(":");
  if (separatorIndex <= 0 || separatorIndex === key.length - 1) {
    throw new BonsaiError(
      "MALFORMED_KEY",
      `Malformed namespaced key "${key}". Expected "namespace:name".`
    );
  }
  return { namespace: key.slice(0, separatorIndex), name: key.slice(separatorIndex + 1) };
}

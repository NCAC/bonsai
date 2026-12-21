import { BonsaiError } from "@bonsai/error";
import type { TCausalContext } from "@bonsai/types";

/**
 * Attaches the causal context where a framework error was born (ADR-04). The
 * innermost boundary wins: a context already attached is kept. Errors raised
 * by application code are left untouched — their context is in the trace.
 */
export function attachContext(error: unknown, context: TCausalContext): void {
  if (!(error instanceof BonsaiError) || error.context !== undefined) return;
  Object.defineProperty(
    error,
    "context",
    { value: context, enumerable: true, writable: false, configurable: false }
  );
}

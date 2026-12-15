/**
 * @bonsai/kernel — execution kernel of the Bonsai framework.
 *
 * Exports:
 * - `Root` and the kernel types: the execution kernel (theory §13, annex C)
 * - Channel contract types: `TChannelDefinition`, `TChannelToken`, `TTokenDef`
 *
 * @packageDocumentation
 */

export type {
  TChannelDefinition,
  TChannelToken,
  TTokenDef
} from "./types/kernel.channel-contract.types";

export { Root } from "./root/root.class";
export type { TRootOptions } from "./root/root.options.types";
export { capture } from "./kernel.capture";
export { reportToConsole } from "./kernel.console-report";
export type { TTraceConsole } from "./kernel.console-report";
export { TransportError, StartupError, InvariantError, ManifestError } from "./kernel.errors";
export type { TTransportErrorCode, TManifestErrorCode } from "./kernel.errors";
export type * from "./types/kernel.component.types";
export type * from "./types/kernel.contexts.types";
export type * from "./types/kernel.trace.types";
export { DESCRIBE, describeComponent } from "./kernel.component-description";
export type { TDescribable } from "./kernel.component-description";

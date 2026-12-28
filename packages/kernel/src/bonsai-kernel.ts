/**
 * @bonsai/kernel — execution kernel of the Bonsai framework.
 *
 * Exports:
 * - `Root` and the kernel types: the execution kernel (theory §13, annex C)
 * - Channel contract types: `TChannelDefinition`, `TChannelToken`, `TTokenChannel`
 *
 * @packageDocumentation
 */

export type {
  TAdapterPart,
  TAdapterToken,
  TChannelDefinition,
  TChannelToken,
  TTokenChannel
} from "./types/kernel.channel-contract.types";

export { capture } from "./kernel.capture";
export { DESCRIBE, describeComponent } from "./kernel.component-description";
export type { TDescribable } from "./kernel.component-description";
export { reportToConsole } from "./kernel.console-report";
export type { TTraceConsole } from "./kernel.console-report";
export { InvariantError, ManifestError, StartupError, TransportError } from "./kernel.errors";
export type { TManifestErrorCode, TTransportErrorCode } from "./kernel.errors";
export { Root } from "./root/root.class";
export type { TChannelRegistryEntry, TRootInspection } from "./root/root.inspection";
export type { TRootOptions } from "./root/root.options.types";
export { wasAdopted } from "./root/structure/root.part-materialization";
export {
  holdsAttributedContent,
  ownerPartOf,
  partElement
} from "./root/structure/root.part-ownership";
export type * from "./types/kernel.component.types";
export type * from "./types/kernel.contexts.types";
export type * from "./types/kernel.trace.types";

import { BonsaiError } from "@bonsai/error";

/**
 * The adapters of the catalogue are written by Bonsai (B.1); an application
 * may only specialize them through their extension points (B.4). TypeScript
 * has no `final`: this registry lets the base refuse, at startup, a subclass
 * that redefines a reserved member (ADR-36).
 *
 * @internal Not exported by `@bonsai/host`: only the modules of the catalogue
 * (and the tests of the base) register a class.
 */
const builtins = new WeakSet<object>();

/** Members that only a class of the catalogue may define. */
const RESERVED = ["describe", "dependencies"] as const;

/** @internal Registers a class of the catalogue. */
export function builtin<TClass extends abstract new (...args: never[]) => object>(
  adapter: TClass
): TClass {
  builtins.add(adapter);
  return adapter;
}

/**
 * @internal Refuses an instance whose class, below the last class of the
 * catalogue, redefines a reserved member.
 *
 * @throws BonsaiError `RESERVED_OPERATION`
 */
export function assertReservedMembers(instance: object, base: object): void {
  for (
    let prototype = Object.getPrototypeOf(instance) as object | null;
    prototype !== null && prototype !== base;
    prototype = Object.getPrototypeOf(prototype) as object | null
  ) {
    const owner = (prototype as { constructor: object }).constructor;
    if (builtins.has(owner)) return;
    for (const member of RESERVED) {
      if (Object.prototype.hasOwnProperty.call(prototype, member)) {
        throw new BonsaiError(
          "RESERVED_OPERATION",
          `${
            (owner as { name: string }).name
          } redefines "${member}", reserved to the adapters of the catalogue (B.4): ` +
            "a specialization only overrides its extension points"
        );
      }
    }
  }
}

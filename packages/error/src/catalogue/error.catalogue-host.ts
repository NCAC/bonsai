import type { TErrorEntry } from "../error.catalogue.types";

/** Errors of the adapters of the host. */
export const HOST_ERRORS = {
  RESERVED_OPERATION: {
    rule: "B.4",
    when: "A specialization of an adapter of the catalogue redefines a reserved member.",
    remedy: "Override only the extension points of the adapter (its projections, its parameters)."
  },
  HOST_UNAVAILABLE: {
    rule: "B.2",
    when: "The document has no window: the adapter cannot reach its source.",
    remedy: "Run the Application with a document attached to a window."
  },
  MISSING_PERIMETER: {
    rule: "B.3",
    when: "A category of several instances does not declare the perimeter of its instances.",
    remedy: "Implement `static perimeter(params)` on the adapter class."
  },
  HOST_ALREADY_CLAIMED: {
    rule: "B.2",
    when: "An adapter of one instance per host is already active in another root of the host.",
    remedy: "Declare this adapter in one Application of the page only, or stop the other first."
  },
  UNDECLARED_SHORTCUT: {
    rule: "D10",
    when: "The document relays a shortcut that its parameters do not declare.",
    remedy: "Declare the shortcut in the parameters of the DocumentAdapter."
  },
  INVALID_SHORTCUT: {
    rule: "D10",
    when: "A shortcut has no key, an unknown modifier, or the keys of another.",
    remedy:
      "Write each shortcut as modifiers and one key (`Mod+K`), with Mod, Ctrl, Meta, Alt or Shift, once each."
  },
  INVALID_BREAKPOINTS: {
    rule: "ADR-38",
    when: "A breakpoint has a negative width, or the width of another.",
    remedy: "Give each breakpoint its own minimal width, of at least 0."
  }
} as const satisfies Record<string, TErrorEntry>;

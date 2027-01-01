import type { TErrorEntry } from "../error.catalogue.types";

/** Errors of the execution kernel: transport, structure, startup, invariants. */
export const KERNEL_ERRORS = {
  UNKNOWN_TARGET: {
    rule: "G6",
    when: "A message is addressed to a namespace that no Channel of the root bears.",
    remedy:
      "Check the namespace, and declare the Feature or the adapter that owns it in the Application."
  },
  UNDECLARED_MESSAGE: {
    rule: "D16",
    when: "A Command, a Query or an Event is absent from the contract of its Channel.",
    remedy: "Declare it in the Channel definition of its owner, or fix its name."
  },
  UNDECLARED_DEPENDENCY: {
    rule: "D16, D17",
    when: "A component addresses a Channel it does not declare among its dependencies.",
    remedy:
      "Declare the Channel in the dependencies of the component (features, adapters or projections.dependencies), under the key of the operation."
  },
  TARGET_NOT_READY: {
    rule: "C.1",
    when: "A Query reaches a component established but not initialized yet.",
    remedy:
      "Declare the target in dependsOn so that it is initialized first, or query it later than at startup."
  },
  TARGET_ACTIVE: {
    rule: "G5",
    when: "A Query reaches a component whose execution is in progress.",
    remedy:
      "Do not query a Channel from inside its own execution: read the state in the handler instead."
  },
  READ_ONLY: {
    rule: "A3.g",
    when: "An operation that changes something is used while answering a Query.",
    remedy: "Answer a Query by reading only: move the change to the handler of a Command."
  },
  NOT_OWNER: {
    rule: "A1.b, A3.e",
    when: "A component acts on a resource, a Channel or a child it does not own.",
    remedy:
      "Act only on your own resources and children; ask their owner through a Command otherwise."
  },
  CAUSAL_BOUND: {
    rule: "D9",
    when: "A causal chain of Commands and Events goes deeper than the bound of the root.",
    remedy:
      "Look for a cycle of Commands and Events; raise causalBound only if this depth is intended."
  },
  NOT_CAPTURABLE: {
    rule: "A3.d, G2",
    when: "A payload or a state cannot be captured by copy.",
    remedy: "Send plain data: no functions, class instances, DOM nodes, symbols or cycles."
  },
  DUPLICATE_NAMESPACE: {
    rule: "I22",
    when: "Two Channels, or two adapters, share a namespace in one root.",
    remedy: "Give each Feature and each adapter its own namespace."
  },
  NO_UNIT: {
    rule: "A5.a",
    when: "A context is used outside the validation unit it was given for.",
    remedy: "Use a context synchronously, in the handler that received it; never keep it for later."
  },
  UNRECOVERABLE: {
    rule: "G7",
    when: "The failure of a Query was caught by its author, and the unit went on.",
    remedy:
      "Do not catch the error of a Query: let the unit fail, and fix the error reported as `cause`."
  },
  PORTION_TAKEN: {
    rule: "T7",
    when: "A portion of a part is attributed twice.",
    remedy: "Give each child part its own portion key."
  },
  INVALID_DESIGNATION: {
    rule: "8.5, 9.10",
    when: "A designation resolves to no living part owned by the resolver.",
    remedy: "Resolve only the designation of your own part, while it lives."
  },
  HOST_NOT_FOUND: {
    rule: "D3",
    when: "No element of the host document matches the selector to admit.",
    remedy:
      "Check the selector against the host document, which must hold the element before start()."
  },
  NOT_AUTHORIZED: {
    rule: "A4.b, D18",
    when: "A component addresses a Channel it has no right to address.",
    remedy:
      "Command only in reaction to a fact of the user; the domain reaches the user interface only through its Events."
  },
  ROOT_ABANDONED: {
    rule: "§2.5",
    when: "A root is started from a state other than its initial one.",
    remedy: "Start an Application once; create a new one after a failed start."
  },
  NOT_MATERIALIZED: {
    rule: "9.10",
    when: "A write or a simulation aims at a part that has no element in the host document.",
    remedy: "Check that the container of the part exists and is itself materialized."
  },
  ROOT_ELEMENT_NOT_FOUND: {
    rule: "ADR-46",
    when:
      "The `root` of a View does not match exactly one free element of its slot: the server did not render it, it is already adopted, or several match.",
    remedy: "Render the element in the slot, or give each entry of the composition its own `root`."
  },
  SLOT_NOT_UNIQUE: {
    rule: "Foundation §3",
    when: "The selector of a slot does not match exactly one element of its holder.",
    remedy: "Make the slot selector match exactly one element of the markup of its holder."
  },
  NOT_A_COMPONENT: {
    rule: "ADR-14",
    when: "The framework is given a class that is not a Bonsai component.",
    remedy:
      "Pass a class that extends a component of Bonsai (Feature, View, Composer, Behavior, Foundation)."
  },
  UNKNOWN_DEPENDENCY: {
    rule: "C.1",
    when: "An initial dependency names no namespace of the Application.",
    remedy: "Fix the namespace in dependsOn, or add the missing Feature to the Application."
  },
  CYCLIC_DEPENDENCIES: {
    rule: "C.1",
    when: "The initial dependencies of the Features form a cycle.",
    remedy: "Break the cycle: one of these Features must not need the others at startup."
  },
  STARTUP_FAILED: {
    rule: "§2.5",
    when: "The startup unit failed: the model under construction is abandoned.",
    remedy: "Read `cause`: it holds the error that made the startup fail."
  },
  INVARIANT_VIOLATED: {
    rule: "A4.a",
    when: "A business invariant of an Entity is false at the end of a validation unit.",
    remedy:
      "Fix the mutation that breaks the invariant, or the invariant itself; the unit was rolled back."
  },
  INVARIANT: {
    rule: "ADR-06",
    when: "An assertion of the framework failed.",
    remedy: "Read the message: it states the condition that does not hold."
  },
  UNKNOWN_ENTITY_KEY: {
    rule: "I53",
    when: "A Feature declares onXxxEntityUpdated for a key its Entity does not have.",
    remedy: "Name the handler after a key of the initial state of the Entity, or add that key."
  }
} as const satisfies Record<string, TErrorEntry>;

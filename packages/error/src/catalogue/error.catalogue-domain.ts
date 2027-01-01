import type { TErrorEntry } from "../error.catalogue.types";

/** Errors of the Application, its Features, Entities, Composers and router. */
export const DOMAIN_ERRORS = {
  NOT_AN_ADAPTER: {
    rule: "ADR-36",
    when: "`adapters` lists a class that is not an adapter of the host.",
    remedy: "List classes that extend an adapter of @bonsai/host, or instances made with scope()."
  },
  SCOPE_REQUIRED: {
    rule: "B.3",
    when: "An adapter of a category of several instances is listed without its scope.",
    remedy: "Declare each instance with `Adapter.scope(namespace, params)`."
  },
  DUPLICATE_ADAPTER: {
    rule: "A5.d, D7",
    when: "Two adapters of the same category of one instance are declared.",
    remedy: "Keep one adapter per category: a source of the host is admitted by one instance only."
  },
  OVERLAPPING_PERIMETERS: {
    rule: "A1, B.3",
    when: "Two instances of one category have perimeters where one extends the other.",
    remedy:
      "Choose perimeters (prefixes) of which none extends another, in this root and the others of the host."
  },
  NAMESPACE_UNKNOWN_REFERENCE: {
    rule: "I70",
    when: "A Feature or an adapter declares a Channel that the Application does not have.",
    remedy: "Fix the namespace, or add the Feature or the adapter it names to the Application."
  },
  ADAPTER_OUTSIDE_ADAPTERS: {
    rule: "ADR-36",
    when: "A Feature declares the token of an adapter outside its `adapters` key.",
    remedy: "Declare it under `adapters.listens`, `adapters.queries` or `adapters.triggers`."
  },
  NOT_A_DOMAIN_ADAPTER: {
    rule: "A4.b",
    when:
      "A Feature declares an adapter of the user interface, or one the Application does not have.",
    remedy:
      "A Feature reaches only the adapters of the domain declared in the Application: declare the adapter there, or remove it."
  },
  MISSING_DOCUMENT: {
    rule: "D3",
    when: "A Foundation or adapters are given without the host document.",
    remedy: "Pass `document` to the Application."
  },
  ALREADY_STARTED: {
    rule: "§2.5",
    when: "start() is called on an Application already started.",
    remedy: "Start an Application once."
  },
  FEATURE_DEPENDENCY_NOT_QUERIED: {
    rule: "C.1",
    when: "A Feature depends on a Channel for its startup without declaring it among its Queries.",
    remedy: "Declare the dependency in `queries` or in `adapters.queries`."
  },
  UNKNOWN_SERVER_STATE: {
    rule: "ADR-24 H5",
    when: "`serverState` names a Feature that the Application does not have.",
    remedy: "Key `serverState` by the namespaces of the Features of the Application."
  },
  FEATURE_MISSING_CHANNEL: {
    rule: "I73",
    when: "A Feature class has no static `channel` token.",
    remedy: "Add `static readonly channel = { namespace: \"…\" }` to the class, with its namespace."
  },
  FEATURE_CHANNEL_NAMESPACE_MISMATCH: {
    rule: "I22, I73",
    when:
      "The namespace of the channel token of a Feature differs from its key in the Application.",
    remedy: "Make the key of the Feature in the Application and its channel.namespace the same."
  },
  NOT_STARTED: {
    rule: "I94",
    when: "Something that exists only once the Application is started is used before.",
    remedy: "Call start() on the Application first."
  },
  INVALID_SNAPSHOT: {
    rule: "ADR-40",
    when: "A snapshot given to the DevTools cannot be restored.",
    remedy:
      "Restore a snapshot taken by getSnapshot() of an Application with the same Features; read `cause` for the detail."
  },
  AMBIGUOUS_ROOT: {
    rule: "ADR-46",
    when:
      "A View that declares `uiElements.root` is composed several times, and one of its entries has no `root`.",
    remedy: "Give each entry of that View a `root` that identifies its element."
  },
  DUPLICATE_KEY: {
    rule: "T3",
    when: "Two entries of a composition, or two items of a list, have the same key.",
    remedy: "Give each entry or item a unique key."
  },
  UNKNOWN_VIEW: {
    rule: "Composer §1",
    when: "A composition names a View absent from the catalogue of its Composer.",
    remedy: "Add the View to the `views` of the Composer, or fix its name."
  },
  OUTSIDE_HANDLER: {
    rule: "C.3, G5",
    when: "An operation reserved to handlers is used outside one.",
    remedy: "Use it inside a handler; outside, observe through a Query or an Event."
  },
  CONTRACT_KEY_MISMATCH: {
    rule: "I87",
    when:
      "The key of an entry of `features` or `adapters` is not the namespace of the Channel it references.",
    remedy: "Key each entry by the namespace of its Feature or adapter."
  },
  DUPLICATE_CHANNEL: {
    rule: "ADR-36",
    when: "A namespace is declared both in `features` and in `adapters`.",
    remedy: "Keep a single declaration: a namespace names one Channel."
  },
  NAMESPACE_INVALID_FORMAT: {
    rule: "I21",
    when: "A namespace is empty, or not camelCase.",
    remedy:
      "Use a camelCase namespace: lowercase first letter, letters only (`cart`, `userProfile`)."
  },
  NAMESPACE_RESERVED: {
    rule: "I71",
    when: "A namespace is reserved by the framework.",
    remedy: "Choose another namespace."
  },
  INVALID_LOCATION: {
    rule: "ADR-13",
    when: "A location is not a path of the application.",
    remedy: "Pass a location of the form \"/path?query#hash\", starting with a slash."
  }
} as const satisfies Record<string, TErrorEntry>;

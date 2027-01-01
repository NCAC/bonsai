/**
 * @bonsai/error - Version 1.0.0-rc.1
 * Bundled by Bonsai Build System
 * Date: 2027-01-01T12:47:52.123Z
 */
/** Errors of the Application, its Features, Entities, Composers and router. */
const DOMAIN_ERRORS = {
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
        remedy: "Choose perimeters (prefixes) of which none extends another, in this root and the others of the host."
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
        when: "A Feature declares an adapter of the user interface, or one the Application does not have.",
        remedy: "A Feature reaches only the adapters of the domain declared in the Application: declare the adapter there, or remove it."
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
        when: "The namespace of the channel token of a Feature differs from its key in the Application.",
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
        remedy: "Restore a snapshot taken by getSnapshot() of an Application with the same Features; read `cause` for the detail."
    },
    AMBIGUOUS_ROOT: {
        rule: "ADR-46",
        when: "A View that declares `uiElements.root` is composed several times, and one of its entries has no `root`.",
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
        when: "The key of an entry of `features` or `adapters` is not the namespace of the Channel it references.",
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
        remedy: "Use a camelCase namespace: lowercase first letter, letters only (`cart`, `userProfile`)."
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
};

/** Errors of the adapters of the host. */
const HOST_ERRORS = {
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
        remedy: "Write each shortcut as modifiers and one key (`Mod+K`), with Mod, Ctrl, Meta, Alt or Shift, once each."
    },
    INVALID_BREAKPOINTS: {
        rule: "ADR-38",
        when: "A breakpoint has a negative width, or the width of another.",
        remedy: "Give each breakpoint its own minimal width, of at least 0."
    }
};

/** Errors of the execution kernel: transport, structure, startup, invariants. */
const KERNEL_ERRORS = {
    UNKNOWN_TARGET: {
        rule: "G6",
        when: "A message is addressed to a namespace that no Channel of the root bears.",
        remedy: "Check the namespace, and declare the Feature or the adapter that owns it in the Application."
    },
    UNDECLARED_MESSAGE: {
        rule: "D16",
        when: "A Command, a Query or an Event is absent from the contract of its Channel.",
        remedy: "Declare it in the Channel definition of its owner, or fix its name."
    },
    UNDECLARED_DEPENDENCY: {
        rule: "D16, D17",
        when: "A component addresses a Channel it does not declare among its dependencies.",
        remedy: "Declare the Channel in the dependencies of the component (features, adapters or projections.dependencies), under the key of the operation."
    },
    TARGET_NOT_READY: {
        rule: "C.1",
        when: "A Query reaches a component established but not initialized yet.",
        remedy: "Declare the target in dependsOn so that it is initialized first, or query it later than at startup."
    },
    TARGET_ACTIVE: {
        rule: "G5",
        when: "A Query reaches a component whose execution is in progress.",
        remedy: "Do not query a Channel from inside its own execution: read the state in the handler instead."
    },
    READ_ONLY: {
        rule: "A3.g",
        when: "An operation that changes something is used while answering a Query.",
        remedy: "Answer a Query by reading only: move the change to the handler of a Command."
    },
    NOT_OWNER: {
        rule: "A1.b, A3.e",
        when: "A component acts on a resource, a Channel or a child it does not own.",
        remedy: "Act only on your own resources and children; ask their owner through a Command otherwise."
    },
    CAUSAL_BOUND: {
        rule: "D9",
        when: "A causal chain of Commands and Events goes deeper than the bound of the root.",
        remedy: "Look for a cycle of Commands and Events; raise causalBound only if this depth is intended."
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
        remedy: "Do not catch the error of a Query: let the unit fail, and fix the error reported as `cause`."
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
        remedy: "Check the selector against the host document, which must hold the element before start()."
    },
    NOT_AUTHORIZED: {
        rule: "A4.b, D18",
        when: "A component addresses a Channel it has no right to address.",
        remedy: "Command only in reaction to a fact of the user; the domain reaches the user interface only through its Events."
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
        when: "The `root` of a View does not match exactly one free element of its slot: the server did not render it, it is already adopted, or several match.",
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
        remedy: "Pass a class that extends a component of Bonsai (Feature, View, Composer, Behavior, Foundation)."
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
        remedy: "Fix the mutation that breaks the invariant, or the invariant itself; the unit was rolled back."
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
};

/** Errors of the user interface: Views, Behaviors, templates. */
const VIEW_ERRORS = {
    AD_HOC_FIELD: {
        rule: "I30, I42",
        when: "A View or a Behavior declares a field of its own.",
        remedy: "Keep presentation state in localState, and domain state in an Entity."
    },
    INVALID_ROOT: {
        rule: "ADR-46",
        when: "A View declares both `markup` and `uiElements.root`, a Behavior gives `root` a selector, or a composition entry gives a `root` to a View that declares none.",
        remedy: "Keep `markup` for HTML rendered by Bonsai, `uiElements.root` for HTML rendered elsewhere; only a View declares the selector of its root."
    },
    RENAMED_DECLARATION: {
        rule: "ADR-45",
        when: "A View declares `template`, renamed `markup` in 1.0.0-rc.2.",
        remedy: "Rename `get template()` to `get markup()`."
    },
    INVALID_BEHAVIOR: {
        rule: "ADR-21",
        when: "`behaviors` lists something that is neither a Behavior class nor `Behavior.with(values)`.",
        remedy: "List Behavior classes, or their configurations made with `with()`."
    },
    DUPLICATE_BEHAVIOR: {
        rule: "ADR-21",
        when: "A View declares the same Behavior twice.",
        remedy: "For two configurations, declare two subclasses of the Behavior."
    },
    INVALID_LOCAL_STATE: {
        rule: "ADR-17",
        when: "`localState` does not return an object of top-level keys.",
        remedy: "Return a plain object from `localState`."
    },
    LOCAL_UPDATE_IN_CALLBACK: {
        rule: "ADR-17",
        when: "updateLocal is called in a callback onLocal…Updated.",
        remedy: "Change the local state in the handler of the fact or of the Event."
    },
    UI_ELEMENT_NOT_FOUND: {
        rule: "I40",
        when: "No element of the part matches the selector of a UI key.",
        remedy: "Check the selector in uiElements against the markup of the View."
    },
    ATTRIBUTED_CONTENT: {
        rule: "I32, I40",
        when: "A write would take away the content attributed to a Composer.",
        remedy: "Project an element that does not contain the slot, or move the slot out of it."
    },
    TEMPLATE_OWNED_KEY: {
        rule: "I41",
        when: "getUI() writes a UI key that a template binding covers.",
        remedy: "Project this zone through its template, or remove the binding."
    },
    UNKNOWN_UI_KEY: {
        rule: "D13",
        when: "getUI() is given a key that the View does not declare.",
        remedy: "Declare the key in uiElements, or fix its name."
    },
    UNDECLARED_LOCAL_KEY: {
        rule: "ADR-17",
        when: "A template binding is re-run by local keys that localState does not declare.",
        remedy: "Declare these keys in localState, or remove them from the `local` of the binding."
    },
    TEMPLATE_MISMATCH: {
        rule: "ADR-24",
        when: "The DOM of a zone does not match its template.",
        remedy: "The zone must come from create() of the same template, or from a server rendering of it."
    },
    UNKNOWN_TEMPLATE_KEY: {
        rule: "ADR-22",
        when: "`templates` names a key that is neither a UI key nor \"root\".",
        remedy: "Bind templates on declared UI keys, or on \"root\" for a View."
    },
    ROOT_TEMPLATE_EXCLUSIVE: {
        rule: "I41",
        when: "`templates.root` is combined with other bindings, a `markup`, or templates of a Behavior.",
        remedy: "With `templates.root`, keep it as the only template of the part."
    },
    MISSING_TEMPLATE: {
        rule: "ADR-22",
        when: "A template binding has no compiled template.",
        remedy: "Pass a template compiled from Pug (create, setup and project)."
    },
    INVALID_LOCAL_KEYS: {
        rule: "ADR-17",
        when: "The `local` of a template binding is not a list.",
        remedy: "List in `local` the keys of the local state that the binding reads."
    },
    MISSING_QUERY: {
        rule: "ADR-22",
        when: "A template binding declares on, select or params without a Query nor local keys.",
        remedy: "Add the Query that feeds it, list in `local` the local keys it reads, or make it static."
    },
    UNDECLARED_QUERY: {
        rule: "D16",
        when: "A template binding reads a Query that the View does not declare.",
        remedy: "Declare the Query in the `queries` of its Feature in the View."
    },
    MISSING_ON: {
        rule: "ADR-22",
        when: "A template binding reads a Query, but no Event nor local key re-runs it.",
        remedy: "List in `on` the Events that change its result, or in `local` the local keys it depends on."
    },
    UNDECLARED_LISTEN: {
        rule: "D16",
        when: "A template binding is re-run by an Event that the View does not listen to.",
        remedy: "Declare the Event in the `listens` of its Feature in the View."
    },
    SLOT_KEY_COLLISION: {
        rule: "D13",
        when: "A slot key is also a UI key.",
        remedy: "Rename the slot or the UI key; two names may designate the same element."
    },
    BEHAVIOR_KEY_COLLISION: {
        rule: "D13, I43",
        when: "A Behavior declares a UI key that its View, or another of its Behaviors, already declares.",
        remedy: "Rename one of the keys; two names may designate the same element."
    },
    MISSING_HANDLER: {
        rule: "I48, I82, I84",
        when: "A listened Event or a declared DOM event has no handler method.",
        remedy: "Add the handler method, or remove the declaration."
    },
    MALFORMED_DATA_NAME: {
        rule: "ADR-23, C.5",
        when: "A captured data name is not camelCase letters.",
        remedy: "Name captured data in camelCase letters (itemId reads data-item-id)."
    },
    INVALID_CAPTURE: {
        rule: "ADR-44, C.5",
        when: "A UI key captures a name that is not a value of a form control.",
        remedy: "Capture `value` (input, textarea, select) or `checked` (input)."
    },
    DATA_WITHOUT_EVENT: {
        rule: "ADR-23, C.5",
        when: "A UI key captures data or values but declares no event.",
        remedy: "Declare the events that carry the data, or remove the capture."
    },
    MISSING_UI_ELEMENT: {
        rule: "D13",
        when: "A UI key is declared in uiEvents but not in uiElements.",
        remedy: "Give the key its selector in uiElements."
    },
    UNDECLARED_DEFAULT_CANCEL: {
        rule: "D20",
        when: "A UI key cancels the default action of an event it does not declare.",
        remedy: "Declare the event in the events of the key, or remove it from cancelDefault."
    },
    MALFORMED_KEY: {
        rule: "D16",
        when: "A namespaced key is not of the form \"namespace:name\".",
        remedy: "Write the key as \"namespace:name\"."
    }
};

/**
 * Catalogue of the errors of the framework (ADR-42): every code a
 * `BonsaiError` may carry, with its rule and its remedy. The reference page
 * `docs/spec/reference/erreurs.md` is generated from it (`pnpm errors`).
 */
const ERROR_CATALOGUE = {
    ...KERNEL_ERRORS,
    ...DOMAIN_ERRORS,
    ...HOST_ERRORS,
    ...VIEW_ERRORS
};

/**
 * BonsaiError — root of every error raised by the framework (ADR-05).
 *
 * `instanceof BonsaiError` separates a violation detected by Bonsai from an
 * error of application code, which the framework never wraps nor modifies.
 *
 * - `code`: stable identifier to match on — a symbolic code (`NOT_AUTHORIZED`)
 *   or the id of the violated invariant (`I96`), always a key of the catalogue
 *   (ADR-42). Renaming one is a breaking change.
 * - `component`: namespace or name of the component involved, `""` if none.
 * - `suggestion`: what to do — the one given where the error is raised, or the
 *   remedy of its code in the catalogue.
 * - `context`: causal context of the validation unit or Query where the error
 *   was born, attached by the kernel (ADR-04); absent outside any unit.
 */
class BonsaiError extends Error {
    constructor(code, message, options = {}) {
        const component = options.component ?? "";
        const suggestion = options.suggestion ?? ERROR_CATALOGUE[code].remedy;
        super(`[${code}]${component ? ` ${component}` : ""} — ${message}\n  → ${suggestion}`);
        this.name = "BonsaiError";
        this.code = code;
        this.component = component;
        this.suggestion = suggestion;
        if (options.cause !== undefined) {
            Object.defineProperty(this, "cause", { value: options.cause, enumerable: false, writable: false, configurable: true });
        }
    }
}

/**
 * The reason of a failure, as an Event or a report carries it: the message of
 * an `Error`, or the text of any other thrown value.
 *
 * @internal
 */
function reasonOf(error) {
    return error instanceof Error ? error.message : String(error);
}

/**
 * Validation functions of the Bonsai framework.
 *
 * - `invariant()`: runtime assertion, strippable in production via `__DEV__`
 * - `hardInvariant()`: NON-strippable assertion — fatal structural errors
 * - `warning()`: `__DEV__`-only conditional log, never throws
 *
 * @see ADR-06 — validation modes
 */
/**
 * Returns `true` in development mode.
 * Fallback: `true` when `__DEV__` is not defined (safe default — better to
 * surface errors than to hide them). `typeof` never throws on an undeclared
 * identifier, and the expression folds to a constant once `__DEV__` is
 * replaced.
 */
function isDev() {
    return typeof __DEV__ === "undefined" || __DEV__;
}
/**
 * Runtime assertion — throws a `BonsaiError` when the condition is false.
 *
 * **Strippable in production**: `invariant()` calls are removed by the
 * bundler when `__DEV__ === false`. Use it for development checks (type
 * checks, DX guards).
 *
 * For structural violations that must stay in production → `hardInvariant()`.
 *
 * @param condition - When `false`, throws a `BonsaiError`
 * @param details - The message, the violated invariant and the component involved
 *
 * @example
 * ```typescript
 * invariant(handlers.size === 0, {
 *   message: "Duplicate command handler",
 *   invariant: "DUPLICATE_NAMESPACE",
 *   component: "cart"
 * });
 * ```
 */
function invariant(condition, { message, invariant = "INVARIANT", component = "" }) {
    if (isDev()) {
        if (!condition) {
            throw new BonsaiError(invariant, message, { component });
        }
    }
}
/**
 * NON-strippable assertion — kept in production.
 *
 * Use it for fatal structural errors detected at bootstrap (duplicate
 * namespace I21, duplicate Command handler I10, etc.). A failing
 * `hardInvariant` means the framework is in an inconsistent state — it
 * MUST throw, even in production.
 *
 * @param condition - When `false`, throws a `BonsaiError`
 * @param details - The message, the violated invariant and the component involved
 */
function hardInvariant(condition, { message, invariant = "INVARIANT", component = "" }) {
    if (!condition) {
        throw new BonsaiError(invariant, message, { component });
    }
}
/**
 * Development-only conditional log — never throws.
 *
 * Stripped in production (`__DEV__ === false`).
 * Use it for non-blocking warnings.
 *
 * @param condition - When `false`, logs a warning
 * @param message - Warning message
 */
function warning(condition, message) {
    if (isDev()) {
        if (!condition) {
            console.warn(`[Bonsai] ${message}`);
        }
    }
}

export { BonsaiError, ERROR_CATALOGUE, hardInvariant, invariant, isDev, reasonOf, warning };

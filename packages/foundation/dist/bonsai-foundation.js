/**
 * @bonsai/foundation - Version 1.0.0-rc.1
 * Bundled by Bonsai Build System
 * Date: 2027-01-01T20:45:25.584Z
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
 * Describing a component to the kernel (migration lot M6.2).
 *
 * Feature, Foundation, Composer and View are classes written by developers;
 * the kernel works on component descriptions (`TComponentDeclaration`). Each class
 * knows how to describe itself through the shared `DESCRIBE` symbol, so that
 * the packages need not import one another at run time (a View declares
 * Composers, a Composer creates Views).
 */
/**
 * Registered symbol: the same in every package that holds a copy of this module.
 *
 * @internal
 */
const DESCRIBE = Symbol.for("bonsai.component.describe");
/**
 * @internal Framework use only.
 *
 * Builds the kernel description of a component instance.
 *
 * @throws when the instance is not a Bonsai component.
 */
function describeComponent(instance, options) {
    const describe = instance[DESCRIBE];
    if (typeof describe !== "function") {
        throw new BonsaiError("NOT_A_COMPONENT", `[Bonsai] ${instance.constructor.name} is not a Bonsai component and cannot be created by the framework`);
    }
    return describe.call(instance, options);
}

/******************************************************************************
Copyright (c) Microsoft Corporation.

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY
AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM
LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR
OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR
PERFORMANCE OF THIS SOFTWARE.
***************************************************************************** */
/* global Reflect, Promise, SuppressedError, Symbol, Iterator */


typeof SuppressedError === "function" ? SuppressedError : function (error, suppressed, message) {
    var e = new Error(message);
    return e.name = "SuppressedError", e.error = error, e.suppressed = suppressed, e;
};

// src/utils/env.ts
var NOTHING = Symbol.for("immer-nothing");
var DRAFTABLE = Symbol.for("immer-draftable");
var DRAFT_STATE = Symbol.for("immer-state");

// src/utils/errors.ts
var errors = process.env.NODE_ENV !== "production" ? [
  // All error codes, starting by 0:
  function(plugin) {
    return `The plugin for '${plugin}' has not been loaded into Immer. To enable the plugin, import and call \`enable${plugin}()\` when initializing your application.`;
  },
  function(thing) {
    return `produce can only be called on things that are draftable: plain objects, arrays, Map, Set or classes that are marked with '[immerable]: true'. Got '${thing}'`;
  },
  "This object has been frozen and should not be mutated",
  function(data) {
    return "Cannot use a proxy that has been revoked. Did you pass an object from inside an immer function to an async process? " + data;
  },
  "An immer producer returned a new value *and* modified its draft. Either return a new value *or* modify the draft.",
  "Immer forbids circular references",
  "The first or second argument to `produce` must be a function",
  "The third argument to `produce` must be a function or undefined",
  "First argument to `createDraft` must be a plain object, an array, or an immerable object",
  "First argument to `finishDraft` must be a draft returned by `createDraft`",
  function(thing) {
    return `'current' expects a draft, got: ${thing}`;
  },
  "Object.defineProperty() cannot be used on an Immer draft",
  "Object.setPrototypeOf() cannot be used on an Immer draft",
  "Immer only supports deleting array indices",
  "Immer only supports setting array indices and the 'length' property",
  function(thing) {
    return `'original' expects a draft, got: ${thing}`;
  }
  // Note: if more errors are added, the errorOffset in Patches.ts should be increased
  // See Patches.ts for additional errors
] : [];
function die(error, ...args) {
  if (process.env.NODE_ENV !== "production") {
    const e = errors[error];
    const msg = isFunction(e) ? e.apply(null, args) : e;
    throw new Error(`[Immer] ${msg}`);
  }
  throw new Error(
    `[Immer] minified error nr: ${error}. Full error at: https://bit.ly/3cXEKWf`
  );
}

// src/utils/common.ts
var O = Object;
var getPrototypeOf = O.getPrototypeOf;
var CONSTRUCTOR = "constructor";
var PROTOTYPE = "prototype";
var CONFIGURABLE = "configurable";
var ENUMERABLE = "enumerable";
var WRITABLE = "writable";
var VALUE = "value";
var isDraft = (value) => !!value && !!value[DRAFT_STATE];
function isDraftable(value) {
  if (!value)
    return false;
  return isPlainObject(value) || isArray(value) || !!value[DRAFTABLE] || !!value[CONSTRUCTOR]?.[DRAFTABLE] || isMap(value) || isSet(value);
}
var objectCtorString = O[PROTOTYPE][CONSTRUCTOR].toString();
var cachedCtorStrings = /* @__PURE__ */ new WeakMap();
function isPlainObject(value) {
  if (!value || !isObjectish(value))
    return false;
  const proto = getPrototypeOf(value);
  if (proto === null || proto === O[PROTOTYPE])
    return true;
  const Ctor = O.hasOwnProperty.call(proto, CONSTRUCTOR) && proto[CONSTRUCTOR];
  if (Ctor === Object)
    return true;
  if (!isFunction(Ctor))
    return false;
  let ctorString = cachedCtorStrings.get(Ctor);
  if (ctorString === void 0) {
    ctorString = Function.toString.call(Ctor);
    cachedCtorStrings.set(Ctor, ctorString);
  }
  return ctorString === objectCtorString;
}
function each(obj, iter, strict = true) {
  if (getArchtype(obj) === 0 /* Object */) {
    const keys = strict ? Reflect.ownKeys(obj) : O.keys(obj);
    keys.forEach((key) => {
      iter(key, obj[key], obj);
    });
  } else {
    obj.forEach((entry, index) => iter(index, entry, obj));
  }
}
function getArchtype(thing) {
  const state = thing[DRAFT_STATE];
  return state ? state.type_ : isArray(thing) ? 1 /* Array */ : isMap(thing) ? 2 /* Map */ : isSet(thing) ? 3 /* Set */ : 0 /* Object */;
}
var has = (thing, prop, type = getArchtype(thing)) => type === 2 /* Map */ ? thing.has(prop) : O[PROTOTYPE].hasOwnProperty.call(thing, prop);
var get = (thing, prop, type = getArchtype(thing)) => (
  // @ts-ignore
  type === 2 /* Map */ ? thing.get(prop) : thing[prop]
);
var set = (thing, propOrOldValue, value, type = getArchtype(thing)) => {
  if (type === 2 /* Map */)
    thing.set(propOrOldValue, value);
  else if (type === 3 /* Set */) {
    thing.add(value);
  } else
    thing[propOrOldValue] = value;
};
function is(x, y) {
  if (x === y) {
    return x !== 0 || 1 / x === 1 / y;
  } else {
    return x !== x && y !== y;
  }
}
var isArray = Array.isArray;
var isMap = (target) => target instanceof Map;
var isSet = (target) => target instanceof Set;
var isObjectish = (target) => typeof target === "object";
var isFunction = (target) => typeof target === "function";
var isBoolean = (target) => typeof target === "boolean";
function isArrayIndex(value) {
  const n = +value;
  return Number.isInteger(n) && String(n) === value;
}
var getProxyDraft = (value) => {
  if (!isObjectish(value))
    return null;
  return value?.[DRAFT_STATE];
};
var latest = (state) => state.copy_ || state.base_;
var getFinalValue = (state) => state.modified_ ? state.copy_ : state.base_;
function shallowCopy(base, strict) {
  if (isMap(base)) {
    return new Map(base);
  }
  if (isSet(base)) {
    return new Set(base);
  }
  if (isArray(base))
    return Array[PROTOTYPE].slice.call(base);
  const isPlain = isPlainObject(base);
  if (strict === true || strict === "class_only" && !isPlain) {
    const descriptors = O.getOwnPropertyDescriptors(base);
    delete descriptors[DRAFT_STATE];
    let keys = Reflect.ownKeys(descriptors);
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      const desc = descriptors[key];
      if (desc[WRITABLE] === false) {
        desc[WRITABLE] = true;
        desc[CONFIGURABLE] = true;
      }
      if (desc.get || desc.set)
        descriptors[key] = {
          [CONFIGURABLE]: true,
          [WRITABLE]: true,
          // could live with !!desc.set as well here...
          [ENUMERABLE]: desc[ENUMERABLE],
          [VALUE]: base[key]
        };
    }
    return O.create(getPrototypeOf(base), descriptors);
  } else {
    const proto = getPrototypeOf(base);
    if (proto !== null && isPlain) {
      return { ...base };
    }
    const obj = O.create(proto);
    return O.assign(obj, base);
  }
}
function freeze(obj, deep = false) {
  if (isFrozen(obj) || isDraft(obj) || !isDraftable(obj))
    return obj;
  if (getArchtype(obj) > 1) {
    O.defineProperties(obj, {
      set: dontMutateMethodOverride,
      add: dontMutateMethodOverride,
      clear: dontMutateMethodOverride,
      delete: dontMutateMethodOverride
    });
  }
  O.freeze(obj);
  if (deep)
    each(
      obj,
      (_key, value) => {
        freeze(value, true);
      },
      false
    );
  return obj;
}
function dontMutateFrozenCollections() {
  die(2);
}
var dontMutateMethodOverride = {
  [VALUE]: dontMutateFrozenCollections
};
function isFrozen(obj) {
  if (obj === null || !isObjectish(obj))
    return true;
  return O.isFrozen(obj);
}

// src/utils/plugins.ts
var PluginMapSet = "MapSet";
var PluginPatches = "Patches";
var PluginArrayMethods = "ArrayMethods";
var plugins = {};
function getPlugin(pluginKey) {
  const plugin = plugins[pluginKey];
  if (!plugin) {
    die(0, pluginKey);
  }
  return plugin;
}
var isPluginLoaded = (pluginKey) => !!plugins[pluginKey];
function loadPlugin(pluginKey, implementation) {
  if (!plugins[pluginKey])
    plugins[pluginKey] = implementation;
}

// src/core/scope.ts
var currentScope;
var getCurrentScope = () => currentScope;
var createScope = (parent_, immer_) => ({
  drafts_: [],
  parent_,
  immer_,
  // Whenever the modified draft contains a draft from another scope, we
  // need to prevent auto-freezing so the unowned draft can be finalized.
  canAutoFreeze_: true,
  unfinalizedDrafts_: 0,
  handledSet_: /* @__PURE__ */ new Set(),
  processedForPatches_: /* @__PURE__ */ new Set(),
  mapSetPlugin_: isPluginLoaded(PluginMapSet) ? getPlugin(PluginMapSet) : void 0,
  arrayMethodsPlugin_: isPluginLoaded(PluginArrayMethods) ? getPlugin(PluginArrayMethods) : void 0
});
function usePatchesInScope(scope, patchListener) {
  if (patchListener) {
    scope.patchPlugin_ = getPlugin(PluginPatches);
    scope.patches_ = [];
    scope.inversePatches_ = [];
    scope.patchListener_ = patchListener;
  }
}
function revokeScope(scope) {
  leaveScope(scope);
  scope.drafts_.forEach(revokeDraft);
  scope.drafts_ = null;
}
function leaveScope(scope) {
  if (scope === currentScope) {
    currentScope = scope.parent_;
  }
}
var enterScope = (immer2) => currentScope = createScope(currentScope, immer2);
function revokeDraft(draft) {
  const state = draft[DRAFT_STATE];
  if (state.type_ === 0 /* Object */ || state.type_ === 1 /* Array */)
    state.revoke_();
  else
    state.revoked_ = true;
}

// src/core/finalize.ts
function processResult(result, scope) {
  scope.unfinalizedDrafts_ = scope.drafts_.length;
  const baseDraft = scope.drafts_[0];
  const isReplaced = result !== void 0 && result !== baseDraft;
  if (isReplaced) {
    if (baseDraft[DRAFT_STATE].modified_) {
      revokeScope(scope);
      die(4);
    }
    if (isDraftable(result)) {
      result = finalize(scope, result);
    }
    const { patchPlugin_ } = scope;
    if (patchPlugin_) {
      patchPlugin_.generateReplacementPatches_(
        baseDraft[DRAFT_STATE].base_,
        result,
        scope
      );
    }
  } else {
    result = finalize(scope, baseDraft);
  }
  maybeFreeze(scope, result, true);
  revokeScope(scope);
  if (scope.patches_) {
    scope.patchListener_(scope.patches_, scope.inversePatches_);
  }
  return result !== NOTHING ? result : void 0;
}
function finalize(rootScope, value) {
  if (isFrozen(value))
    return value;
  const state = value[DRAFT_STATE];
  if (!state) {
    const finalValue = handleValue(value, rootScope.handledSet_, rootScope);
    return finalValue;
  }
  if (!isSameScope(state, rootScope)) {
    return value;
  }
  if (!state.modified_) {
    return state.base_;
  }
  if (!state.finalized_) {
    const { callbacks_ } = state;
    if (callbacks_) {
      while (callbacks_.length > 0) {
        const callback = callbacks_.pop();
        callback(rootScope);
      }
    }
    generatePatchesAndFinalize(state, rootScope);
  }
  return state.copy_;
}
function maybeFreeze(scope, value, deep = false) {
  if (!scope.parent_ && scope.immer_.autoFreeze_ && scope.canAutoFreeze_) {
    freeze(value, deep);
  }
}
function markStateFinalized(state) {
  state.finalized_ = true;
  state.scope_.unfinalizedDrafts_--;
}
var isSameScope = (state, rootScope) => state.scope_ === rootScope;
var EMPTY_LOCATIONS_RESULT = [];
function updateDraftInParent(parent, draftValue, finalizedValue, originalKey) {
  const parentCopy = latest(parent);
  const parentType = parent.type_;
  if (originalKey !== void 0) {
    const currentValue = get(parentCopy, originalKey, parentType);
    if (currentValue === draftValue) {
      set(parentCopy, originalKey, finalizedValue, parentType);
      return;
    }
  }
  if (!parent.draftLocations_) {
    const draftLocations = parent.draftLocations_ = /* @__PURE__ */ new Map();
    each(parentCopy, (key, value) => {
      if (isDraft(value)) {
        const keys = draftLocations.get(value) || [];
        keys.push(key);
        draftLocations.set(value, keys);
      }
    });
  }
  const locations = parent.draftLocations_.get(draftValue) ?? EMPTY_LOCATIONS_RESULT;
  for (const location of locations) {
    set(parentCopy, location, finalizedValue, parentType);
  }
}
function registerChildFinalizationCallback(parent, child, key) {
  parent.callbacks_.push(function childCleanup(rootScope) {
    const state = child;
    if (!state || !isSameScope(state, rootScope)) {
      return;
    }
    rootScope.mapSetPlugin_?.fixSetContents(state);
    const finalizedValue = getFinalValue(state);
    updateDraftInParent(parent, state.draft_ ?? state, finalizedValue, key);
    generatePatchesAndFinalize(state, rootScope);
  });
}
function generatePatchesAndFinalize(state, rootScope) {
  const shouldFinalize = state.modified_ && !state.finalized_ && (state.type_ === 3 /* Set */ || state.type_ === 1 /* Array */ && state.allIndicesReassigned_ || (state.assigned_?.size ?? 0) > 0);
  if (shouldFinalize) {
    const { patchPlugin_ } = rootScope;
    if (patchPlugin_) {
      const basePath = patchPlugin_.getPath(state);
      if (basePath) {
        patchPlugin_.generatePatches_(state, basePath, rootScope);
      }
    }
    markStateFinalized(state);
  }
}
function handleCrossReference(target, key, value) {
  const { scope_ } = target;
  if (isDraft(value)) {
    const state = value[DRAFT_STATE];
    if (isSameScope(state, scope_)) {
      state.callbacks_.push(function crossReferenceCleanup() {
        prepareCopy(target);
        const finalizedValue = getFinalValue(state);
        updateDraftInParent(target, value, finalizedValue, key);
      });
    }
  } else if (isDraftable(value)) {
    target.callbacks_.push(function nestedDraftCleanup() {
      const targetCopy = latest(target);
      if (target.type_ === 3 /* Set */) {
        if (targetCopy.has(value)) {
          handleValue(value, scope_.handledSet_, scope_);
        }
      } else {
        if (get(targetCopy, key, target.type_) === value) {
          if (scope_.drafts_.length > 1 && (target.assigned_.get(key) ?? false) === true && target.copy_) {
            handleValue(
              get(target.copy_, key, target.type_),
              scope_.handledSet_,
              scope_
            );
          }
        }
      }
    });
  }
}
function handleValue(target, handledSet, rootScope) {
  if (!rootScope.immer_.autoFreeze_ && rootScope.unfinalizedDrafts_ < 1) {
    return target;
  }
  if (isDraft(target) || handledSet.has(target) || !isDraftable(target) || isFrozen(target)) {
    return target;
  }
  handledSet.add(target);
  each(target, (key, value) => {
    if (isDraft(value)) {
      const state = value[DRAFT_STATE];
      if (isSameScope(state, rootScope)) {
        const updatedValue = getFinalValue(state);
        set(target, key, updatedValue, target.type_);
        markStateFinalized(state);
      }
    } else if (isDraftable(value)) {
      handleValue(value, handledSet, rootScope);
    }
  });
  return target;
}

// src/core/proxy.ts
function createProxyProxy(base, parent) {
  const baseIsArray = isArray(base);
  const state = {
    type_: baseIsArray ? 1 /* Array */ : 0 /* Object */,
    // Track which produce call this is associated with.
    scope_: parent ? parent.scope_ : getCurrentScope(),
    // True for both shallow and deep changes.
    modified_: false,
    // Used during finalization.
    finalized_: false,
    // Track which properties have been assigned (true) or deleted (false).
    // actually instantiated in `prepareCopy()`
    assigned_: void 0,
    // The parent draft state.
    parent_: parent,
    // The base state.
    base_: base,
    // The base proxy.
    draft_: null,
    // set below
    // The base copy with any updated values.
    copy_: null,
    // Called by the `produce` function.
    revoke_: null,
    isManual_: false,
    // `callbacks` actually gets assigned in `createProxy`
    callbacks_: void 0
  };
  let target = state;
  let traps = objectTraps;
  if (baseIsArray) {
    target = [state];
    traps = arrayTraps;
  }
  const { revoke, proxy } = Proxy.revocable(target, traps);
  state.draft_ = proxy;
  state.revoke_ = revoke;
  return [proxy, state];
}
var objectTraps = {
  get(state, prop) {
    if (prop === DRAFT_STATE)
      return state;
    let arrayPlugin = state.scope_.arrayMethodsPlugin_;
    const isArrayWithStringProp = state.type_ === 1 /* Array */ && typeof prop === "string";
    if (isArrayWithStringProp) {
      if (arrayPlugin?.isArrayOperationMethod(prop)) {
        return arrayPlugin.createMethodInterceptor(state, prop);
      }
    }
    const source = latest(state);
    if (!has(source, prop, state.type_)) {
      return readPropFromProto(state, source, prop);
    }
    const value = source[prop];
    if (state.finalized_ || !isDraftable(value)) {
      return value;
    }
    if (isArrayWithStringProp && state.operationMethod && arrayPlugin?.isMutatingArrayMethod(
      state.operationMethod
    ) && isArrayIndex(prop)) {
      return value;
    }
    if (value === peek(state.base_, prop)) {
      prepareCopy(state);
      const childKey = state.type_ === 1 /* Array */ ? +prop : prop;
      const childDraft = createProxy(state.scope_, value, state, childKey);
      return state.copy_[childKey] = childDraft;
    }
    return value;
  },
  has(state, prop) {
    return prop in latest(state);
  },
  ownKeys(state) {
    return Reflect.ownKeys(latest(state));
  },
  set(state, prop, value) {
    const desc = getDescriptorFromProto(latest(state), prop);
    if (desc?.set) {
      desc.set.call(state.draft_, value);
      return true;
    }
    if (!state.modified_) {
      const current2 = peek(latest(state), prop);
      const currentState = current2?.[DRAFT_STATE];
      if (currentState && currentState.base_ === value) {
        state.copy_[prop] = value;
        state.assigned_.set(prop, false);
        return true;
      }
      if (is(value, current2) && (value !== void 0 || has(state.base_, prop, state.type_)))
        return true;
      prepareCopy(state);
      markChanged(state);
    }
    if (state.copy_[prop] === value && // special case: handle new props with value 'undefined'
    (value !== void 0 || prop in state.copy_) || // special case: NaN
    Number.isNaN(value) && Number.isNaN(state.copy_[prop]))
      return true;
    state.copy_[prop] = value;
    state.assigned_.set(prop, true);
    handleCrossReference(state, prop, value);
    return true;
  },
  deleteProperty(state, prop) {
    prepareCopy(state);
    if (peek(state.base_, prop) !== void 0 || prop in state.base_) {
      state.assigned_.set(prop, false);
      markChanged(state);
    } else {
      state.assigned_.delete(prop);
    }
    if (state.copy_) {
      delete state.copy_[prop];
    }
    return true;
  },
  // Note: We never coerce `desc.value` into an Immer draft, because we can't make
  // the same guarantee in ES5 mode.
  getOwnPropertyDescriptor(state, prop) {
    const owner = latest(state);
    const desc = Reflect.getOwnPropertyDescriptor(owner, prop);
    if (!desc)
      return desc;
    return {
      [WRITABLE]: true,
      [CONFIGURABLE]: state.type_ !== 1 /* Array */ || prop !== "length",
      [ENUMERABLE]: desc[ENUMERABLE],
      [VALUE]: owner[prop]
    };
  },
  defineProperty() {
    die(11);
  },
  getPrototypeOf(state) {
    return getPrototypeOf(state.base_);
  },
  setPrototypeOf() {
    die(12);
  }
};
var arrayTraps = {};
for (let key in objectTraps) {
  let fn = objectTraps[key];
  arrayTraps[key] = function() {
    const args = arguments;
    args[0] = args[0][0];
    return fn.apply(this, args);
  };
}
arrayTraps.deleteProperty = function(state, prop) {
  if (process.env.NODE_ENV !== "production" && isNaN(parseInt(prop)))
    die(13);
  return arrayTraps.set.call(this, state, prop, void 0);
};
arrayTraps.set = function(state, prop, value) {
  if (process.env.NODE_ENV !== "production" && prop !== "length" && isNaN(parseInt(prop)))
    die(14);
  return objectTraps.set.call(this, state[0], prop, value, state[0]);
};
function peek(draft, prop) {
  const state = draft[DRAFT_STATE];
  const source = state ? latest(state) : draft;
  return source[prop];
}
function readPropFromProto(state, source, prop) {
  const desc = getDescriptorFromProto(source, prop);
  return desc ? VALUE in desc ? desc[VALUE] : (
    // This is a very special case, if the prop is a getter defined by the
    // prototype, we should invoke it with the draft as context!
    desc.get?.call(state.draft_)
  ) : void 0;
}
function getDescriptorFromProto(source, prop) {
  if (!(prop in source))
    return void 0;
  let proto = getPrototypeOf(source);
  while (proto) {
    const desc = Object.getOwnPropertyDescriptor(proto, prop);
    if (desc)
      return desc;
    proto = getPrototypeOf(proto);
  }
  return void 0;
}
function markChanged(state) {
  if (!state.modified_) {
    state.modified_ = true;
    if (state.parent_) {
      markChanged(state.parent_);
    }
  }
}
function prepareCopy(state) {
  if (!state.copy_) {
    state.assigned_ = /* @__PURE__ */ new Map();
    state.copy_ = shallowCopy(
      state.base_,
      state.scope_.immer_.useStrictShallowCopy_
    );
  }
}

// src/core/immerClass.ts
var Immer2 = class {
  constructor(config) {
    this.autoFreeze_ = true;
    this.useStrictShallowCopy_ = false;
    this.useStrictIteration_ = false;
    /**
     * The `produce` function takes a value and a "recipe function" (whose
     * return value often depends on the base state). The recipe function is
     * free to mutate its first argument however it wants. All mutations are
     * only ever applied to a __copy__ of the base state.
     *
     * Pass only a function to create a "curried producer" which relieves you
     * from passing the recipe function every time.
     *
     * Only plain objects and arrays are made mutable. All other objects are
     * considered uncopyable.
     *
     * Note: This function is __bound__ to its `Immer` instance.
     *
     * @param {any} base - the initial state
     * @param {Function} recipe - function that receives a proxy of the base state as first argument and which can be freely modified
     * @param {Function} patchListener - optional function that will be called with all the patches produced here
     * @returns {any} a new state, or the initial state if nothing was modified
     */
    this.produce = (base, recipe, patchListener) => {
      if (isFunction(base) && !isFunction(recipe)) {
        const defaultBase = recipe;
        recipe = base;
        const self = this;
        return function curriedProduce(base2 = defaultBase, ...args) {
          return self.produce(base2, (draft) => recipe.call(this, draft, ...args));
        };
      }
      if (!isFunction(recipe))
        die(6);
      if (patchListener !== void 0 && !isFunction(patchListener))
        die(7);
      let result;
      if (isDraftable(base)) {
        const scope = enterScope(this);
        const proxy = createProxy(scope, base, void 0);
        let hasError = true;
        try {
          result = recipe(proxy);
          hasError = false;
        } finally {
          if (hasError)
            revokeScope(scope);
          else
            leaveScope(scope);
        }
        usePatchesInScope(scope, patchListener);
        return processResult(result, scope);
      } else if (!base || !isObjectish(base)) {
        result = recipe(base);
        if (result === void 0)
          result = base;
        if (result === NOTHING)
          result = void 0;
        if (this.autoFreeze_)
          freeze(result, true);
        if (patchListener) {
          const p = [];
          const ip = [];
          getPlugin(PluginPatches).generateReplacementPatches_(base, result, {
            patches_: p,
            inversePatches_: ip
          });
          patchListener(p, ip);
        }
        return result;
      } else
        die(1, base);
    };
    this.produceWithPatches = (base, recipe) => {
      if (isFunction(base)) {
        return (state, ...args) => this.produceWithPatches(state, (draft) => base(draft, ...args));
      }
      let patches, inversePatches;
      const result = this.produce(base, recipe, (p, ip) => {
        patches = p;
        inversePatches = ip;
      });
      return [result, patches, inversePatches];
    };
    if (isBoolean(config?.autoFreeze))
      this.setAutoFreeze(config.autoFreeze);
    if (isBoolean(config?.useStrictShallowCopy))
      this.setUseStrictShallowCopy(config.useStrictShallowCopy);
    if (isBoolean(config?.useStrictIteration))
      this.setUseStrictIteration(config.useStrictIteration);
  }
  createDraft(base) {
    if (!isDraftable(base))
      die(8);
    if (isDraft(base))
      base = current(base);
    const scope = enterScope(this);
    const proxy = createProxy(scope, base, void 0);
    proxy[DRAFT_STATE].isManual_ = true;
    leaveScope(scope);
    return proxy;
  }
  finishDraft(draft, patchListener) {
    const state = draft && draft[DRAFT_STATE];
    if (!state || !state.isManual_)
      die(9);
    const { scope_: scope } = state;
    usePatchesInScope(scope, patchListener);
    return processResult(void 0, scope);
  }
  /**
   * Pass true to automatically freeze all copies created by Immer.
   *
   * By default, auto-freezing is enabled.
   */
  setAutoFreeze(value) {
    this.autoFreeze_ = value;
  }
  /**
   * Pass true to enable strict shallow copy.
   *
   * By default, immer does not copy the object descriptors such as getter, setter and non-enumrable properties.
   */
  setUseStrictShallowCopy(value) {
    this.useStrictShallowCopy_ = value;
  }
  /**
   * Pass false to use faster iteration that skips non-enumerable properties
   * but still handles symbols for compatibility.
   *
   * By default, strict iteration is enabled (includes all own properties).
   */
  setUseStrictIteration(value) {
    this.useStrictIteration_ = value;
  }
  shouldUseStrictIteration() {
    return this.useStrictIteration_;
  }
  applyPatches(base, patches) {
    let i;
    for (i = patches.length - 1; i >= 0; i--) {
      const patch = patches[i];
      if (patch.path.length === 0 && patch.op === "replace") {
        base = patch.value;
        break;
      }
    }
    if (i > -1) {
      patches = patches.slice(i + 1);
    }
    const applyPatchesImpl = getPlugin(PluginPatches).applyPatches_;
    if (isDraft(base)) {
      return applyPatchesImpl(base, patches);
    }
    return this.produce(
      base,
      (draft) => applyPatchesImpl(draft, patches)
    );
  }
};
function createProxy(rootScope, value, parent, key) {
  const [draft, state] = isMap(value) ? getPlugin(PluginMapSet).proxyMap_(value, parent) : isSet(value) ? getPlugin(PluginMapSet).proxySet_(value, parent) : createProxyProxy(value, parent);
  const scope = parent?.scope_ ?? getCurrentScope();
  scope.drafts_.push(draft);
  state.callbacks_ = parent?.callbacks_ ?? [];
  state.key_ = key;
  if (parent && key !== void 0) {
    registerChildFinalizationCallback(parent, state, key);
  } else {
    state.callbacks_.push(function rootDraftCleanup(rootScope2) {
      rootScope2.mapSetPlugin_?.fixSetContents(state);
      const { patchPlugin_ } = rootScope2;
      if (state.modified_ && patchPlugin_) {
        patchPlugin_.generatePatches_(state, [], rootScope2);
      }
    });
  }
  return draft;
}

// src/core/current.ts
function current(value) {
  if (!isDraft(value))
    die(10, value);
  return currentImpl(value);
}
function currentImpl(value) {
  if (!isDraftable(value) || isFrozen(value))
    return value;
  const state = value[DRAFT_STATE];
  let copy;
  let strict = true;
  if (state) {
    if (!state.modified_)
      return state.base_;
    state.finalized_ = true;
    copy = shallowCopy(value, state.scope_.immer_.useStrictShallowCopy_);
    strict = state.scope_.immer_.shouldUseStrictIteration();
  } else {
    copy = shallowCopy(value, true);
  }
  each(
    copy,
    (key, childValue) => {
      set(copy, key, currentImpl(childValue));
    },
    strict
  );
  if (state) {
    state.finalized_ = false;
  }
  return copy;
}

// src/plugins/patches.ts
function enablePatches() {
  const errorOffset = 16;
  if (process.env.NODE_ENV !== "production") {
    errors.push(
      'Sets cannot have "replace" patches.',
      function(op) {
        return "Unsupported patch operation: " + op;
      },
      function(path) {
        return "Cannot apply patch, path doesn't resolve: " + path;
      },
      "Patching reserved attributes like __proto__, prototype and constructor is not allowed"
    );
  }
  function getPath(state, path = []) {
    if (state.key_ !== void 0) {
      const parentCopy = state.parent_.copy_ ?? state.parent_.base_;
      const proxyDraft = getProxyDraft(get(parentCopy, state.key_));
      const valueAtKey = get(parentCopy, state.key_);
      if (valueAtKey === void 0) {
        return null;
      }
      if (valueAtKey !== state.draft_ && valueAtKey !== state.base_ && valueAtKey !== state.copy_) {
        return null;
      }
      if (proxyDraft != null && proxyDraft.base_ !== state.base_) {
        return null;
      }
      const isSet2 = state.parent_.type_ === 3 /* Set */;
      let key;
      if (isSet2) {
        const setParent = state.parent_;
        key = Array.from(setParent.drafts_.keys()).indexOf(state.key_);
      } else {
        key = state.key_;
      }
      if (!(isSet2 && parentCopy.size > key || has(parentCopy, key))) {
        return null;
      }
      path.push(key);
    }
    if (state.parent_) {
      return getPath(state.parent_, path);
    }
    path.reverse();
    try {
      resolvePath(state.copy_, path);
    } catch (e) {
      return null;
    }
    return path;
  }
  function resolvePath(base, path) {
    let current2 = base;
    for (let i = 0; i < path.length - 1; i++) {
      const key = path[i];
      current2 = get(current2, key);
      if (!isObjectish(current2) || current2 === null) {
        throw new Error(`Cannot resolve path at '${path.join("/")}'`);
      }
    }
    return current2;
  }
  const REPLACE = "replace";
  const ADD = "add";
  const REMOVE = "remove";
  function generatePatches_(state, basePath, scope) {
    if (state.scope_.processedForPatches_.has(state)) {
      return;
    }
    state.scope_.processedForPatches_.add(state);
    const { patches_, inversePatches_ } = scope;
    switch (state.type_) {
      case 0 /* Object */:
      case 2 /* Map */:
        return generatePatchesFromAssigned(
          state,
          basePath,
          patches_,
          inversePatches_
        );
      case 1 /* Array */:
        return generateArrayPatches(
          state,
          basePath,
          patches_,
          inversePatches_
        );
      case 3 /* Set */:
        return generateSetPatches(
          state,
          basePath,
          patches_,
          inversePatches_
        );
    }
  }
  function generateArrayPatches(state, basePath, patches, inversePatches) {
    let { base_, assigned_ } = state;
    let copy_ = state.copy_;
    if (copy_.length < base_.length) {
      [base_, copy_] = [copy_, base_];
      [patches, inversePatches] = [inversePatches, patches];
    }
    const allReassigned = state.allIndicesReassigned_ === true;
    for (let i = 0; i < base_.length; i++) {
      const copiedItem = copy_[i];
      const baseItem = base_[i];
      const isAssigned = allReassigned || assigned_?.get(i.toString());
      if (isAssigned && copiedItem !== baseItem) {
        const childState = copiedItem?.[DRAFT_STATE];
        if (childState && childState.modified_) {
          continue;
        }
        const path = basePath.concat([i]);
        patches.push({
          op: REPLACE,
          path,
          // Need to maybe clone it, as it can in fact be the original value
          // due to the base/copy inversion at the start of this function
          value: clonePatchValueIfNeeded(copiedItem)
        });
        inversePatches.push({
          op: REPLACE,
          path,
          value: clonePatchValueIfNeeded(baseItem)
        });
      }
    }
    for (let i = base_.length; i < copy_.length; i++) {
      const path = basePath.concat([i]);
      patches.push({
        op: ADD,
        path,
        // Need to maybe clone it, as it can in fact be the original value
        // due to the base/copy inversion at the start of this function
        value: clonePatchValueIfNeeded(copy_[i])
      });
    }
    for (let i = copy_.length - 1; base_.length <= i; --i) {
      const path = basePath.concat([i]);
      inversePatches.push({
        op: REMOVE,
        path
      });
    }
  }
  function generatePatchesFromAssigned(state, basePath, patches, inversePatches) {
    const { base_, copy_, type_ } = state;
    each(state.assigned_, (key, assignedValue) => {
      const origValue = get(base_, key, type_);
      const value = get(copy_, key, type_);
      const op = !assignedValue ? REMOVE : has(base_, key) ? REPLACE : ADD;
      if (origValue === value && op === REPLACE)
        return;
      const path = basePath.concat(key);
      patches.push(
        op === REMOVE ? { op, path } : { op, path, value: clonePatchValueIfNeeded(value) }
      );
      inversePatches.push(
        op === ADD ? { op: REMOVE, path } : op === REMOVE ? { op: ADD, path, value: clonePatchValueIfNeeded(origValue) } : { op: REPLACE, path, value: clonePatchValueIfNeeded(origValue) }
      );
    });
  }
  function generateSetPatches(state, basePath, patches, inversePatches) {
    let { base_, copy_ } = state;
    let i = 0;
    base_.forEach((value) => {
      if (!copy_.has(value)) {
        const path = basePath.concat([i]);
        patches.push({
          op: REMOVE,
          path,
          value
        });
        inversePatches.unshift({
          op: ADD,
          path,
          value
        });
      }
      i++;
    });
    i = 0;
    copy_.forEach((value) => {
      if (!base_.has(value)) {
        const path = basePath.concat([i]);
        patches.push({
          op: ADD,
          path,
          value
        });
        inversePatches.unshift({
          op: REMOVE,
          path,
          value
        });
      }
      i++;
    });
  }
  function generateReplacementPatches_(baseValue, replacement, scope) {
    const { patches_, inversePatches_ } = scope;
    patches_.push({
      op: REPLACE,
      path: [],
      value: replacement === NOTHING ? void 0 : replacement
    });
    inversePatches_.push({
      op: REPLACE,
      path: [],
      value: baseValue
    });
  }
  function applyPatches_(draft, patches) {
    patches.forEach((patch) => {
      const { path, op } = patch;
      let base = draft;
      for (let i = 0; i < path.length - 1; i++) {
        const parentType = getArchtype(base);
        let p = path[i];
        if (typeof p !== "string" && typeof p !== "number") {
          p = "" + p;
        }
        if ((parentType === 0 /* Object */ || parentType === 1 /* Array */) && (p === "__proto__" || p === CONSTRUCTOR))
          die(errorOffset + 3);
        if (isFunction(base) && p === PROTOTYPE)
          die(errorOffset + 3);
        base = get(base, p);
        if (!isObjectish(base))
          die(errorOffset + 2, path.join("/"));
      }
      const type = getArchtype(base);
      const value = deepClonePatchValue(patch.value);
      const key = path[path.length - 1];
      switch (op) {
        case REPLACE:
          switch (type) {
            case 2 /* Map */:
              return base.set(key, value);
            case 3 /* Set */:
              die(errorOffset);
            default:
              return base[key] = value;
          }
        case ADD:
          switch (type) {
            case 1 /* Array */:
              return key === "-" ? base.push(value) : base.splice(key, 0, value);
            case 2 /* Map */:
              return base.set(key, value);
            case 3 /* Set */:
              return base.add(value);
            default:
              return base[key] = value;
          }
        case REMOVE:
          switch (type) {
            case 1 /* Array */:
              return base.splice(key, 1);
            case 2 /* Map */:
              return base.delete(key);
            case 3 /* Set */:
              return base.delete(patch.value);
            default:
              return delete base[key];
          }
        default:
          die(errorOffset + 1, op);
      }
    });
    return draft;
  }
  function deepClonePatchValue(obj) {
    if (!isDraftable(obj))
      return obj;
    if (isArray(obj))
      return obj.map(deepClonePatchValue);
    if (isMap(obj))
      return new Map(
        Array.from(obj.entries()).map(([k, v]) => [k, deepClonePatchValue(v)])
      );
    if (isSet(obj))
      return new Set(Array.from(obj).map(deepClonePatchValue));
    const cloned = Object.create(getPrototypeOf(obj));
    for (const key in obj)
      cloned[key] = deepClonePatchValue(obj[key]);
    if (has(obj, DRAFTABLE))
      cloned[DRAFTABLE] = obj[DRAFTABLE];
    return cloned;
  }
  function clonePatchValueIfNeeded(obj) {
    if (isDraft(obj)) {
      return deepClonePatchValue(obj);
    } else
      return obj;
  }
  loadPlugin(PluginPatches, {
    applyPatches_,
    generatePatches_,
    generateReplacementPatches_,
    getPath
  });
}

// src/immer.ts
var immer = new Immer2();
immer.produce;

/**
 * The context a treatment receives (A5.a): every operation is checked against
 * the unit it belongs to, journaled for G7, and its messages and effects are
 * held back until the unit validates (G5, C.3).
 *
 * @internal
 */
enablePatches();

/**
 * Foundation — the root of the presentation (D3): it admits the body of the
 * document and declares its slots, each given to a Composer.
 */
class Foundation {
    /** @internal Description given to the kernel by the Application. */
    [DESCRIBE](options) {
        return {
            name: this.constructor.name,
            // 11.1, D3: the Foundation belongs to the user interface.
            ui: true,
            init: (context) => {
                const anchor = context.admitDistributable(options?.anchor ?? "body");
                for (const [key, { slot, composer }] of Object.entries(this.composers)) {
                    const ComposerClass = composer;
                    context.create(describeComponent(new ComposerClass()), {
                        part: { resource: anchor, portion: key, host: slot }
                    });
                }
            }
        };
    }
}

export { Foundation };

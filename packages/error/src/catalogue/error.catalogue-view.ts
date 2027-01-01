import type { TErrorEntry } from "../error.catalogue.types";

/** Errors of the user interface: Views, Behaviors, templates. */
export const VIEW_ERRORS = {
  AD_HOC_FIELD: {
    rule: "I30, I42",
    when: "A View or a Behavior declares a field of its own.",
    remedy: "Keep presentation state in localState, and domain state in an Entity."
  },
  INVALID_ROOT: {
    rule: "ADR-46",
    when:
      "A View declares both `markup` and `uiElements.root`, a Behavior gives `root` a selector, or a composition entry gives a `root` to a View that declares none.",
    remedy:
      "Keep `markup` for HTML rendered by Bonsai, `uiElements.root` for HTML rendered elsewhere; only a View declares the selector of its root."
  },
  RENAMED_DECLARATION: {
    rule: "ADR-45",
    when: "A View declares `template`, renamed `markup` in 1.0.0-rc.2.",
    remedy: "Rename `get template()` to `get markup()`."
  },
  INVALID_BEHAVIOR: {
    rule: "ADR-21",
    when:
      "`behaviors` lists something that is neither a Behavior class nor `Behavior.with(values)`.",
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
    remedy:
      "The zone must come from create() of the same template, or from a server rendering of it."
  },
  UNKNOWN_TEMPLATE_KEY: {
    rule: "ADR-22",
    when: "`templates` names a key that is neither a UI key nor \"root\".",
    remedy: "Bind templates on declared UI keys, or on \"root\" for a View."
  },
  ROOT_TEMPLATE_EXCLUSIVE: {
    rule: "I41",
    when:
      "`templates.root` is combined with other bindings, a `markup`, or templates of a Behavior.",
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
    remedy:
      "Add the Query that feeds it, list in `local` the local keys it reads, or make it static."
  },
  UNDECLARED_QUERY: {
    rule: "D16",
    when: "A template binding reads a Query that the View does not declare.",
    remedy: "Declare the Query in the `queries` of its Feature in the View."
  },
  MISSING_ON: {
    rule: "ADR-22",
    when: "A template binding reads a Query, but no Event nor local key re-runs it.",
    remedy:
      "List in `on` the Events that change its result, or in `local` the local keys it depends on."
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
    when:
      "A Behavior declares a UI key that its View, or another of its Behaviors, already declares.",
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
} as const satisfies Record<string, TErrorEntry>;

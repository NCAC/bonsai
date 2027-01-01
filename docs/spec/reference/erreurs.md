# Catalogue des erreurs

> Généré par `pnpm errors` depuis `packages/error/src/catalogue/` ([ADR-42](../../adr/ADR-42-catalogue-des-erreurs.md)).
> Ne pas modifier à la main : `pnpm errors:check` le vérifie en CI et au commit.

Toute erreur levée par le framework est un `BonsaiError` dont le `code` est l'un des 88 codes ci-dessous ;
le compilateur refuse tout autre code. Chaque erreur porte :

- `code` : identifiant stable, à tester plutôt que le message ;
- `message` : ce qui s'est passé, avec les noms en cause ;
- `suggestion` : quoi faire — celle donnée au point de levée quand elle dépend du contexte, sinon le remède du code ;
- `component` : le composant en cause, `""` sinon ; `cause` : l'erreur d'origine, quand elle en rapporte une.

Les textes du catalogue sont en anglais, comme les messages qu'ils complètent à l'exécution.

## Noyau d'exécution

| Code | Levée quand | Remède | Règle | Paquets |
| --- | --- | --- | --- | --- |
| `UNKNOWN_TARGET` | A message is addressed to a namespace that no Channel of the root bears. | Check the namespace, and declare the Feature or the adapter that owns it in the Application. | G6 | `@bonsai/kernel` |
| `UNDECLARED_MESSAGE` | A Command, a Query or an Event is absent from the contract of its Channel. | Declare it in the Channel definition of its owner, or fix its name. | D16 | `@bonsai/feature`, `@bonsai/kernel` |
| `UNDECLARED_DEPENDENCY` | A component addresses a Channel it does not declare among its dependencies. | Declare the Channel in the dependencies of the component (features, adapters or projections.dependencies), under the key of the operation. | D16, D17 | `@bonsai/feature`, `@bonsai/host`, `@bonsai/kernel` |
| `TARGET_NOT_READY` | A Query reaches a component established but not initialized yet. | Declare the target in dependsOn so that it is initialized first, or query it later than at startup. | C.1 | `@bonsai/kernel` |
| `TARGET_ACTIVE` | A Query reaches a component whose execution is in progress. | Do not query a Channel from inside its own execution: read the state in the handler instead. | G5 | `@bonsai/kernel` |
| `READ_ONLY` | An operation that changes something is used while answering a Query. | Answer a Query by reading only: move the change to the handler of a Command. | A3.g | `@bonsai/kernel` |
| `NOT_OWNER` | A component acts on a resource, a Channel or a child it does not own. | Act only on your own resources and children; ask their owner through a Command otherwise. | A1.b, A3.e | `@bonsai/kernel` |
| `CAUSAL_BOUND` | A causal chain of Commands and Events goes deeper than the bound of the root. | Look for a cycle of Commands and Events; raise causalBound only if this depth is intended. | D9 | `@bonsai/kernel` |
| `NOT_CAPTURABLE` | A payload or a state cannot be captured by copy. | Send plain data: no functions, class instances, DOM nodes, symbols or cycles. | A3.d, G2 | `@bonsai/kernel` |
| `DUPLICATE_NAMESPACE` | Two Channels, or two adapters, share a namespace in one root. | Give each Feature and each adapter its own namespace. | I22 | `@bonsai/application`, `@bonsai/kernel` |
| `NO_UNIT` | A context is used outside the validation unit it was given for. | Use a context synchronously, in the handler that received it; never keep it for later. | A5.a | `@bonsai/kernel` |
| `UNRECOVERABLE` | The failure of a Query was caught by its author, and the unit went on. | Do not catch the error of a Query: let the unit fail, and fix the error reported as `cause`. | G7 | `@bonsai/kernel` |
| `PORTION_TAKEN` | A portion of a part is attributed twice. | Give each child part its own portion key. | T7 | `@bonsai/kernel` |
| `INVALID_DESIGNATION` | A designation resolves to no living part owned by the resolver. | Resolve only the designation of your own part, while it lives. | 8.5, 9.10 | `@bonsai/kernel` |
| `HOST_NOT_FOUND` | No element of the host document matches the selector to admit. | Check the selector against the host document, which must hold the element before start(). | D3 | `@bonsai/kernel` |
| `NOT_AUTHORIZED` | A component addresses a Channel it has no right to address. | Command only in reaction to a fact of the user; the domain reaches the user interface only through its Events. | A4.b, D18 | `@bonsai/kernel` |
| `ROOT_ABANDONED` | A root is started from a state other than its initial one. | Start an Application once; create a new one after a failed start. | §2.5 | `@bonsai/kernel` |
| `NOT_MATERIALIZED` | A write or a simulation aims at a part that has no element in the host document. | Check that the container of the part exists and is itself materialized. | 9.10 | `@bonsai/kernel` |
| `ROOT_ELEMENT_NOT_FOUND` | The `root` of a View does not match exactly one free element of its slot: the server did not render it, it is already adopted, or several match. | Render the element in the slot, or give each entry of the composition its own `root`. | ADR-46 | `@bonsai/kernel` |
| `SLOT_NOT_UNIQUE` | The selector of a slot does not match exactly one element of its holder. | Make the slot selector match exactly one element of the markup of its holder. | Foundation §3 | `@bonsai/kernel` |
| `NOT_A_COMPONENT` | The framework is given a class that is not a Bonsai component. | Pass a class that extends a component of Bonsai (Feature, View, Composer, Behavior, Foundation). | ADR-14 | `@bonsai/kernel` |
| `UNKNOWN_DEPENDENCY` | An initial dependency names no namespace of the Application. | Fix the namespace in dependsOn, or add the missing Feature to the Application. | C.1 | `@bonsai/kernel` |
| `CYCLIC_DEPENDENCIES` | The initial dependencies of the Features form a cycle. | Break the cycle: one of these Features must not need the others at startup. | C.1 | `@bonsai/kernel` |
| `STARTUP_FAILED` | The startup unit failed: the model under construction is abandoned. | Read `cause`: it holds the error that made the startup fail. | §2.5 | `@bonsai/kernel` |
| `INVARIANT_VIOLATED` | A business invariant of an Entity is false at the end of a validation unit. | Fix the mutation that breaks the invariant, or the invariant itself; the unit was rolled back. | A4.a | `@bonsai/kernel` |
| `INVARIANT` | An assertion of the framework failed. | Read the message: it states the condition that does not hold. | ADR-06 | `@bonsai/error` |
| `UNKNOWN_ENTITY_KEY` | A Feature declares onXxxEntityUpdated for a key its Entity does not have. | Name the handler after a key of the initial state of the Entity, or add that key. | I53 | `@bonsai/feature` |

## Application, Features, Entities, Composers, routeur

| Code | Levée quand | Remède | Règle | Paquets |
| --- | --- | --- | --- | --- |
| `NOT_AN_ADAPTER` | `adapters` lists a class that is not an adapter of the host. | List classes that extend an adapter of @bonsai/host, or instances made with scope(). | ADR-36 | `@bonsai/application` |
| `SCOPE_REQUIRED` | An adapter of a category of several instances is listed without its scope. | Declare each instance with `Adapter.scope(namespace, params)`. | B.3 | `@bonsai/application` |
| `DUPLICATE_ADAPTER` | Two adapters of the same category of one instance are declared. | Keep one adapter per category: a source of the host is admitted by one instance only. | A5.d, D7 | `@bonsai/application` |
| `OVERLAPPING_PERIMETERS` | Two instances of one category have perimeters where one extends the other. | Choose perimeters (prefixes) of which none extends another, in this root and the others of the host. | A1, B.3 | `@bonsai/application`, `@bonsai/host` |
| `NAMESPACE_UNKNOWN_REFERENCE` | A Feature or an adapter declares a Channel that the Application does not have. | Fix the namespace, or add the Feature or the adapter it names to the Application. | I70 | `@bonsai/application`, `@bonsai/feature` |
| `ADAPTER_OUTSIDE_ADAPTERS` | A Feature declares the token of an adapter outside its `adapters` key. | Declare it under `adapters.listens`, `adapters.queries` or `adapters.triggers`. | ADR-36 | `@bonsai/application` |
| `NOT_A_DOMAIN_ADAPTER` | A Feature declares an adapter of the user interface, or one the Application does not have. | A Feature reaches only the adapters of the domain declared in the Application: declare the adapter there, or remove it. | A4.b | `@bonsai/application` |
| `MISSING_DOCUMENT` | A Foundation or adapters are given without the host document. | Pass `document` to the Application. | D3 | `@bonsai/application` |
| `ALREADY_STARTED` | start() is called on an Application already started. | Start an Application once. | §2.5 | `@bonsai/application` |
| `FEATURE_DEPENDENCY_NOT_QUERIED` | A Feature depends on a Channel for its startup without declaring it among its Queries. | Declare the dependency in `queries` or in `adapters.queries`. | C.1 | `@bonsai/application`, `@bonsai/feature` |
| `UNKNOWN_SERVER_STATE` | `serverState` names a Feature that the Application does not have. | Key `serverState` by the namespaces of the Features of the Application. | ADR-24 H5 | `@bonsai/application` |
| `FEATURE_MISSING_CHANNEL` | A Feature class has no static `channel` token. | Add `static readonly channel = { namespace: "…" }` to the class, with its namespace. | I73 | `@bonsai/application`, `@bonsai/feature` |
| `FEATURE_CHANNEL_NAMESPACE_MISMATCH` | The namespace of the channel token of a Feature differs from its key in the Application. | Make the key of the Feature in the Application and its channel.namespace the same. | I22, I73 | `@bonsai/application`, `@bonsai/feature` |
| `NOT_STARTED` | Something that exists only once the Application is started is used before. | Call start() on the Application first. | I94 | `@bonsai/application`, `@bonsai/feature` |
| `INVALID_SNAPSHOT` | A snapshot given to the DevTools cannot be restored. | Restore a snapshot taken by getSnapshot() of an Application with the same Features; read `cause` for the detail. | ADR-40 | `@bonsai/application` |
| `AMBIGUOUS_ROOT` | A View that declares `uiElements.root` is composed several times, and one of its entries has no `root`. | Give each entry of that View a `root` that identifies its element. | ADR-46 | `@bonsai/composer` |
| `DUPLICATE_KEY` | Two entries of a composition, or two items of a list, have the same key. | Give each entry or item a unique key. | T3 | `@bonsai/composer`, `@bonsai/view` |
| `UNKNOWN_VIEW` | A composition names a View absent from the catalogue of its Composer. | Add the View to the `views` of the Composer, or fix its name. | Composer §1 | `@bonsai/composer` |
| `OUTSIDE_HANDLER` | An operation reserved to handlers is used outside one. | Use it inside a handler; outside, observe through a Query or an Event. | C.3, G5 | `@bonsai/entity`, `@bonsai/view` |
| `CONTRACT_KEY_MISMATCH` | The key of an entry of `features` or `adapters` is not the namespace of the Channel it references. | Key each entry by the namespace of its Feature or adapter. | I87 | `@bonsai/feature` |
| `DUPLICATE_CHANNEL` | A namespace is declared both in `features` and in `adapters`. | Keep a single declaration: a namespace names one Channel. | ADR-36 | `@bonsai/feature` |
| `NAMESPACE_INVALID_FORMAT` | A namespace is empty, or not camelCase. | Use a camelCase namespace: lowercase first letter, letters only (`cart`, `userProfile`). | I21 | `@bonsai/feature` |
| `NAMESPACE_RESERVED` | A namespace is reserved by the framework. | Choose another namespace. | I71 | `@bonsai/feature` |
| `INVALID_LOCATION` | A location is not a path of the application. | Pass a location of the form "/path?query#hash", starting with a slash. | ADR-13 | `@bonsai/router` |

## Adaptateurs de l'hôte

| Code | Levée quand | Remède | Règle | Paquets |
| --- | --- | --- | --- | --- |
| `RESERVED_OPERATION` | A specialization of an adapter of the catalogue redefines a reserved member. | Override only the extension points of the adapter (its projections, its parameters). | B.4 | `@bonsai/host` |
| `HOST_UNAVAILABLE` | The document has no window: the adapter cannot reach its source. | Run the Application with a document attached to a window. | B.2 | `@bonsai/host` |
| `MISSING_PERIMETER` | A category of several instances does not declare the perimeter of its instances. | Implement `static perimeter(params)` on the adapter class. | B.3 | `@bonsai/host` |
| `HOST_ALREADY_CLAIMED` | An adapter of one instance per host is already active in another root of the host. | Declare this adapter in one Application of the page only, or stop the other first. | B.2 | `@bonsai/host` |
| `UNDECLARED_SHORTCUT` | The document relays a shortcut that its parameters do not declare. | Declare the shortcut in the parameters of the DocumentAdapter. | D10 | `@bonsai/host` |
| `INVALID_SHORTCUT` | A shortcut has no key, an unknown modifier, or the keys of another. | Write each shortcut as modifiers and one key (`Mod+K`), with Mod, Ctrl, Meta, Alt or Shift, once each. | D10 | `@bonsai/host` |
| `INVALID_BREAKPOINTS` | A breakpoint has a negative width, or the width of another. | Give each breakpoint its own minimal width, of at least 0. | ADR-38 | `@bonsai/host` |

## Interface : Views, Behaviors, templates

| Code | Levée quand | Remède | Règle | Paquets |
| --- | --- | --- | --- | --- |
| `AD_HOC_FIELD` | A View or a Behavior declares a field of its own. | Keep presentation state in localState, and domain state in an Entity. | I30, I42 | `@bonsai/view` |
| `INVALID_ROOT` | A View declares both `markup` and `uiElements.root`, a Behavior gives `root` a selector, or a composition entry gives a `root` to a View that declares none. | Keep `markup` for HTML rendered by Bonsai, `uiElements.root` for HTML rendered elsewhere; only a View declares the selector of its root. | ADR-46 | `@bonsai/composer`, `@bonsai/view` |
| `RENAMED_DECLARATION` | A View declares `template`, renamed `markup` in 1.0.0-rc.2. | Rename `get template()` to `get markup()`. | ADR-45 | `@bonsai/view` |
| `INVALID_BEHAVIOR` | `behaviors` lists something that is neither a Behavior class nor `Behavior.with(values)`. | List Behavior classes, or their configurations made with `with()`. | ADR-21 | `@bonsai/view` |
| `DUPLICATE_BEHAVIOR` | A View declares the same Behavior twice. | For two configurations, declare two subclasses of the Behavior. | ADR-21 | `@bonsai/view` |
| `INVALID_LOCAL_STATE` | `localState` does not return an object of top-level keys. | Return a plain object from `localState`. | ADR-17 | `@bonsai/view` |
| `LOCAL_UPDATE_IN_CALLBACK` | updateLocal is called in a callback onLocal…Updated. | Change the local state in the handler of the fact or of the Event. | ADR-17 | `@bonsai/view` |
| `UI_ELEMENT_NOT_FOUND` | No element of the part matches the selector of a UI key. | Check the selector in uiElements against the markup of the View. | I40 | `@bonsai/view` |
| `ATTRIBUTED_CONTENT` | A write would take away the content attributed to a Composer. | Project an element that does not contain the slot, or move the slot out of it. | I32, I40 | `@bonsai/view` |
| `TEMPLATE_OWNED_KEY` | getUI() writes a UI key that a template binding covers. | Project this zone through its template, or remove the binding. | I41 | `@bonsai/view` |
| `UNKNOWN_UI_KEY` | getUI() is given a key that the View does not declare. | Declare the key in uiElements, or fix its name. | D13 | `@bonsai/view` |
| `UNDECLARED_LOCAL_KEY` | A template binding is re-run by local keys that localState does not declare. | Declare these keys in localState, or remove them from the `local` of the binding. | ADR-17 | `@bonsai/view` |
| `TEMPLATE_MISMATCH` | The DOM of a zone does not match its template. | The zone must come from create() of the same template, or from a server rendering of it. | ADR-24 | `@bonsai/view` |
| `UNKNOWN_TEMPLATE_KEY` | `templates` names a key that is neither a UI key nor "root". | Bind templates on declared UI keys, or on "root" for a View. | ADR-22 | `@bonsai/view` |
| `ROOT_TEMPLATE_EXCLUSIVE` | `templates.root` is combined with other bindings, a `markup`, or templates of a Behavior. | With `templates.root`, keep it as the only template of the part. | I41 | `@bonsai/view` |
| `MISSING_TEMPLATE` | A template binding has no compiled template. | Pass a template compiled from Pug (create, setup and project). | ADR-22 | `@bonsai/view` |
| `INVALID_LOCAL_KEYS` | The `local` of a template binding is not a list. | List in `local` the keys of the local state that the binding reads. | ADR-17 | `@bonsai/view` |
| `MISSING_QUERY` | A template binding declares on, select or params without a Query nor local keys. | Add the Query that feeds it, list in `local` the local keys it reads, or make it static. | ADR-22 | `@bonsai/view` |
| `UNDECLARED_QUERY` | A template binding reads a Query that the View does not declare. | Declare the Query in the `queries` of its Feature in the View. | D16 | `@bonsai/view` |
| `MISSING_ON` | A template binding reads a Query, but no Event nor local key re-runs it. | List in `on` the Events that change its result, or in `local` the local keys it depends on. | ADR-22 | `@bonsai/view` |
| `UNDECLARED_LISTEN` | A template binding is re-run by an Event that the View does not listen to. | Declare the Event in the `listens` of its Feature in the View. | D16 | `@bonsai/view` |
| `SLOT_KEY_COLLISION` | A slot key is also a UI key. | Rename the slot or the UI key; two names may designate the same element. | D13 | `@bonsai/view` |
| `BEHAVIOR_KEY_COLLISION` | A Behavior declares a UI key that its View, or another of its Behaviors, already declares. | Rename one of the keys; two names may designate the same element. | D13, I43 | `@bonsai/view` |
| `MISSING_HANDLER` | A listened Event or a declared DOM event has no handler method. | Add the handler method, or remove the declaration. | I48, I82, I84 | `@bonsai/view` |
| `MALFORMED_DATA_NAME` | A captured data name is not camelCase letters. | Name captured data in camelCase letters (itemId reads data-item-id). | ADR-23, C.5 | `@bonsai/view` |
| `INVALID_CAPTURE` | A UI key captures a name that is not a value of a form control. | Capture `value` (input, textarea, select) or `checked` (input). | ADR-44, C.5 | `@bonsai/view` |
| `DATA_WITHOUT_EVENT` | A UI key captures data or values but declares no event. | Declare the events that carry the data, or remove the capture. | ADR-23, C.5 | `@bonsai/view` |
| `MISSING_UI_ELEMENT` | A UI key is declared in uiEvents but not in uiElements. | Give the key its selector in uiElements. | D13 | `@bonsai/view` |
| `UNDECLARED_DEFAULT_CANCEL` | A UI key cancels the default action of an event it does not declare. | Declare the event in the events of the key, or remove it from cancelDefault. | D20 | `@bonsai/view` |
| `MALFORMED_KEY` | A namespaced key is not of the form "namespace:name". | Write the key as "namespace:name". | D16 | `@bonsai/view` |

/**
 * @bonsai/view - Version 1.0.0-rc.1
 * Bundled by Bonsai Build System
 * Date: 2027-01-01T20:45:18.787Z
 */
import { holdsAttributedContent, partElement, wasAdopted, capture, describeComponent, DESCRIBE } from '@bonsai/kernel';
import { BonsaiError } from '@bonsai/error';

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


function __classPrivateFieldGet(receiver, state, kind, f) {
    if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a getter");
    if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot read private member from an object whose class did not declare it");
    return kind === "m" ? f : kind === "a" ? f.call(receiver) : f ? f.value : state.get(receiver);
}

function __classPrivateFieldSet(receiver, state, value, kind, f) {
    if (kind === "m") throw new TypeError("Private method is not writable");
    if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a setter");
    if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot write private member to an object whose class did not declare it");
    return (kind === "a" ? f.call(receiver, value) : f ? f.value = value : state.set(receiver, value)), value;
}

typeof SuppressedError === "function" ? SuppressedError : function (error, suppressed, message) {
    var e = new Error(message);
    return e.name = "SuppressedError", e.error = error, e.suppressed = suppressed, e;
};

/**
 * Joins the `features` and the `adapters` a View, a Behavior or a Composer
 * declares (ADR-36): both reach a Channel the same way (A3), so the rest of
 * the description reads them as one table.
 *
 * Refuses a namespace declared in both: the flat keys (`"history:back"`)
 * would no longer say which Channel they name.
 *
 * @internal
 */
function mergeConsumedChannels(features, adapters, component) {
    for (const [key, entry] of [...Object.entries(features), ...Object.entries(adapters)]) {
        checkEntry(key, entry, component);
    }
    const merged = { ...features };
    for (const [namespace, entry] of Object.entries(adapters)) {
        if (Object.prototype.hasOwnProperty.call(features, namespace)) {
            throw new BonsaiError("DUPLICATE_CHANNEL", `${component} declares "${namespace}" both in \`features\` and in \`adapters\`. ` +
                `A namespace names one Channel: keep a single declaration.`);
        }
        merged[namespace] = entry;
    }
    return merged;
}
/**
 * I87 — the key of an entry is the namespace of the Channel it references,
 * which the types check only where a message is used; and D16 — every listened
 * Event is one the owner declares, so that a typo does not silently listen to
 * nothing.
 */
function checkEntry(key, entry, component) {
    // Every entry references a Feature or an adapter, whose class carries its token (I73, ADR-36).
    const token = (entry.feature ?? entry.adapter).channel;
    if (token.namespace !== key) {
        throw new BonsaiError("CONTRACT_KEY_MISMATCH", `${component} declares under "${key}" the Channel "${token.namespace}" (I87)`, { component, suggestion: `Rename the key "${key}" to "${token.namespace}".` });
    }
    const declared = token.events;
    if (declared === undefined)
        return;
    for (const event of entry.listens) {
        if (!declared.includes(event)) {
            throw new BonsaiError("UNDECLARED_MESSAGE", `${component} listens to "${key}:${event}", which "${key}" does not emit (D16)`, {
                component,
                suggestion: `Listen to one of the Events of "${key}": ${declared.join(", ")}.`
            });
        }
    }
}

/** Splits a `"namespace:name"` key; a malformed key is an error (MALFORMED_KEY). */
function parseNamespacedKey(key) {
    const separatorIndex = key.indexOf(":");
    if (separatorIndex <= 0 || separatorIndex === key.length - 1) {
        throw new BonsaiError("MALFORMED_KEY", `Malformed namespaced key "${key}". Expected "namespace:name".`);
    }
    return { namespace: key.slice(0, separatorIndex), name: key.slice(separatorIndex + 1) };
}

/** What every View handler can do: read the cause, ask Queries. */
function queryContextOf(context) {
    return {
        cause: context.cause,
        query: (key, parameters) => {
            const { namespace, name } = parseNamespacedKey(key);
            return context.query(namespace, name, parameters);
        }
    };
}
/** Read access to the local state (ADR-17). */
function withLocalRead(target, local) {
    return Object.defineProperty(target, "local", {
        enumerable: true,
        get: () => local.value
    });
}
/** Read and write access to the local state, when the View declares one (ADR-17). */
function withLocalAccess(target, context, local) {
    if (!local.declared)
        return target;
    withLocalRead(target, local);
    target["updateLocal"] = (recipe) => local.update(context, recipe);
    return target;
}
/** Context given to the handler of an Event (D18): the cause and Queries, no `trigger`. */
function eventContextOf(context, local) {
    return withLocalAccess(queryContextOf(context), context, local);
}
/** Context given to the handler of a host fact: the Event context, plus `trigger`. */
function factContextOf(context, local) {
    const target = withLocalAccess(queryContextOf(context), context, local);
    target["trigger"] = (key, payload) => {
        const { namespace, name } = parseNamespacedKey(key);
        context.trigger(namespace, name, payload);
    };
    return target;
}
/**
 * Context given to a callback `onLocal{Key}Updated` (ADR-17): reads and Queries
 * only. Called only on a change, hence for a View that declares a local state.
 */
function localContextOf(context, local) {
    return withLocalRead(queryContextOf(context), local);
}

/**
 * Handler names of a View, by the I48 convention. Single place where the
 * convention is written: the description, the fact dispatch and the error
 * messages all derive the name from here.
 */
const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);
/** I48 UI — handler of a host fact: `on{UiKey}{DomEvent}` (`onAddButtonClick`). */
function uiHandlerName(uiKey, domEvent) {
    return `on${capitalize(uiKey)}${capitalize(domEvent)}`;
}
/** I48 channel — handler of an external Event: `on{Namespace}{Event}Event` (`onCartItemAddedEvent`). */
function channelHandlerName(namespace, event) {
    return `on${capitalize(namespace)}${capitalize(event)}Event`;
}
/** ADR-17 — N1 callback of a local state key: `onLocal{Key}Updated` (`onLocalStepUpdated`). */
function localHandlerName(key) {
    return `onLocal${capitalize(key)}Updated`;
}
/** ADR-47 — handler of the creation of a View or a Behavior: its first projection. */
const CREATED_HANDLER = "onCreated";
/**
 * Names of the methods an instance inherits from its subclasses, up to (and
 * excluding) the abstract base: the candidates for I48 handler discovery.
 */
function declaredMethodNames(instance, base) {
    const names = new Set();
    for (let prototype = Object.getPrototypeOf(instance); prototype !== null && prototype !== base; prototype = Object.getPrototypeOf(prototype)) {
        for (const name of Object.getOwnPropertyNames(prototype))
            names.add(name);
    }
    return [...names];
}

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

// src/immer.ts
var immer = new Immer2();
var produce = immer.produce;

var _LocalStateHolder_component, _LocalStateHolder_value, _LocalStateHolder_declared, _LocalStateHolder_notifying;
/**
 * Holder of the local state of a View instance (16.5, ADR-17). Every update
 * is journaled in the unit that makes it, so a failed unit restores the
 * previous state (G7); the state ends with the instance (T3).
 */
class LocalStateHolder {
    constructor(component) {
        _LocalStateHolder_component.set(this, void 0);
        _LocalStateHolder_value.set(this, null);
        _LocalStateHolder_declared.set(this, false);
        /** Set while N1 callbacks run: they may read, never update (no loop). */
        _LocalStateHolder_notifying.set(this, false);
        __classPrivateFieldSet(this, _LocalStateHolder_component, component, "f");
    }
    /** Whether the View declares a local state: its initial state has at least one key. */
    get declared() {
        return __classPrivateFieldGet(this, _LocalStateHolder_declared, "f");
    }
    /** Current state, frozen; `null` before the View is initialised. */
    get value() {
        return __classPrivateFieldGet(this, _LocalStateHolder_value, "f");
    }
    /**
     * Sets the initial state, in the unit that creates the View (§2.5). A
     * creation that fails never publishes the View, so nothing needs undoing.
     */
    start(initial) {
        if (typeof initial !== "object" || initial === null || Array.isArray(initial)) {
            throw new BonsaiError("INVALID_LOCAL_STATE", `${__classPrivateFieldGet(this, _LocalStateHolder_component, "f")}.localState must return an object of top-level keys.`, { component: __classPrivateFieldGet(this, _LocalStateHolder_component, "f") });
        }
        __classPrivateFieldSet(this, _LocalStateHolder_value, freeze(initial, true), "f");
        __classPrivateFieldSet(this, _LocalStateHolder_declared, Object.keys(initial).length > 0, "f");
    }
    /** Applies an Immer recipe; a recipe that changes nothing records nothing. */
    update(context, recipe) {
        if (__classPrivateFieldGet(this, _LocalStateHolder_notifying, "f")) {
            throw new BonsaiError("LOCAL_UPDATE_IN_CALLBACK", `updateLocal is refused in a callback onLocal…Updated of ${__classPrivateFieldGet(this, _LocalStateHolder_component, "f")} (ADR-17).`, {
                component: __classPrivateFieldGet(this, _LocalStateHolder_component, "f"),
                suggestion: "Change the local state in the handler of the fact or of the Event."
            });
        }
        // `updateLocal` is offered only once the View is created with a declared state.
        const previous = __classPrivateFieldGet(this, _LocalStateHolder_value, "f");
        const next = produce(previous, recipe);
        if (next === previous)
            return;
        // Journal first: outside a unit it throws, and the state stays untouched (A5.a).
        context.journal(() => {
            __classPrivateFieldSet(this, _LocalStateHolder_value, previous, "f");
        });
        __classPrivateFieldSet(this, _LocalStateHolder_value, next, "f");
    }
    /**
     * Top-level keys whose value differs from `before`, in the order of the
     * current state. Handlers run only after creation: both states exist.
     */
    changesSince(before) {
        const after = __classPrivateFieldGet(this, _LocalStateHolder_value, "f");
        if (before === after)
            return [];
        const previous = before;
        const changes = [];
        for (const key of Object.keys(after)) {
            if (!Object.is(previous[key], after[key])) {
                changes.push({ key, previous: previous[key], actual: after[key] });
            }
        }
        return changes;
    }
    /** Runs N1 callbacks; `update` is refused while they run. */
    notifying(action) {
        const previous = __classPrivateFieldGet(this, _LocalStateHolder_notifying, "f");
        __classPrivateFieldSet(this, _LocalStateHolder_notifying, true, "f");
        try {
            action();
        }
        finally {
            __classPrivateFieldSet(this, _LocalStateHolder_notifying, previous, "f");
        }
    }
}
_LocalStateHolder_component = new WeakMap(), _LocalStateHolder_value = new WeakMap(), _LocalStateHolder_declared = new WeakMap(), _LocalStateHolder_notifying = new WeakMap();

/**
 * Checks the declared `templates` against the contract (O2, ADR-26): keys are
 * UI keys or a lone `root`, every `query` and every Event of `on` is declared,
 * a binding with a Query has a non-empty `on` or `local`, a binding without
 * Query reads the local state or nothing (ADR-17). The keys of `local` are
 * checked against the local state when the View is created.
 */
function checkTemplates(parameters) {
    const { declared, features, selectors, initial, allowRoot, component } = parameters;
    if (declared === null)
        return [];
    const fail = (code, message, suggestion) => {
        throw new BonsaiError(code, message, suggestion === undefined ? { component } : { component, suggestion });
    };
    const keys = Object.keys(declared);
    if (keys.includes("root") && !allowRoot) {
        fail("UNKNOWN_TEMPLATE_KEY", "templates.root is refused: a Behavior has no part, it binds templates on its own UI keys only (ADR-21).");
    }
    if (keys.includes("root")) {
        if (keys.length > 1) {
            fail("ROOT_TEMPLATE_EXCLUSIVE", `templates.root covers the whole part; it excludes the keys ${keys.filter((key) => key !== "root").join(", ")}.`);
        }
        if (initial !== "") {
            fail("ROOT_TEMPLATE_EXCLUSIVE", "templates.root covers the whole part; `markup` must stay empty.");
        }
    }
    return keys.map((key) => {
        const binding = declared[key];
        if (key !== "root" && selectors[key] === undefined) {
            fail("UNKNOWN_TEMPLATE_KEY", `templates.${key} is neither a UI key nor "root".`, `Declare "${key}" in uiEvents and uiElements.`);
        }
        if (typeof binding.template?.create !== "function") {
            fail("MISSING_TEMPLATE", `templates.${key} has no template (create/setup/project).`);
        }
        const local = (binding.local ?? []);
        if (!Array.isArray(local) || local.some((name) => typeof name !== "string")) {
            fail("INVALID_LOCAL_KEYS", `templates.${key}.local must be a list of local state keys.`);
        }
        const select = binding.select ?? null;
        if (binding.query === undefined) {
            if (binding.on !== undefined || binding.params !== undefined ||
                (select !== null && local.length === 0)) {
                fail("MISSING_QUERY", `templates.${key} declares on, select or params without a query nor local keys.`, "Add the Query that feeds it, list in `local` the local state keys it reads, or make it static.");
            }
            return { key, template: binding.template, query: null, params: null, on: [], local, select };
        }
        const query = parseNamespacedKey(binding.query);
        if (!features[query.namespace]?.queries.includes(query.name)) {
            fail("UNDECLARED_QUERY", `templates.${key} reads "${binding.query}", which is not declared.`, `Add "${query.name}" to features.${query.namespace}.queries.`);
        }
        const on = (binding.on ?? []);
        if (on.length === 0 && local.length === 0) {
            fail("MISSING_ON", `templates.${key} reads "${binding.query}" but no Event nor local key re-runs it.`, "List in `on` the Events that change its result, or in `local` the local state keys it depends on.");
        }
        for (const eventKey of on) {
            const event = parseNamespacedKey(eventKey);
            if (!features[event.namespace]?.listens.includes(event.name)) {
                fail("UNDECLARED_LISTEN", `templates.${key} is re-run by "${eventKey}", which is not listened to.`, `Add "${event.name}" to features.${event.namespace}.listens.`);
            }
        }
        return {
            key,
            template: binding.template,
            query: { ...query, key: binding.query },
            params: binding.params ?? null,
            on,
            local,
            select
        };
    });
}

/**
 * Elements of a part as its View may reach them (I32, I40, ADR-41): the
 * content of its slots is the Composers', never designated nor taken away.
 *
 * @internal
 */
/**
 * Element of a UI key in the part, the content of its slots excluded (I40).
 * Throws `UI_ELEMENT_NOT_FOUND` when no element of the part itself matches.
 */
function uiElementOf(parameters) {
    const { part, key, selector, component } = parameters;
    const element = partElement(part, selector);
    if (element !== null)
        return element;
    const onlyInSlots = part.querySelector(selector) !== null;
    throw new BonsaiError("UI_ELEMENT_NOT_FOUND", `UI element "${key}" not found with selector "${selector}" in the part`, {
        component,
        suggestion: onlyInSlots
            ? "The selector matches only inside the content of a slot, which belongs to its Composer (I40): narrow it to the View's own elements."
            : "Check the selector in uiElements against the markup of the View."
    });
}
/**
 * I32 — refuses a write that would take away content attributed to a child
 * part: `node` is an attributed slot, or contains the element of a part.
 */
function refuseAttributedContent(parameters) {
    const { node, write, component } = parameters;
    // By node type rather than `instanceof`: the host document may be another window's.
    if (node.nodeType !== 1 || !holdsAttributedContent(node))
        return;
    throw new BonsaiError("ATTRIBUTED_CONTENT", `${write} would take away the content attributed to a Composer (I32, I40)`, {
        component,
        suggestion: "Project an element that does not contain the slot, or move the slot out of it."
    });
}

/** Shallow equality of two projected outputs (5-rendu §7bis R4). */
function shallowEqual(first, second) {
    if (Object.is(first, second))
        return true;
    if (typeof first !== "object" || typeof second !== "object" || first === null || second === null)
        return false;
    if (Array.isArray(first) !== Array.isArray(second))
        return false;
    const firstKeys = Object.keys(first);
    const secondKeys = Object.keys(second);
    if (firstKeys.length !== secondKeys.length)
        return false;
    const firstRecord = first;
    const secondRecord = second;
    return firstKeys.every((key) => Object.prototype.hasOwnProperty.call(secondRecord, key) &&
        Object.is(firstRecord[key], secondRecord[key]));
}
/** Identity of a Query asked with its parameters, for one pass; `null` when not comparable. */
function queryIdentity(query, parameters) {
    try {
        return `${query}\u0000${String(JSON.stringify(parameters))}`;
    }
    catch {
        return null;
    }
}
/** Records the last projected output of a binding, undone if the unit fails (G7). */
function remember(context, projected, key, data) {
    const had = projected.has(key);
    const previous = projected.get(key);
    projected.set(key, data);
    context.journal(() => {
        if (had)
            projected.set(key, previous);
        else
            projected.delete(key);
    });
}
/** Container of a binding at engagement: the part itself, or its UI key element (I40). */
function containerOf(root, key, state) {
    if (key === "root")
        return root;
    return uiElementOf({
        part: root,
        key,
        selector: state.selectors[key],
        component: state.component
    });
}
/**
 * One pass on bindings (ADR-26): Query (once per Query and parameters),
 * `select`, skip when shallow-equal to the last projected output, then a
 * prepared projection (C.3). At creation the content is created instead.
 * A binding that declares `local` keys reads the local state (ADR-17): as the
 * second argument of `params` and `select`, or as its data when it has no Query.
 */
function projectBindings(parameters) {
    const { context, bindings, creation, state } = parameters;
    const part = parameters.part ?? context.resolve(context.designation());
    const results = new Map();
    for (const binding of bindings) {
        let data = undefined;
        const readsLocal = binding.local.length > 0;
        const local = readsLocal ? state.local() : undefined;
        if (binding.query === null) {
            if (readsLocal)
                data = binding.select === null ? local : binding.select(local);
        }
        else {
            const { namespace, name, key } = binding.query;
            const viewParameters = state.params();
            const queryParameters = typeof binding.params === "function"
                ? binding.params(...(readsLocal ? [viewParameters, local] : [viewParameters]))
                : binding.params;
            const identity = queryIdentity(key, queryParameters);
            let result;
            if (identity !== null && results.has(identity)) {
                result = results.get(identity);
            }
            else {
                result = context.query(namespace, name, queryParameters);
                if (identity !== null)
                    results.set(identity, result);
            }
            data = binding.select === null
                ? result
                : readsLocal
                    ? binding.select(result, local)
                    : binding.select(result);
        }
        if (!creation && shallowEqual(state.projected.get(binding.key), data))
            continue;
        remember(context, state.projected, binding.key, data);
        const { template } = binding;
        context.project(part, `templates.${binding.key}`, (root) => {
            const container = containerOf(root, binding.key, state);
            if (creation) {
                // ADR-24 H1, H2, H4: on a part rendered by the server, the nodes are located,
                // then projected with the same data — no visible change if they did not move.
                if (wasAdopted(root)) {
                    const located = template.setup(container);
                    state.nodes.set(container, located);
                    template.project(located, data);
                    return;
                }
                container.replaceChildren(template.create(data));
                state.nodes.set(container, template.setup(container));
                return;
            }
            let nodes = state.nodes.get(container);
            if (nodes === undefined) {
                nodes = template.setup(container);
                state.nodes.set(container, nodes);
            }
            template.project(nodes, data);
        });
    }
}

/**
 * I30, I42 — a View or a Behavior holds no field of its own: what it keeps
 * between treatments is its local state (ADR-17). Refuses a declared field
 * (`count = 0`), then makes the instance non-extensible, so that `this.count = 1`
 * in a handler fails its unit. A `#private` field escapes both.
 */
function sealPart(part, component) {
    const fields = Reflect.ownKeys(part).map(String);
    if (fields.length > 0) {
        throw new BonsaiError("AD_HOC_FIELD", `${component} declares the field${fields.length > 1 ? "s" : ""} ${fields.map((field) => `"${field}"`).join(", ")} (I30, I42)`, {
            component,
            suggestion: "Keep presentation state in localState, and domain state in an Entity."
        });
    }
    Object.preventExtensions(part);
}

var _PresentationPart_instances, _PresentationPart_current, _PresentationPart_selectors, _PresentationPart_templated, _PresentationPart_hostRoot, _PresentationPart_projected, _PresentationPart_nodes, _PresentationPart_local, _PresentationPart_bindings, _PresentationPart_projectBindings, _PresentationPart_startLocal, _PresentationPart_notify, _PresentationPart_unit, _PresentationPart_run, _PresentationPart_eventContext, _PresentationPart_factContext;
/** @internal Reads the declarations of a part and gives the description its runtime. */
const DESCRIBE_PART = Symbol("bonsai.describePart");
/** @internal Creation parameters of a part: the View's from its Composer, a Behavior's from `with()`. */
const PART_PARAMS = Symbol("bonsai.partParams");
/**
 * What a View and its Behaviors share (ADR-21): declarations of the same form
 * (`features`, `uiEvents`, `uiElements`, `localState`, `templates`), projection
 * on their own keys, a confined part of the local state (ADR-17) and the
 * handler context machinery. Not exported: a part is either a View or a Behavior.
 *
 * @internal
 */
class PresentationPart {
    constructor() {
        _PresentationPart_instances.add(this);
        /** The unit context of the handler being run, for `getUI` and `params`. */
        _PresentationPart_current.set(this, null);
        _PresentationPart_selectors.set(this, {});
        /** Keys covered by a template binding (`root` covers the whole part), I41. */
        _PresentationPart_templated.set(this, new Set());
        /** The host View covers its whole part with `templates.root`: this part projects nothing. */
        _PresentationPart_hostRoot.set(this, false);
        /**
         * Last output projected by each binding: confined local state of the View
         * (16.5), journaled so that a failed unit restores it (G7).
         */
        _PresentationPart_projected.set(this, new Map());
        /** Nodes located by `setup()`, per container; read and written only at engagement (C.3). */
        _PresentationPart_nodes.set(this, new WeakMap());
        /** This part of the local state of the View (16.5, ADR-17): journaled, ended with the View (T3). */
        _PresentationPart_local.set(this, new LocalStateHolder(this.constructor.name));
        _PresentationPart_bindings.set(this, []);
    }
    /**
     * Adapters of the host (ADR-36): same shape as `features`, kept apart so
     * that the code says which Channels belong to the host. None by default.
     */
    get adapters() {
        return {};
    }
    // ─── Optional declarations ──────────────────────────────────────────
    /**
     * Template bindings (ADR-26): for each zone, the template, the declared
     * Query that feeds it and the Events that re-run it. `null` (default): no
     * template. Projected when the View is created, then after each Event of
     * an `on`, unless the output is shallow-equal to the last one projected.
     */
    get templates() {
        return null;
    }
    /**
     * Initial local state (ADR-17), typed by `TContract["local"]`. Evaluated
     * once, when the View is created, in the unit of its creator (§2.5); the
     * handlers then read it by `context.local` and change it by
     * `context.updateLocal(recipe)`. Without a `local` in the contract: none.
     */
    get localState() {
        return {};
    }
    // ─── Handler-only API ───────────────────────────────────────────────
    /** Creation parameters, frozen (6.2, A3.d). Only inside a handler. */
    get params() {
        return this[PART_PARAMS](__classPrivateFieldGet(this, _PresentationPart_instances, "m", _PresentationPart_unit).call(this, "params"));
    }
    /**
     * I39 — typed projection on a UI key. Every operation is *prepared*: it is
     * engaged after the unit validates (C.3). Only inside a handler.
     */
    getUI(key) {
        const context = __classPrivateFieldGet(this, _PresentationPart_instances, "m", _PresentationPart_unit).call(this, `getUI("${key}")`);
        if (__classPrivateFieldGet(this, _PresentationPart_templated, "f").has(key) || __classPrivateFieldGet(this, _PresentationPart_templated, "f").has("root") || __classPrivateFieldGet(this, _PresentationPart_hostRoot, "f")) {
            throw new BonsaiError("TEMPLATE_OWNED_KEY", `UI key "${key}" is covered by a template binding; getUI() cannot write there (I41).`, {
                component: this.constructor.name,
                suggestion: "Project this zone through its template, or remove the binding."
            });
        }
        // ADR-46: `root` is the element of the part itself, whatever its selector.
        const isRoot = key === "root";
        const selector = isRoot ? "" : __classPrivateFieldGet(this, _PresentationPart_selectors, "f")[key];
        if (selector === undefined) {
            throw new BonsaiError("UNKNOWN_UI_KEY", `Unknown UI key "${key}". Declared keys: ${Object.keys(__classPrivateFieldGet(this, _PresentationPart_selectors, "f")).join(", ")}`);
        }
        const part = context.resolve(context.designation());
        const component = this.constructor.name;
        const write = (label, apply) => {
            context.project(part, `${key}.${label}`, (root) => apply(isRoot ? root : uiElementOf({ part: root, key, selector, component })));
        };
        // ADR-47: each write first compares the value in place, so that re-projecting
        // what is already there (the HTML of the server, at adoption) changes nothing (H4).
        return {
            text: (value) => {
                const guarded = `ui.${key}.text()`;
                // I32: refused in the handler when the part is materialized, so that the unit fails (G7).
                context.checkPart(part, (root) => {
                    const element = isRoot ? root : partElement(root, selector);
                    if (element !== null) {
                        refuseAttributedContent({ node: element, write: guarded, component });
                    }
                });
                write("text", (element) => {
                    refuseAttributedContent({ node: element, write: guarded, component });
                    if (element.textContent !== value)
                        element.textContent = value;
                });
            },
            attribute: (name, value) => write(`attr:${name}`, (element) => {
                if (element.getAttribute(name) !== value)
                    element.setAttribute(name, value);
            }),
            toggleClass: (className, force) => write(`class:${className}`, (element) => {
                // With `force`, the DOM leaves a class already in the requested state untouched.
                element.classList.toggle(className, force);
            }),
            visible: (show) => write("visible", (element) => {
                const display = show ? "" : "none";
                if (element.style.display !== display)
                    element.style.display = display;
            }),
            style: (property, value) => write(`style:${property}`, (element) => {
                if (element.style.getPropertyValue(property) !== value) {
                    element.style.setProperty(property, value);
                }
            })
        };
    }
    /** @internal Reads the declarations once (I81) and returns what the description drives. */
    [(_PresentationPart_current = new WeakMap(), _PresentationPart_selectors = new WeakMap(), _PresentationPart_templated = new WeakMap(), _PresentationPart_hostRoot = new WeakMap(), _PresentationPart_projected = new WeakMap(), _PresentationPart_nodes = new WeakMap(), _PresentationPart_local = new WeakMap(), _PresentationPart_bindings = new WeakMap(), _PresentationPart_instances = new WeakSet(), DESCRIBE_PART)](options, base) {
        sealPart(this, this.constructor.name);
        const features = mergeConsumedChannels(this.features, this.adapters, this.constructor.name);
        const uiEvents = this.uiEvents;
        const selectors = this.uiElements;
        __classPrivateFieldSet(this, _PresentationPart_selectors, selectors, "f");
        __classPrivateFieldSet(this, _PresentationPart_hostRoot, options.hostRoot, "f");
        const bindings = checkTemplates({
            declared: this.templates,
            features,
            selectors,
            initial: options.initial,
            allowRoot: options.allowRoot,
            component: this.constructor.name
        });
        __classPrivateFieldSet(this, _PresentationPart_templated, new Set(bindings.map((binding) => binding.key)), "f");
        __classPrivateFieldSet(this, _PresentationPart_bindings, bindings, "f");
        return {
            name: this.constructor.name,
            features,
            uiEvents,
            selectors,
            bindings,
            methods: declaredMethodNames(this, base),
            receiver: this,
            run: (context, action) => __classPrivateFieldGet(this, _PresentationPart_instances, "m", _PresentationPart_run).call(this, context, action),
            startLocal: (context) => __classPrivateFieldGet(this, _PresentationPart_instances, "m", _PresentationPart_run).call(this, context, () => __classPrivateFieldGet(this, _PresentationPart_instances, "m", _PresentationPart_startLocal).call(this)),
            snapshot: () => __classPrivateFieldGet(this, _PresentationPart_local, "f").value,
            notify: (context, before) => __classPrivateFieldGet(this, _PresentationPart_instances, "m", _PresentationPart_notify).call(this, context, before),
            project: (context, checked, creation, part) => __classPrivateFieldGet(this, _PresentationPart_instances, "m", _PresentationPart_projectBindings).call(this, context, checked, creation, part),
            eventContext: (context) => __classPrivateFieldGet(this, _PresentationPart_instances, "m", _PresentationPart_eventContext).call(this, context),
            factContext: (context) => __classPrivateFieldGet(this, _PresentationPart_instances, "m", _PresentationPart_factContext).call(this, context)
        };
    }
}
_PresentationPart_projectBindings = function _PresentationPart_projectBindings(context, bindings, creation, part) {
    projectBindings({
        context,
        bindings,
        creation,
        state: {
            projected: __classPrivateFieldGet(this, _PresentationPart_projected, "f"),
            nodes: __classPrivateFieldGet(this, _PresentationPart_nodes, "f"),
            selectors: __classPrivateFieldGet(this, _PresentationPart_selectors, "f"),
            component: this.constructor.name,
            local: () => __classPrivateFieldGet(this, _PresentationPart_local, "f").value,
            params: () => this[PART_PARAMS](context)
        },
        ...(part === undefined ? {} : { part })
    });
}, _PresentationPart_startLocal = function _PresentationPart_startLocal() {
    __classPrivateFieldGet(this, _PresentationPart_local, "f").start(this.localState);
    const keys = Object.keys(__classPrivateFieldGet(this, _PresentationPart_local, "f").value);
    for (const binding of __classPrivateFieldGet(this, _PresentationPart_bindings, "f")) {
        const unknown = binding.local.filter((key) => !keys.includes(key));
        if (unknown.length > 0) {
            throw new BonsaiError("UNDECLARED_LOCAL_KEY", `templates.${binding.key} is re-run by the local keys ${unknown.join(", ")}, ` +
                `which localState does not declare.`, {
                component: this.constructor.name,
                suggestion: "Declare these keys in localState, or remove them from `local`."
            });
        }
    }
}, _PresentationPart_notify = function _PresentationPart_notify(context, before) {
    const changes = __classPrivateFieldGet(this, _PresentationPart_local, "f").changesSince(before);
    if (changes.length > 0) {
        const receiver = this;
        __classPrivateFieldGet(this, _PresentationPart_instances, "m", _PresentationPart_run).call(this, context, () => __classPrivateFieldGet(this, _PresentationPart_local, "f").notifying(() => {
            for (const { key, previous, actual } of changes) {
                const callback = receiver[localHandlerName(key)];
                if (typeof callback === "function") {
                    callback.call(this, { actual, previous }, localContextOf(context, __classPrivateFieldGet(this, _PresentationPart_local, "f")));
                }
            }
        }));
    }
    return new Set(changes.map((change) => change.key));
}, _PresentationPart_unit = function _PresentationPart_unit(operation) {
    if (__classPrivateFieldGet(this, _PresentationPart_current, "f") === null) {
        throw new BonsaiError("OUTSIDE_HANDLER", `${operation} is usable only inside a handler of the View (C.3)`);
    }
    return __classPrivateFieldGet(this, _PresentationPart_current, "f");
}, _PresentationPart_run = function _PresentationPart_run(context, action) {
    const previous = __classPrivateFieldGet(this, _PresentationPart_current, "f");
    __classPrivateFieldSet(this, _PresentationPart_current, context, "f");
    try {
        return action();
    }
    finally {
        __classPrivateFieldSet(this, _PresentationPart_current, previous, "f");
    }
}, _PresentationPart_eventContext = function _PresentationPart_eventContext(context) {
    return eventContextOf(context, __classPrivateFieldGet(this, _PresentationPart_local, "f"));
}, _PresentationPart_factContext = function _PresentationPart_factContext(context) {
    return factContextOf(context, __classPrivateFieldGet(this, _PresentationPart_local, "f"));
};

var _Behavior_params;
/** @internal Gives a Behavior instance the parameters its View declared. */
const GIVE_PARAMS = Symbol("bonsai.giveParams");
/**
 * Behavior — reusable, blind part of the code of a View (ADR-21, theory §16.7).
 * Same declarations as a View (`features`, `uiEvents`, `uiElements`,
 * `localState`, `templates` on its own keys) and the same handler contexts;
 * no `template`, no `composers`, no `behaviors`: it has no part.
 *
 * ```ts
 * class TooltipBehavior
 *   extends Behavior<TTooltipContract>
 *   implements TBehaviorCallbacks<TTooltipContract>
 * {
 *   get features()   { return {}; }
 *   get uiEvents()   { return tooltipUi; }
 *   get uiElements() { return { tip: "[data-tip]" }; }
 *   get localState() { return { shown: 0 }; }
 *   onTipMouseenter(_fact: TFact, context: TFactContext<TTooltipContract>): void {
 *     context.updateLocal((draft) => { draft.shown += 1; });
 *   }
 * }
 *
 * class CartView extends View<TCartContract> {
 *   get behaviors() { return [TooltipBehavior, TrackingBehavior.with({ category: "cart" })] as const; }
 * }
 * ```
 *
 * Its code designates neither its View nor the View's keys (I44): `getUI`,
 * `context.local` and `this.params` are its own.
 */
class Behavior extends PresentationPart {
    constructor() {
        super(...arguments);
        _Behavior_params.set(this, Object.freeze({}));
    }
    /**
     * Declares this Behavior with its parameters, for `get behaviors()`:
     * values only, captured and frozen (A3.d). Read by `this.params`.
     */
    static with(params) {
        return Object.freeze({
            behavior: this,
            params: capture(params)
        });
    }
    /** @internal */
    [(_Behavior_params = new WeakMap(), PART_PARAMS)]() {
        return __classPrivateFieldGet(this, _Behavior_params, "f");
    }
    /** @internal */
    [GIVE_PARAMS](params) {
        __classPrivateFieldSet(this, _Behavior_params, params, "f");
    }
}

/**
 * ProjectionList — keyed reconciliation of a list of items (ADR-23, 5-rendu §6).
 *
 * Used inside a `TProjectionTemplate`: built in `setup()`, reconciled in
 * `project()`. It therefore runs only when the projection is engaged, after
 * the unit validates (C.3), and adds no listener: the View's part already
 * delegates one listener per declared event type, and the item touched is
 * identified by a value captured with the fact (`data`, C.5).
 *
 * @packageDocumentation
 */
var _a$1, _ProjectionList_container, _ProjectionList_options, _ProjectionList_entries, _ProjectionList_duplicate;
/**
 * Keyed list over the element children of a container. At construction it
 * adopts the children carrying `keyAttribute` — those `create()` of the template
 * just produced, or a server rendering (ADR-24) — without recreating them.
 */
class ProjectionList {
    constructor(container, options) {
        _ProjectionList_container.set(this, void 0);
        _ProjectionList_options.set(this, void 0);
        _ProjectionList_entries.set(this, new Map());
        __classPrivateFieldSet(this, _ProjectionList_container, container, "f");
        __classPrivateFieldSet(this, _ProjectionList_options, options, "f");
        for (const child of Array.from(container.children)) {
            const key = child.getAttribute(options.keyAttribute);
            if (key === null)
                continue;
            if (__classPrivateFieldGet(this, _ProjectionList_entries, "f").has(key))
                throw __classPrivateFieldGet(_a$1, _a$1, "m", _ProjectionList_duplicate).call(_a$1, key);
            const element = child;
            __classPrivateFieldGet(this, _ProjectionList_entries, "f").set(key, { element, nodes: options.setup(element) });
        }
    }
    /**
     * Reconciles the container with `items`, in this order: updates known items,
     * moves only misplaced ones (`insertBefore`), creates new ones, removes the
     * elements whose key is gone. O(n) through the map of keys.
     */
    reconcile(items) {
        const { keyAttribute: keyAttribute, key, create, setup, update } = __classPrivateFieldGet(this, _ProjectionList_options, "f");
        const container = __classPrivateFieldGet(this, _ProjectionList_container, "f");
        // I32: an item leaving the list must not take away attributed content; checked before anything moves.
        const wanted = new Set(items.map((item) => key(item)));
        for (const [itemKey, entry] of __classPrivateFieldGet(this, _ProjectionList_entries, "f")) {
            if (wanted.has(itemKey))
                continue;
            refuseAttributedContent({
                node: entry.element,
                write: `the removal of the item "${itemKey}" of a template "each"`,
                component: "ProjectionList"
            });
        }
        const seen = new Set();
        let previous = null;
        items.forEach((item, index) => {
            const itemKey = key(item);
            if (seen.has(itemKey))
                throw __classPrivateFieldGet(_a$1, _a$1, "m", _ProjectionList_duplicate).call(_a$1, itemKey);
            seen.add(itemKey);
            let entry = __classPrivateFieldGet(this, _ProjectionList_entries, "f").get(itemKey);
            if (entry === undefined) {
                const element = create(item, index);
                element.setAttribute(keyAttribute, itemKey);
                entry = { element, nodes: setup(element) };
                __classPrivateFieldGet(this, _ProjectionList_entries, "f").set(itemKey, entry);
            }
            const expected = previous === null
                ? container.firstElementChild
                : previous.nextElementSibling;
            if (entry.element !== expected)
                container.insertBefore(entry.element, expected);
            update(entry.nodes, item, index);
            previous = entry.element;
        });
        for (const [itemKey, entry] of __classPrivateFieldGet(this, _ProjectionList_entries, "f")) {
            if (seen.has(itemKey))
                continue;
            entry.element.remove();
            __classPrivateFieldGet(this, _ProjectionList_entries, "f").delete(itemKey);
        }
    }
    /** Nodes of an item by its key. */
    nodes(key) {
        return __classPrivateFieldGet(this, _ProjectionList_entries, "f").get(key)?.nodes;
    }
}
_a$1 = ProjectionList, _ProjectionList_container = new WeakMap(), _ProjectionList_options = new WeakMap(), _ProjectionList_entries = new WeakMap(), _ProjectionList_duplicate = function _ProjectionList_duplicate(key) {
    return new BonsaiError("DUPLICATE_KEY", `duplicate key "${key}" in a list.`, {
        component: "ProjectionList",
        suggestion: "Each item needs a unique key (key / keyAttribute)."
    });
};

/**
 * @bonsai/view — ProjectionSwitch: conditional zone of a template (5-rendu §8.4).
 *
 * The compiled form of a Pug `if` / `else if` / `else` chain. The active
 * branch sits between two comment markers, the start one naming it:
 *
 *   <!--bonsai-if:1--> …nodes of branch 1… <!--/bonsai-if-->
 *
 * Branch `-1` is "no branch" (an `if` without `else` whose tests all fail).
 * Like `ProjectionList`, it runs only when the projection is engaged (C.3):
 * built in `setup()`, switched in `project()`. A branch switch recreates the
 * nodes of the new branch; keeping the same branch only projects it.
 *
 * @packageDocumentation
 */
var _ProjectionSwitch_instances, _a, _ProjectionSwitch_start, _ProjectionSwitch_end, _ProjectionSwitch_branch, _ProjectionSwitch_nodes, _ProjectionSwitch_first, _ProjectionSwitch_findEnd, _ProjectionSwitch_mismatch;
const START = /^bonsai-if:(-?\d+)$/;
const END = "/bonsai-if";
/** The conditional zone of a template: the active branch between two comment markers. */
class ProjectionSwitch {
    /** Markers and content of a branch, as `create()` of a template inserts them. */
    static create(branch, content) {
        const fragment = document.createDocumentFragment();
        fragment.append(document.createComment(`bonsai-if:${branch}`));
        if (content !== null)
            fragment.append(content);
        fragment.append(document.createComment(END));
        return fragment;
    }
    /**
     * Adopts the markers starting at `start` and the branch they enclose —
     * produced by `create()` of the template or by a server rendering (ADR-24).
     */
    constructor(start, setup) {
        _ProjectionSwitch_instances.add(this);
        _ProjectionSwitch_start.set(this, void 0);
        _ProjectionSwitch_end.set(this, void 0);
        _ProjectionSwitch_branch.set(this, void 0);
        _ProjectionSwitch_nodes.set(this, void 0);
        const match = start instanceof Comment ? START.exec(start.data) : null;
        if (match === null) {
            throw __classPrivateFieldGet(_a, _a, "m", _ProjectionSwitch_mismatch).call(_a, "no start marker <!--bonsai-if:N--> where the template expects one");
        }
        __classPrivateFieldSet(this, _ProjectionSwitch_start, start, "f");
        __classPrivateFieldSet(this, _ProjectionSwitch_end, __classPrivateFieldGet(_a, _a, "m", _ProjectionSwitch_findEnd).call(_a, __classPrivateFieldGet(this, _ProjectionSwitch_start, "f")), "f");
        __classPrivateFieldSet(this, _ProjectionSwitch_branch, Number(match[1]), "f");
        __classPrivateFieldSet(this, _ProjectionSwitch_nodes, setup(__classPrivateFieldGet(this, _ProjectionSwitch_branch, "f"), __classPrivateFieldGet(this, _ProjectionSwitch_instances, "m", _ProjectionSwitch_first).call(this)), "f");
    }
    /** Index of the active branch, `-1` for none. */
    get branch() {
        return __classPrivateFieldGet(this, _ProjectionSwitch_branch, "f");
    }
    /** Nodes of the active branch, as its setup located them. */
    get nodes() {
        return __classPrivateFieldGet(this, _ProjectionSwitch_nodes, "f");
    }
    /** End marker: the node after it is the next sibling of the zone. */
    get end() {
        return __classPrivateFieldGet(this, _ProjectionSwitch_end, "f");
    }
    /**
     * Makes `branch` the active one. Same branch: returns its nodes, untouched.
     * Another branch: removes the current nodes, inserts the created ones,
     * renames the start marker and locates the new nodes.
     */
    project(branch, create, setup) {
        if (branch === __classPrivateFieldGet(this, _ProjectionSwitch_branch, "f"))
            return __classPrivateFieldGet(this, _ProjectionSwitch_nodes, "f");
        // I32: checked before anything moves, so a refused switch leaves the zone intact.
        for (let node = __classPrivateFieldGet(this, _ProjectionSwitch_start, "f").nextSibling; node !== __classPrivateFieldGet(this, _ProjectionSwitch_end, "f"); node = node.nextSibling) {
            refuseAttributedContent({
                node: node,
                write: `the branch switch of a template "if"`,
                component: "ProjectionSwitch"
            });
        }
        let node = __classPrivateFieldGet(this, _ProjectionSwitch_start, "f").nextSibling;
        while (node !== __classPrivateFieldGet(this, _ProjectionSwitch_end, "f")) {
            const next = node.nextSibling;
            node.remove();
            node = next;
        }
        const content = create(branch);
        if (content !== null)
            __classPrivateFieldGet(this, _ProjectionSwitch_end, "f").before(content);
        __classPrivateFieldGet(this, _ProjectionSwitch_start, "f").data = `bonsai-if:${branch}`;
        __classPrivateFieldSet(this, _ProjectionSwitch_branch, branch, "f");
        __classPrivateFieldSet(this, _ProjectionSwitch_nodes, setup(branch, __classPrivateFieldGet(this, _ProjectionSwitch_instances, "m", _ProjectionSwitch_first).call(this)), "f");
        return __classPrivateFieldGet(this, _ProjectionSwitch_nodes, "f");
    }
}
_a = ProjectionSwitch, _ProjectionSwitch_start = new WeakMap(), _ProjectionSwitch_end = new WeakMap(), _ProjectionSwitch_branch = new WeakMap(), _ProjectionSwitch_nodes = new WeakMap(), _ProjectionSwitch_instances = new WeakSet(), _ProjectionSwitch_first = function _ProjectionSwitch_first() {
    const first = __classPrivateFieldGet(this, _ProjectionSwitch_start, "f").nextSibling;
    return first === __classPrivateFieldGet(this, _ProjectionSwitch_end, "f") ? null : first;
}, _ProjectionSwitch_findEnd = function _ProjectionSwitch_findEnd(start) {
    let depth = 0;
    for (let node = start.nextSibling; node !== null; node = node.nextSibling) {
        if (!(node instanceof Comment))
            continue;
        if (START.test(node.data))
            depth++;
        else if (node.data === END) {
            if (depth === 0)
                return node;
            depth--;
        }
    }
    throw __classPrivateFieldGet(_a, _a, "m", _ProjectionSwitch_mismatch).call(_a, "start marker <!--bonsai-if:N--> without its end marker <!--/bonsai-if-->");
}, _ProjectionSwitch_mismatch = function _ProjectionSwitch_mismatch(detail) {
    return new BonsaiError("TEMPLATE_MISMATCH", `the DOM does not match the template: ${detail}.`, {
        component: "ProjectionSwitch",
        suggestion: "The zone must come from create() of the same template, or from a server rendering of it."
    });
};

/**
 * Reads the `behaviors` of a View once (ADR-21): one instance per entry, given
 * its parameters, in declaration order. The same Behavior twice is refused.
 *
 * @internal
 */
function readBehaviors(parameters) {
    const { entries, component } = parameters;
    const seen = new Set();
    return entries.map((entry) => {
        const declared = typeof entry === "function" ? { behavior: entry, params: {} } : entry;
        if (typeof declared?.behavior !== "function") {
            throw new BonsaiError("INVALID_BEHAVIOR", `${component}.behaviors lists something that is neither a Behavior class nor Behavior.with(values).`, { component });
        }
        if (seen.has(declared.behavior)) {
            throw new BonsaiError("DUPLICATE_BEHAVIOR", `${component} declares ${declared.behavior.name} twice (ADR-21).`, {
                component,
                suggestion: "For two configurations, declare two subclasses of the Behavior."
            });
        }
        seen.add(declared.behavior);
        const BehaviorClass = declared.behavior;
        const instance = new BehaviorClass();
        instance[GIVE_PARAMS](declared.params);
        return instance;
    });
}

/**
 * Builds the DOM admissions given to the kernel from the declared `uiEvents`
 * (I48 UI, I84, D20, ADR-23): one admission per host event type, with the keys
 * and selectors it covers, the default actions it cancels and the values
 * captured with its facts. A missing handler or an inconsistent declaration is
 * an error at description.
 */
function admitDomEvents(parameters) {
    const { uiEvents, selectors, methods, component } = parameters;
    const domTypes = new Map();
    const cancelled = new Map();
    // ADR-23, C.5 — values captured with the facts of a key.
    const captured = {};
    // ADR-44, C.5 — values of the form control of a key carried by its facts.
    const values = {};
    for (const [uiKey, entry] of Object.entries(uiEvents)) {
        const data = entry.data ?? [];
        for (const name of data) {
            if (!/^[a-z][a-zA-Z]*$/.test(name)) {
                throw new BonsaiError("MALFORMED_DATA_NAME", `ui.${uiKey} captures "${name}"; a captured name is camelCase letters (itemId → data-item-id).`, { component });
            }
        }
        if (data.length > 0) {
            if (entry.events.length === 0) {
                throw new BonsaiError("DATA_WITHOUT_EVENT", `ui.${uiKey} captures ${data.join(", ")} but declares no event: no fact would carry them.`, { component });
            }
            captured[uiKey] = [...data];
        }
        const capture = entry.capture ?? [];
        for (const name of capture) {
            if (name !== "value" && name !== "checked") {
                throw new BonsaiError("INVALID_CAPTURE", `ui.${uiKey} captures "${name}", which is not a value of a form control (ADR-44)`, { component });
            }
        }
        if (capture.length > 0) {
            if (entry.events.length === 0) {
                throw new BonsaiError("DATA_WITHOUT_EVENT", `ui.${uiKey} captures ${capture.join(", ")} but declares no event: no fact would carry them.`, { component });
            }
            values[uiKey] = [...capture];
        }
        if (entry.events.length === 0)
            continue;
        // ADR-46: `root` designates the element of the part itself, with or without a selector.
        const selector = uiKey === "root" ? selectors[uiKey] ?? "" : selectors[uiKey];
        if (selector === undefined) {
            throw new BonsaiError("MISSING_UI_ELEMENT", `UI key "${uiKey}" declared in uiEvents but missing in uiElements.`);
        }
        for (const domEvent of entry.events) {
            const handlerName = uiHandlerName(uiKey, domEvent);
            if (!methods.includes(handlerName)) {
                throw new BonsaiError("MISSING_HANDLER", `Missing handler "${handlerName}" for declared event "${domEvent}" on ui.${uiKey}.`, {
                    suggestion: `Add the method ${handlerName}, or remove "${domEvent}" from uiEvents.${uiKey}.events.`
                });
            }
            const keys = domTypes.get(domEvent) ?? {};
            keys[uiKey] = selector;
            domTypes.set(domEvent, keys);
        }
        // D20 — the default action is cancelled by declaration only, for a declared event.
        for (const domEvent of entry.cancelDefault ?? []) {
            if (!entry.events.includes(domEvent)) {
                throw new BonsaiError("UNDECLARED_DEFAULT_CANCEL", `ui.${uiKey} cancels the default action of "${domEvent}", which it does not declare in events (D20).`);
            }
            const keys = cancelled.get(domEvent) ?? [];
            keys.push(uiKey);
            cancelled.set(domEvent, keys);
        }
    }
    const dom = {};
    for (const [type, keys] of domTypes) {
        const cancelDefault = cancelled.get(type);
        dom[type] = cancelDefault === undefined
            ? { local: "fact", keys, data: captured, values }
            : { local: "fact", keys, cancelDefault, data: captured, values };
    }
    return dom;
}

/**
 * Builds the description given to the kernel (I48) for a View and its
 * Behaviors (ADR-21): the merged DOM admissions, one subscription per Event,
 * the fact dispatch and the creation of the part. Each part keeps its state;
 * the description drives it through its runtime (`TPartRuntime`).
 */
function describeView(parameters) {
    const { component, initial, composers, parts, root } = parameters;
    const [view] = parts;
    checkKeys(parts, component);
    // I48 UI — one handler per declared (key, event) of each part, merged per host event type.
    const dom = mergeAdmissions(parts.map((part) => admitDomEvents({
        uiEvents: part.uiEvents,
        selectors: part.selectors,
        methods: part.methods,
        component: part.name
    })));
    return {
        name: component,
        ui: true,
        ...(root === undefined ? {} : { root }),
        dom,
        queriedNamespaces: describeQueriedNamespaces(parts),
        listens: describeListens(parts),
        locals: {
            fact: (payload, context) => {
                const fact = payload;
                const matches = fact.matches ?? [fact];
                const reactions = [];
                for (const part of parts) {
                    // A3.d / D13: each part receives the fact with its own key, the first that designates the target.
                    const match = matches.find((candidate) => part.uiEvents[candidate.ui]?.events.includes(fact.type) === true);
                    if (match === undefined)
                        continue;
                    // Each part sees what its own key captures: its data, its control's values (ADR-44).
                    const { ui: key, ...carried } = match;
                    const own = { type: fact.type, ui: key, ...carried };
                    const handler = part.receiver[uiHandlerName(match.ui, fact.type)];
                    reactions.push({
                        part,
                        action: () => handler.call(part.receiver, own, part.factContext(context))
                    });
                }
                treat(context, { parts, reactions, rerun: new Map() });
            }
        },
        init: (context) => {
            for (const part of parts)
                part.startLocal(context);
            view.run(context, () => {
                const part = context.resolve(context.designation());
                if (initial !== "") {
                    context.project(part, "markup", (element) => {
                        // ADR-24 H2: a part adopted from the server already holds its markup.
                        if (wasAdopted(element))
                            return;
                        element.innerHTML = initial;
                    });
                }
                for (const each of parts) {
                    if (each.bindings.length > 0) {
                        each.run(context, () => each.project(context, each.bindings, true, part));
                    }
                }
                // ADR-47: the first projection, the View's first, then its Behaviors'.
                treat(context, { parts, reactions: createdReactions(parts, context), rerun: new Map() });
                for (const [key, { slot, composer }] of Object.entries(composers())) {
                    if (key in view.uiEvents) {
                        throw new BonsaiError("SLOT_KEY_COLLISION", `slot key "${key}" collides with a UI key (D13)`);
                    }
                    const owner = parts.find((each) => key in each.uiEvents);
                    if (owner !== undefined) {
                        throw new BonsaiError("BEHAVIOR_KEY_COLLISION", `slot key "${key}" of ${component} collides with a UI key of ${owner.name} (D13, I43)`, { component });
                    }
                    const ComposerClass = composer;
                    context.create(describeComponent(new ComposerClass()), {
                        part: { resource: part, portion: key, host: slot }
                    });
                }
            });
        }
    };
}
/** I43 — the UI keys of the View and of each of its Behaviors are disjoint, between Behaviors too. */
function checkKeys(parts, component) {
    const owners = new Map();
    for (const part of parts) {
        for (const key of Object.keys(part.uiEvents)) {
            const owner = owners.get(key);
            if (owner !== undefined) {
                throw new BonsaiError("BEHAVIOR_KEY_COLLISION", `UI key "${key}" is declared by ${owner} and by ${part.name} (D13, I43).`, {
                    component,
                    suggestion: "Rename one of the keys; two names may designate the same element."
                });
            }
            owners.set(key, part.name);
        }
    }
}
/** Merges the admissions of the parts per host event type, the View's keys first. */
function mergeAdmissions(admissions) {
    const merged = {};
    for (const admission of admissions) {
        for (const [type, entry] of Object.entries(admission)) {
            const previous = merged[type];
            if (previous === undefined) {
                merged[type] = entry;
                continue;
            }
            const cancelDefault = [...(previous.cancelDefault ?? []), ...(entry.cancelDefault ?? [])];
            merged[type] = {
                local: "fact",
                keys: { ...previous.keys, ...entry.keys },
                data: { ...previous.data, ...entry.data },
                ...(cancelDefault.length > 0 ? { cancelDefault } : {})
            };
        }
    }
    return merged;
}
/**
 * P2, D16 — the Channels the View and its Behaviors may query: those whose
 * `features[namespace].queries` is not empty. The kernel refuses any other.
 */
function describeQueriedNamespaces(parts) {
    const namespaces = new Set();
    for (const part of parts) {
        for (const [namespace, entry] of Object.entries(part.features)) {
            if (entry.queries.length > 0)
                namespaces.add(namespace);
        }
    }
    return [...namespaces];
}
/**
 * I48 channel — one subscription per listened Event, whatever the number of
 * parts listening; each part has a handler, or cites the Event in the `on` of
 * one of its bindings (I82 amended).
 */
function describeListens(parts) {
    const order = [];
    const byEvent = new Map();
    for (const part of parts) {
        for (const [namespace, entry] of Object.entries(part.features)) {
            for (const event of entry.listens) {
                const key = `${namespace}:${event}`;
                const handlerName = channelHandlerName(namespace, event);
                const rerun = part.bindings.filter((binding) => binding.on.includes(key));
                const candidate = part.receiver[handlerName];
                const handler = typeof candidate === "function" ? candidate : null;
                if (handler === null && rerun.length === 0) {
                    throw new BonsaiError("MISSING_HANDLER", `Missing handler "${handlerName}" in ${part.name} for declared listen "${key}".`, {
                        component: part.name,
                        suggestion: `Add the method ${handlerName}, cite "${key}" in the \`on\` of a template binding, ` +
                            `or remove "${event}" from features.${namespace}.listens.`
                    });
                }
                if (!byEvent.has(key)) {
                    byEvent.set(key, []);
                    order.push({ namespace, event });
                }
                byEvent.get(key).push({ part, handler, rerun });
            }
        }
    }
    return order.map(({ namespace, event }) => {
        const listeners = byEvent.get(`${namespace}:${event}`);
        return {
            namespace,
            event,
            handler: (payload, context) => treat(context, {
                parts,
                reactions: listeners
                    .filter((listener) => listener.handler !== null)
                    .map(({ part, handler }) => ({
                    part,
                    action: () => handler.call(part.receiver, payload, part.eventContext(context))
                })),
                rerun: new Map(listeners.map(({ part, rerun }) => [part, rerun]))
            })
        };
    });
}
/**
 * One treatment (theory §16.7, ADR-17): the reactions, the View's first, then
 * the N1 callbacks of each part whose local state changed, then one pass on
 * the bindings re-run by the Event or by those changes — all in the same unit.
 */
function treat(context, { parts, reactions, rerun }) {
    const before = parts.map((part) => part.snapshot());
    for (const { part, action } of reactions)
        part.run(context, action);
    const changed = parts.map((part, index) => part.notify(context, before[index]));
    parts.forEach((part, index) => {
        const keys = changed[index];
        const events = rerun.get(part) ?? [];
        const bindings = part.bindings.filter((binding) => events.includes(binding) || binding.local.some((key) => keys.has(key)));
        if (bindings.length > 0) {
            part.run(context, () => part.project(context, bindings, false));
        }
    });
}
/** ADR-47 — the `onCreated` handler of each part that declares one, with its context. */
function createdReactions(parts, context) {
    const reactions = [];
    for (const part of parts) {
        const handler = part.receiver[CREATED_HANDLER];
        if (typeof handler !== "function")
            continue;
        reactions.push({
            part,
            action: () => handler.call(part.receiver, part.eventContext(context))
        });
    }
    return reactions;
}

/**
 * View — presentation layer parameterised by a single generic: `TViewContract`.
 *
 * ```ts
 * class CartView
 *   extends View<TCartViewContract>
 *   implements TViewCallbacks<TCartViewContract>
 * {
 *   get features()   { return cartViewFeatures; }
 *   get uiEvents()   { return cartViewUiEvents; }
 *   get uiElements() { return cartViewUiElements; }
 *   get markup()     { return `<button data-ui="addButton">Add</button><span data-ui="itemCount"></span>`; }
 *
 *   onAddButtonClick(_fact: TFact, context: TFactContext<TCartViewContract>): void {
 *     context.trigger("cart:addItem", { productId: "p1", quantity: 1, price: 10 });
 *   }
 *   onCartItemAddedEvent(payload: { item: TCartItem }, context: TEventContext<TCartViewContract>): void {
 *     this.getUI("itemCount").text(String(context.query("cart:itemCount", null)));
 *   }
 * }
 * ```
 */
class View extends PresentationPart {
    // ─── Optional declarations of the View only ─────────────────────────
    /**
     * Static markup of the part (HTML): the skeleton that places its UI keys,
     * its slots and the zones of its templates. Projected once, when the part
     * exists; what changes with the data goes through `templates`.
     */
    get markup() {
        return "";
    }
    /**
     * Slots of the part and their Composers (Composer §1.3). Keys are disjoint
     * from the UI keys; each slot selector matches exactly one element of the
     * part, in the content produced by `markup`.
     */
    get composers() {
        return {};
    }
    /**
     * Behaviors of the View (ADR-21), read once: a Behavior class, or
     * `Behavior.with(values)` for a parameterised one. They react after the
     * View, in this order, within the same treatment.
     */
    get behaviors() {
        return [];
    }
    // ─── Kernel description (internal) ─────────────────────────────────
    /** @internal Creation parameters given by the Composer, frozen (6.2). */
    [PART_PARAMS](context) {
        return context.params() ?? {};
    }
    /** @internal Description given to the kernel by the Composer that creates the View. */
    [DESCRIBE]() {
        refuseRenamedTemplate(this, this.constructor.name);
        const initial = this.markup;
        const view = this[DESCRIBE_PART]({ initial, allowRoot: true, hostRoot: false }, View.prototype);
        const hostRoot = view.bindings.some((binding) => binding.key === "root");
        const behaviors = readBehaviors({
            entries: this.behaviors,
            component: this.constructor.name
        }).map((behavior) => behavior[DESCRIBE_PART]({ initial: "", allowRoot: false, hostRoot }, Behavior.prototype));
        const root = readRoot({
            initial,
            view: view.selectors,
            behaviors,
            component: this.constructor.name
        });
        const templated = behaviors.find((behavior) => behavior.bindings.length > 0);
        if (hostRoot && templated !== undefined) {
            throw new BonsaiError("ROOT_TEMPLATE_EXCLUSIVE", `templates.root covers the whole part of ${this.constructor.name}; ` +
                `its Behavior ${templated.name} cannot bind templates (I41).`, { component: this.constructor.name });
        }
        return describeView({
            component: this.constructor.name,
            initial,
            composers: () => this.composers,
            parts: [view, ...behaviors],
            ...(root === undefined ? {} : { root })
        });
    }
}
/**
 * 1.0.0-rc.2 — `get template()` is renamed `get markup()`, so that "template"
 * only names what projects data (`templates`, the `template` of a binding).
 * A View that still declares it would silently lose its markup: it is refused.
 */
function refuseRenamedTemplate(view, component) {
    if ("template" in view) {
        throw new BonsaiError("RENAMED_DECLARATION", `${component} declares \`template\`, renamed \`markup\` in 1.0.0-rc.2`, { component, suggestion: "Rename `get template()` to `get markup()`." });
    }
}
/**
 * ADR-46 — the selector of the View's root, when it adopts an element rendered
 * by the server. `markup` is HTML rendered by Bonsai, `root` HTML rendered
 * elsewhere: a View declares one or the other. A Behavior has no element of
 * its own, so it gives `root` no selector.
 */
function readRoot(parameters) {
    const { initial, view, behaviors, component } = parameters;
    const selecting = behaviors.find((behavior) => behavior.selectors["root"] !== undefined);
    if (selecting !== undefined) {
        throw new BonsaiError("INVALID_ROOT", `Behavior ${selecting.name} of ${component} gives root a selector; only a View adopts an element (ADR-46).`, { component, suggestion: "Remove root from the uiElements of the Behavior." });
    }
    const root = view["root"];
    if (root !== undefined && initial !== "") {
        throw new BonsaiError("INVALID_ROOT", `${component} declares both markup and uiElements.root (ADR-46).`, {
            component,
            suggestion: "Keep markup for HTML rendered by Bonsai, uiElements.root for HTML rendered elsewhere."
        });
    }
    return root;
}

/**
 * @bonsai/view — `ui()`, the builder of a UI entry (ADR-14, ADR-15)
 *
 * Invariants:
 *   I85 — `ui<TElement>()(events)` is the only TUIEntry helper (curried form)
 *   I86 — `events` is always present in TUIEntry (never optional)
 */
/**
 * Builder of a UI entry (I85 — the only mechanism).
 *
 * Encodes the TElement subtype through the `_el?` phantom and captures the runtime
 * events. The curried form keeps literal inference of `events` while `TElement` is
 * given explicitly (TypeScript limitation: `const T` on a parameter loses the
 * literal when another type parameter is passed explicitly with a default).
 *
 * Constraints (ADR-15):
 *  - `TEvents` ⊆ `TEventsFor<TElement>` — valid names + consistent semantics
 *  - `HasNoDuplicates<TEvents>` — forbids double addEventListener binding
 *
 * @example ui<HTMLButtonElement>()(["click"])           // interactive
 * @example ui<HTMLSpanElement>()([])                    // explicitly non-interactive
 * @example ui<HTMLInputElement>()(["input", "change"])  // 2 required handlers
 * @example ui<HTMLAnchorElement>()(["click"], { cancelDefault: ["click"] }) // link relayed to the router (D20)
 * @example ui<HTMLButtonElement>()(["click"], { data: ["itemId"] })  // fact.data.itemId (ADR-23)
 * @example ui<HTMLInputElement>()(["input"], { capture: ["value"] })  // fact.value (ADR-44)
 */
function ui() {
    return (events, options) => {
        const entry = { events };
        if (options?.cancelDefault !== undefined && options.cancelDefault.length > 0) {
            entry.cancelDefault = options.cancelDefault;
        }
        if (options?.data !== undefined && options.data.length > 0)
            entry.data = options.data;
        if (options?.capture !== undefined && options.capture.length > 0) {
            entry.capture = options.capture;
        }
        return entry;
    };
}

/**
 * Typed binding helper (ADR-26): `select` receives the result of the Query,
 * the template receives the output of `select`, and `on` keeps its literal
 * keys for `TViewCallbacks`.
 *
 * ```ts
 * const items = bind<TCartViewContract>()({
 *   template: CartItemsTemplate,
 *   query: "cart:items",
 *   on: ["cart:itemAdded", "cart:itemRemoved"],
 *   select: (items) => items.filter((item) => item.quantity > 0)
 * });
 * ```
 */
function bind() {
    return (binding) => binding;
}
/**
 * Typed helper of a binding re-run by the local state (ADR-17): `params` and
 * `select` receive the local state, the template receives the output of
 * `select`, or the local state itself for a binding without Query.
 *
 * ```ts
 * const page = bindLocal<TCatalogViewContract>()({
 *   template: PageTemplate,
 *   query: "catalog:products",
 *   params: (_viewParams, local) => ({ page: local.page }),
 *   local: ["page"],
 *   select: (products, local) => ({ products, page: local.page })
 * });
 * ```
 */
function bindLocal() {
    return (binding) => binding;
}

export { Behavior, ProjectionList, ProjectionSwitch, View, bind, bindLocal, ui };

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

var extendStatics = function(d, b) {
    extendStatics = Object.setPrototypeOf ||
        ({ __proto__: [] } instanceof Array && function (d, b) { d.__proto__ = b; }) ||
        function (d, b) { for (var p in b) if (Object.prototype.hasOwnProperty.call(b, p)) d[p] = b[p]; };
    return extendStatics(d, b);
};

function __extends(d, b) {
    if (typeof b !== "function" && b !== null)
        throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
    extendStatics(d, b);
    function __() { this.constructor = d; }
    d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
}

function __awaiter(thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
}

function __generator(thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
}

function __values(o) {
    var s = typeof Symbol === "function" && Symbol.iterator, m = s && o[s], i = 0;
    if (m) return m.call(o);
    if (o && typeof o.length === "number") return {
        next: function () {
            if (o && i >= o.length) o = void 0;
            return { value: o && o[i++], done: !o };
        }
    };
    throw new TypeError(s ? "Object is not iterable." : "Symbol.iterator is not defined.");
}

function __read(o, n) {
    var m = typeof Symbol === "function" && o[Symbol.iterator];
    if (!m) return o;
    var i = m.call(o), r, ar = [], e;
    try {
        while ((n === void 0 || n-- > 0) && !(r = i.next()).done) ar.push(r.value);
    }
    catch (error) { e = { error: error }; }
    finally {
        try {
            if (r && !r.done && (m = i["return"])) m.call(i);
        }
        finally { if (e) throw e.error; }
    }
    return ar;
}

function __spreadArray(to, from, pack) {
    if (pack || arguments.length === 2) for (var i = 0, l = from.length, ar; i < l; i++) {
        if (ar || !(i in from)) {
            if (!ar) ar = Array.prototype.slice.call(from, 0, i);
            ar[i] = from[i];
        }
    }
    return to.concat(ar || Array.prototype.slice.call(from));
}

function __await(v) {
    return this instanceof __await ? (this.v = v, this) : new __await(v);
}

function __asyncGenerator(thisArg, _arguments, generator) {
    if (!Symbol.asyncIterator) throw new TypeError("Symbol.asyncIterator is not defined.");
    var g = generator.apply(thisArg, _arguments || []), i, q = [];
    return i = Object.create((typeof AsyncIterator === "function" ? AsyncIterator : Object).prototype), verb("next"), verb("throw"), verb("return", awaitReturn), i[Symbol.asyncIterator] = function () { return this; }, i;
    function awaitReturn(f) { return function (v) { return Promise.resolve(v).then(f, reject); }; }
    function verb(n, f) { if (g[n]) { i[n] = function (v) { return new Promise(function (a, b) { q.push([n, v, a, b]) > 1 || resume(n, v); }); }; if (f) i[n] = f(i[n]); } }
    function resume(n, v) { try { step(g[n](v)); } catch (e) { settle(q[0][3], e); } }
    function step(r) { r.value instanceof __await ? Promise.resolve(r.value.v).then(fulfill, reject) : settle(q[0][2], r); }
    function fulfill(value) { resume("next", value); }
    function reject(value) { resume("throw", value); }
    function settle(f, v) { if (f(v), q.shift(), q.length) resume(q[0][0], q[0][1]); }
}

function __asyncValues(o) {
    if (!Symbol.asyncIterator) throw new TypeError("Symbol.asyncIterator is not defined.");
    var m = o[Symbol.asyncIterator], i;
    return m ? m.call(o) : (o = typeof __values === "function" ? __values(o) : o[Symbol.iterator](), i = {}, verb("next"), verb("throw"), verb("return"), i[Symbol.asyncIterator] = function () { return this; }, i);
    function verb(n) { i[n] = o[n] && function (v) { return new Promise(function (resolve, reject) { v = o[n](v), settle(resolve, reject, v.done, v.value); }); }; }
    function settle(resolve, reject, d, v) { Promise.resolve(v).then(function(v) { resolve({ value: v, done: d }); }, reject); }
}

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

function isFunction$1(value) {
    return typeof value === 'function';
}

function createErrorClass(createImpl) {
    var _super = function (instance) {
        Error.call(instance);
        instance.stack = new Error().stack;
    };
    var ctorFunc = createImpl(_super);
    ctorFunc.prototype = Object.create(Error.prototype);
    ctorFunc.prototype.constructor = ctorFunc;
    return ctorFunc;
}

var UnsubscriptionError = createErrorClass(function (_super) {
    return function UnsubscriptionErrorImpl(errors) {
        _super(this);
        this.message = errors
            ? errors.length + " errors occurred during unsubscription:\n" + errors.map(function (err, i) { return i + 1 + ") " + err.toString(); }).join('\n  ')
            : '';
        this.name = 'UnsubscriptionError';
        this.errors = errors;
    };
});

function arrRemove(arr, item) {
    if (arr) {
        var index = arr.indexOf(item);
        0 <= index && arr.splice(index, 1);
    }
}

var Subscription = (function () {
    function Subscription(initialTeardown) {
        this.initialTeardown = initialTeardown;
        this.closed = false;
        this._parentage = null;
        this._finalizers = null;
    }
    Subscription.prototype.unsubscribe = function () {
        var e_1, _a, e_2, _b;
        var errors;
        if (!this.closed) {
            this.closed = true;
            var _parentage = this._parentage;
            if (_parentage) {
                this._parentage = null;
                if (Array.isArray(_parentage)) {
                    try {
                        for (var _parentage_1 = __values(_parentage), _parentage_1_1 = _parentage_1.next(); !_parentage_1_1.done; _parentage_1_1 = _parentage_1.next()) {
                            var parent_1 = _parentage_1_1.value;
                            parent_1.remove(this);
                        }
                    }
                    catch (e_1_1) { e_1 = { error: e_1_1 }; }
                    finally {
                        try {
                            if (_parentage_1_1 && !_parentage_1_1.done && (_a = _parentage_1.return)) _a.call(_parentage_1);
                        }
                        finally { if (e_1) throw e_1.error; }
                    }
                }
                else {
                    _parentage.remove(this);
                }
            }
            var initialFinalizer = this.initialTeardown;
            if (isFunction$1(initialFinalizer)) {
                try {
                    initialFinalizer();
                }
                catch (e) {
                    errors = e instanceof UnsubscriptionError ? e.errors : [e];
                }
            }
            var _finalizers = this._finalizers;
            if (_finalizers) {
                this._finalizers = null;
                try {
                    for (var _finalizers_1 = __values(_finalizers), _finalizers_1_1 = _finalizers_1.next(); !_finalizers_1_1.done; _finalizers_1_1 = _finalizers_1.next()) {
                        var finalizer = _finalizers_1_1.value;
                        try {
                            execFinalizer(finalizer);
                        }
                        catch (err) {
                            errors = errors !== null && errors !== void 0 ? errors : [];
                            if (err instanceof UnsubscriptionError) {
                                errors = __spreadArray(__spreadArray([], __read(errors)), __read(err.errors));
                            }
                            else {
                                errors.push(err);
                            }
                        }
                    }
                }
                catch (e_2_1) { e_2 = { error: e_2_1 }; }
                finally {
                    try {
                        if (_finalizers_1_1 && !_finalizers_1_1.done && (_b = _finalizers_1.return)) _b.call(_finalizers_1);
                    }
                    finally { if (e_2) throw e_2.error; }
                }
            }
            if (errors) {
                throw new UnsubscriptionError(errors);
            }
        }
    };
    Subscription.prototype.add = function (teardown) {
        var _a;
        if (teardown && teardown !== this) {
            if (this.closed) {
                execFinalizer(teardown);
            }
            else {
                if (teardown instanceof Subscription) {
                    if (teardown.closed || teardown._hasParent(this)) {
                        return;
                    }
                    teardown._addParent(this);
                }
                (this._finalizers = (_a = this._finalizers) !== null && _a !== void 0 ? _a : []).push(teardown);
            }
        }
    };
    Subscription.prototype._hasParent = function (parent) {
        var _parentage = this._parentage;
        return _parentage === parent || (Array.isArray(_parentage) && _parentage.includes(parent));
    };
    Subscription.prototype._addParent = function (parent) {
        var _parentage = this._parentage;
        this._parentage = Array.isArray(_parentage) ? (_parentage.push(parent), _parentage) : _parentage ? [_parentage, parent] : parent;
    };
    Subscription.prototype._removeParent = function (parent) {
        var _parentage = this._parentage;
        if (_parentage === parent) {
            this._parentage = null;
        }
        else if (Array.isArray(_parentage)) {
            arrRemove(_parentage, parent);
        }
    };
    Subscription.prototype.remove = function (teardown) {
        var _finalizers = this._finalizers;
        _finalizers && arrRemove(_finalizers, teardown);
        if (teardown instanceof Subscription) {
            teardown._removeParent(this);
        }
    };
    Subscription.EMPTY = (function () {
        var empty = new Subscription();
        empty.closed = true;
        return empty;
    })();
    return Subscription;
}());
var EMPTY_SUBSCRIPTION = Subscription.EMPTY;
function isSubscription(value) {
    return (value instanceof Subscription ||
        (value && 'closed' in value && isFunction$1(value.remove) && isFunction$1(value.add) && isFunction$1(value.unsubscribe)));
}
function execFinalizer(finalizer) {
    if (isFunction$1(finalizer)) {
        finalizer();
    }
    else {
        finalizer.unsubscribe();
    }
}

var config$1 = {
    onUnhandledError: null,
    onStoppedNotification: null,
    Promise: undefined,
    useDeprecatedSynchronousErrorHandling: false,
    useDeprecatedNextContext: false,
};

var timeoutProvider = {
    setTimeout: function (handler, timeout) {
        var args = [];
        for (var _i = 2; _i < arguments.length; _i++) {
            args[_i - 2] = arguments[_i];
        }
        return setTimeout.apply(void 0, __spreadArray([handler, timeout], __read(args)));
    },
    clearTimeout: function (handle) {
        return (clearTimeout)(handle);
    },
    delegate: undefined,
};

function reportUnhandledError(err) {
    timeoutProvider.setTimeout(function () {
        var onUnhandledError = config$1.onUnhandledError;
        if (onUnhandledError) {
            onUnhandledError(err);
        }
        else {
            throw err;
        }
    });
}

function noop() { }

var COMPLETE_NOTIFICATION = (function () { return createNotification('C', undefined, undefined); })();
function errorNotification(error) {
    return createNotification('E', undefined, error);
}
function nextNotification(value) {
    return createNotification('N', value, undefined);
}
function createNotification(kind, value, error) {
    return {
        kind: kind,
        value: value,
        error: error,
    };
}

var context = null;
function errorContext(cb) {
    if (config$1.useDeprecatedSynchronousErrorHandling) {
        var isRoot = !context;
        if (isRoot) {
            context = { errorThrown: false, error: null };
        }
        cb();
        if (isRoot) {
            var _a = context, errorThrown = _a.errorThrown, error = _a.error;
            context = null;
            if (errorThrown) {
                throw error;
            }
        }
    }
    else {
        cb();
    }
}
function captureError(err) {
    if (config$1.useDeprecatedSynchronousErrorHandling && context) {
        context.errorThrown = true;
        context.error = err;
    }
}

var Subscriber = (function (_super) {
    __extends(Subscriber, _super);
    function Subscriber(destination) {
        var _this = _super.call(this) || this;
        _this.isStopped = false;
        if (destination) {
            _this.destination = destination;
            if (isSubscription(destination)) {
                destination.add(_this);
            }
        }
        else {
            _this.destination = EMPTY_OBSERVER;
        }
        return _this;
    }
    Subscriber.create = function (next, error, complete) {
        return new SafeSubscriber(next, error, complete);
    };
    Subscriber.prototype.next = function (value) {
        if (this.isStopped) {
            handleStoppedNotification(nextNotification(value), this);
        }
        else {
            this._next(value);
        }
    };
    Subscriber.prototype.error = function (err) {
        if (this.isStopped) {
            handleStoppedNotification(errorNotification(err), this);
        }
        else {
            this.isStopped = true;
            this._error(err);
        }
    };
    Subscriber.prototype.complete = function () {
        if (this.isStopped) {
            handleStoppedNotification(COMPLETE_NOTIFICATION, this);
        }
        else {
            this.isStopped = true;
            this._complete();
        }
    };
    Subscriber.prototype.unsubscribe = function () {
        if (!this.closed) {
            this.isStopped = true;
            _super.prototype.unsubscribe.call(this);
            this.destination = null;
        }
    };
    Subscriber.prototype._next = function (value) {
        this.destination.next(value);
    };
    Subscriber.prototype._error = function (err) {
        try {
            this.destination.error(err);
        }
        finally {
            this.unsubscribe();
        }
    };
    Subscriber.prototype._complete = function () {
        try {
            this.destination.complete();
        }
        finally {
            this.unsubscribe();
        }
    };
    return Subscriber;
}(Subscription));
var _bind = Function.prototype.bind;
function bind$1(fn, thisArg) {
    return _bind.call(fn, thisArg);
}
var ConsumerObserver = (function () {
    function ConsumerObserver(partialObserver) {
        this.partialObserver = partialObserver;
    }
    ConsumerObserver.prototype.next = function (value) {
        var partialObserver = this.partialObserver;
        if (partialObserver.next) {
            try {
                partialObserver.next(value);
            }
            catch (error) {
                handleUnhandledError(error);
            }
        }
    };
    ConsumerObserver.prototype.error = function (err) {
        var partialObserver = this.partialObserver;
        if (partialObserver.error) {
            try {
                partialObserver.error(err);
            }
            catch (error) {
                handleUnhandledError(error);
            }
        }
        else {
            handleUnhandledError(err);
        }
    };
    ConsumerObserver.prototype.complete = function () {
        var partialObserver = this.partialObserver;
        if (partialObserver.complete) {
            try {
                partialObserver.complete();
            }
            catch (error) {
                handleUnhandledError(error);
            }
        }
    };
    return ConsumerObserver;
}());
var SafeSubscriber = (function (_super) {
    __extends(SafeSubscriber, _super);
    function SafeSubscriber(observerOrNext, error, complete) {
        var _this = _super.call(this) || this;
        var partialObserver;
        if (isFunction$1(observerOrNext) || !observerOrNext) {
            partialObserver = {
                next: (observerOrNext !== null && observerOrNext !== void 0 ? observerOrNext : undefined),
                error: error !== null && error !== void 0 ? error : undefined,
                complete: complete !== null && complete !== void 0 ? complete : undefined,
            };
        }
        else {
            var context_1;
            if (_this && config$1.useDeprecatedNextContext) {
                context_1 = Object.create(observerOrNext);
                context_1.unsubscribe = function () { return _this.unsubscribe(); };
                partialObserver = {
                    next: observerOrNext.next && bind$1(observerOrNext.next, context_1),
                    error: observerOrNext.error && bind$1(observerOrNext.error, context_1),
                    complete: observerOrNext.complete && bind$1(observerOrNext.complete, context_1),
                };
            }
            else {
                partialObserver = observerOrNext;
            }
        }
        _this.destination = new ConsumerObserver(partialObserver);
        return _this;
    }
    return SafeSubscriber;
}(Subscriber));
function handleUnhandledError(error) {
    if (config$1.useDeprecatedSynchronousErrorHandling) {
        captureError(error);
    }
    else {
        reportUnhandledError(error);
    }
}
function defaultErrorHandler(err) {
    throw err;
}
function handleStoppedNotification(notification, subscriber) {
    var onStoppedNotification = config$1.onStoppedNotification;
    onStoppedNotification && timeoutProvider.setTimeout(function () { return onStoppedNotification(notification, subscriber); });
}
var EMPTY_OBSERVER = {
    closed: true,
    next: noop,
    error: defaultErrorHandler,
    complete: noop,
};

var observable = (function () { return (typeof Symbol === 'function' && Symbol.observable) || '@@observable'; })();

function identity(x) {
    return x;
}

function pipe$1() {
    var fns = [];
    for (var _i = 0; _i < arguments.length; _i++) {
        fns[_i] = arguments[_i];
    }
    return pipeFromArray(fns);
}
function pipeFromArray(fns) {
    if (fns.length === 0) {
        return identity;
    }
    if (fns.length === 1) {
        return fns[0];
    }
    return function piped(input) {
        return fns.reduce(function (prev, fn) { return fn(prev); }, input);
    };
}

var Observable = (function () {
    function Observable(subscribe) {
        if (subscribe) {
            this._subscribe = subscribe;
        }
    }
    Observable.prototype.lift = function (operator) {
        var observable = new Observable();
        observable.source = this;
        observable.operator = operator;
        return observable;
    };
    Observable.prototype.subscribe = function (observerOrNext, error, complete) {
        var _this = this;
        var subscriber = isSubscriber(observerOrNext) ? observerOrNext : new SafeSubscriber(observerOrNext, error, complete);
        errorContext(function () {
            var _a = _this, operator = _a.operator, source = _a.source;
            subscriber.add(operator
                ?
                    operator.call(subscriber, source)
                : source
                    ?
                        _this._subscribe(subscriber)
                    :
                        _this._trySubscribe(subscriber));
        });
        return subscriber;
    };
    Observable.prototype._trySubscribe = function (sink) {
        try {
            return this._subscribe(sink);
        }
        catch (err) {
            sink.error(err);
        }
    };
    Observable.prototype.forEach = function (next, promiseCtor) {
        var _this = this;
        promiseCtor = getPromiseCtor(promiseCtor);
        return new promiseCtor(function (resolve, reject) {
            var subscriber = new SafeSubscriber({
                next: function (value) {
                    try {
                        next(value);
                    }
                    catch (err) {
                        reject(err);
                        subscriber.unsubscribe();
                    }
                },
                error: reject,
                complete: resolve,
            });
            _this.subscribe(subscriber);
        });
    };
    Observable.prototype._subscribe = function (subscriber) {
        var _a;
        return (_a = this.source) === null || _a === void 0 ? void 0 : _a.subscribe(subscriber);
    };
    Observable.prototype[observable] = function () {
        return this;
    };
    Observable.prototype.pipe = function () {
        var operations = [];
        for (var _i = 0; _i < arguments.length; _i++) {
            operations[_i] = arguments[_i];
        }
        return pipeFromArray(operations)(this);
    };
    Observable.prototype.toPromise = function (promiseCtor) {
        var _this = this;
        promiseCtor = getPromiseCtor(promiseCtor);
        return new promiseCtor(function (resolve, reject) {
            var value;
            _this.subscribe(function (x) { return (value = x); }, function (err) { return reject(err); }, function () { return resolve(value); });
        });
    };
    Observable.create = function (subscribe) {
        return new Observable(subscribe);
    };
    return Observable;
}());
function getPromiseCtor(promiseCtor) {
    var _a;
    return (_a = promiseCtor !== null && promiseCtor !== void 0 ? promiseCtor : config$1.Promise) !== null && _a !== void 0 ? _a : Promise;
}
function isObserver(value) {
    return value && isFunction$1(value.next) && isFunction$1(value.error) && isFunction$1(value.complete);
}
function isSubscriber(value) {
    return (value && value instanceof Subscriber) || (isObserver(value) && isSubscription(value));
}

function hasLift(source) {
    return isFunction$1(source === null || source === void 0 ? void 0 : source.lift);
}
function operate(init) {
    return function (source) {
        if (hasLift(source)) {
            return source.lift(function (liftedSource) {
                try {
                    return init(liftedSource, this);
                }
                catch (err) {
                    this.error(err);
                }
            });
        }
        throw new TypeError('Unable to lift unknown Observable type');
    };
}

function createOperatorSubscriber(destination, onNext, onComplete, onError, onFinalize) {
    return new OperatorSubscriber(destination, onNext, onComplete, onError, onFinalize);
}
var OperatorSubscriber = (function (_super) {
    __extends(OperatorSubscriber, _super);
    function OperatorSubscriber(destination, onNext, onComplete, onError, onFinalize, shouldUnsubscribe) {
        var _this = _super.call(this, destination) || this;
        _this.onFinalize = onFinalize;
        _this.shouldUnsubscribe = shouldUnsubscribe;
        _this._next = onNext
            ? function (value) {
                try {
                    onNext(value);
                }
                catch (err) {
                    destination.error(err);
                }
            }
            : _super.prototype._next;
        _this._error = onError
            ? function (err) {
                try {
                    onError(err);
                }
                catch (err) {
                    destination.error(err);
                }
                finally {
                    this.unsubscribe();
                }
            }
            : _super.prototype._error;
        _this._complete = onComplete
            ? function () {
                try {
                    onComplete();
                }
                catch (err) {
                    destination.error(err);
                }
                finally {
                    this.unsubscribe();
                }
            }
            : _super.prototype._complete;
        return _this;
    }
    OperatorSubscriber.prototype.unsubscribe = function () {
        var _a;
        if (!this.shouldUnsubscribe || this.shouldUnsubscribe()) {
            var closed_1 = this.closed;
            _super.prototype.unsubscribe.call(this);
            !closed_1 && ((_a = this.onFinalize) === null || _a === void 0 ? void 0 : _a.call(this));
        }
    };
    return OperatorSubscriber;
}(Subscriber));

function refCount() {
    return operate(function (source, subscriber) {
        var connection = null;
        source._refCount++;
        var refCounter = createOperatorSubscriber(subscriber, undefined, undefined, undefined, function () {
            if (!source || source._refCount <= 0 || 0 < --source._refCount) {
                connection = null;
                return;
            }
            var sharedConnection = source._connection;
            var conn = connection;
            connection = null;
            if (sharedConnection && (!conn || sharedConnection === conn)) {
                sharedConnection.unsubscribe();
            }
            subscriber.unsubscribe();
        });
        source.subscribe(refCounter);
        if (!refCounter.closed) {
            connection = source.connect();
        }
    });
}

var ConnectableObservable = (function (_super) {
    __extends(ConnectableObservable, _super);
    function ConnectableObservable(source, subjectFactory) {
        var _this = _super.call(this) || this;
        _this.source = source;
        _this.subjectFactory = subjectFactory;
        _this._subject = null;
        _this._refCount = 0;
        _this._connection = null;
        if (hasLift(source)) {
            _this.lift = source.lift;
        }
        return _this;
    }
    ConnectableObservable.prototype._subscribe = function (subscriber) {
        return this.getSubject().subscribe(subscriber);
    };
    ConnectableObservable.prototype.getSubject = function () {
        var subject = this._subject;
        if (!subject || subject.isStopped) {
            this._subject = this.subjectFactory();
        }
        return this._subject;
    };
    ConnectableObservable.prototype._teardown = function () {
        this._refCount = 0;
        var _connection = this._connection;
        this._subject = this._connection = null;
        _connection === null || _connection === void 0 ? void 0 : _connection.unsubscribe();
    };
    ConnectableObservable.prototype.connect = function () {
        var _this = this;
        var connection = this._connection;
        if (!connection) {
            connection = this._connection = new Subscription();
            var subject_1 = this.getSubject();
            connection.add(this.source.subscribe(createOperatorSubscriber(subject_1, undefined, function () {
                _this._teardown();
                subject_1.complete();
            }, function (err) {
                _this._teardown();
                subject_1.error(err);
            }, function () { return _this._teardown(); })));
            if (connection.closed) {
                this._connection = null;
                connection = Subscription.EMPTY;
            }
        }
        return connection;
    };
    ConnectableObservable.prototype.refCount = function () {
        return refCount()(this);
    };
    return ConnectableObservable;
}(Observable));

var performanceTimestampProvider = {
    now: function () {
        return (performanceTimestampProvider.delegate || performance).now();
    },
    delegate: undefined,
};

var animationFrameProvider = {
    schedule: function (callback) {
        var request = requestAnimationFrame;
        var cancel = cancelAnimationFrame;
        var handle = request(function (timestamp) {
            cancel = undefined;
            callback(timestamp);
        });
        return new Subscription(function () { return cancel === null || cancel === void 0 ? void 0 : cancel(handle); });
    },
    requestAnimationFrame: function () {
        var args = [];
        for (var _i = 0; _i < arguments.length; _i++) {
            args[_i] = arguments[_i];
        }
        return (requestAnimationFrame).apply(void 0, __spreadArray([], __read(args)));
    },
    cancelAnimationFrame: function () {
        var args = [];
        for (var _i = 0; _i < arguments.length; _i++) {
            args[_i] = arguments[_i];
        }
        return (cancelAnimationFrame).apply(void 0, __spreadArray([], __read(args)));
    },
    delegate: undefined,
};

function animationFrames(timestampProvider) {
    return timestampProvider ? animationFramesFactory(timestampProvider) : DEFAULT_ANIMATION_FRAMES;
}
function animationFramesFactory(timestampProvider) {
    return new Observable(function (subscriber) {
        var provider = timestampProvider || performanceTimestampProvider;
        var start = provider.now();
        var id = 0;
        var run = function () {
            if (!subscriber.closed) {
                id = animationFrameProvider.requestAnimationFrame(function (timestamp) {
                    id = 0;
                    var now = provider.now();
                    subscriber.next({
                        timestamp: timestampProvider ? now : timestamp,
                        elapsed: now - start,
                    });
                    run();
                });
            }
        };
        run();
        return function () {
            if (id) {
                animationFrameProvider.cancelAnimationFrame(id);
            }
        };
    });
}
var DEFAULT_ANIMATION_FRAMES = animationFramesFactory();

var ObjectUnsubscribedError = createErrorClass(function (_super) {
    return function ObjectUnsubscribedErrorImpl() {
        _super(this);
        this.name = 'ObjectUnsubscribedError';
        this.message = 'object unsubscribed';
    };
});

var Subject = (function (_super) {
    __extends(Subject, _super);
    function Subject() {
        var _this = _super.call(this) || this;
        _this.closed = false;
        _this.currentObservers = null;
        _this.observers = [];
        _this.isStopped = false;
        _this.hasError = false;
        _this.thrownError = null;
        return _this;
    }
    Subject.prototype.lift = function (operator) {
        var subject = new AnonymousSubject(this, this);
        subject.operator = operator;
        return subject;
    };
    Subject.prototype._throwIfClosed = function () {
        if (this.closed) {
            throw new ObjectUnsubscribedError();
        }
    };
    Subject.prototype.next = function (value) {
        var _this = this;
        errorContext(function () {
            var e_1, _a;
            _this._throwIfClosed();
            if (!_this.isStopped) {
                if (!_this.currentObservers) {
                    _this.currentObservers = Array.from(_this.observers);
                }
                try {
                    for (var _b = __values(_this.currentObservers), _c = _b.next(); !_c.done; _c = _b.next()) {
                        var observer = _c.value;
                        observer.next(value);
                    }
                }
                catch (e_1_1) { e_1 = { error: e_1_1 }; }
                finally {
                    try {
                        if (_c && !_c.done && (_a = _b.return)) _a.call(_b);
                    }
                    finally { if (e_1) throw e_1.error; }
                }
            }
        });
    };
    Subject.prototype.error = function (err) {
        var _this = this;
        errorContext(function () {
            _this._throwIfClosed();
            if (!_this.isStopped) {
                _this.hasError = _this.isStopped = true;
                _this.thrownError = err;
                var observers = _this.observers;
                while (observers.length) {
                    observers.shift().error(err);
                }
            }
        });
    };
    Subject.prototype.complete = function () {
        var _this = this;
        errorContext(function () {
            _this._throwIfClosed();
            if (!_this.isStopped) {
                _this.isStopped = true;
                var observers = _this.observers;
                while (observers.length) {
                    observers.shift().complete();
                }
            }
        });
    };
    Subject.prototype.unsubscribe = function () {
        this.isStopped = this.closed = true;
        this.observers = this.currentObservers = null;
    };
    Object.defineProperty(Subject.prototype, "observed", {
        get: function () {
            var _a;
            return ((_a = this.observers) === null || _a === void 0 ? void 0 : _a.length) > 0;
        },
        enumerable: false,
        configurable: true
    });
    Subject.prototype._trySubscribe = function (subscriber) {
        this._throwIfClosed();
        return _super.prototype._trySubscribe.call(this, subscriber);
    };
    Subject.prototype._subscribe = function (subscriber) {
        this._throwIfClosed();
        this._checkFinalizedStatuses(subscriber);
        return this._innerSubscribe(subscriber);
    };
    Subject.prototype._innerSubscribe = function (subscriber) {
        var _this = this;
        var _a = this, hasError = _a.hasError, isStopped = _a.isStopped, observers = _a.observers;
        if (hasError || isStopped) {
            return EMPTY_SUBSCRIPTION;
        }
        this.currentObservers = null;
        observers.push(subscriber);
        return new Subscription(function () {
            _this.currentObservers = null;
            arrRemove(observers, subscriber);
        });
    };
    Subject.prototype._checkFinalizedStatuses = function (subscriber) {
        var _a = this, hasError = _a.hasError, thrownError = _a.thrownError, isStopped = _a.isStopped;
        if (hasError) {
            subscriber.error(thrownError);
        }
        else if (isStopped) {
            subscriber.complete();
        }
    };
    Subject.prototype.asObservable = function () {
        var observable = new Observable();
        observable.source = this;
        return observable;
    };
    Subject.create = function (destination, source) {
        return new AnonymousSubject(destination, source);
    };
    return Subject;
}(Observable));
var AnonymousSubject = (function (_super) {
    __extends(AnonymousSubject, _super);
    function AnonymousSubject(destination, source) {
        var _this = _super.call(this) || this;
        _this.destination = destination;
        _this.source = source;
        return _this;
    }
    AnonymousSubject.prototype.next = function (value) {
        var _a, _b;
        (_b = (_a = this.destination) === null || _a === void 0 ? void 0 : _a.next) === null || _b === void 0 ? void 0 : _b.call(_a, value);
    };
    AnonymousSubject.prototype.error = function (err) {
        var _a, _b;
        (_b = (_a = this.destination) === null || _a === void 0 ? void 0 : _a.error) === null || _b === void 0 ? void 0 : _b.call(_a, err);
    };
    AnonymousSubject.prototype.complete = function () {
        var _a, _b;
        (_b = (_a = this.destination) === null || _a === void 0 ? void 0 : _a.complete) === null || _b === void 0 ? void 0 : _b.call(_a);
    };
    AnonymousSubject.prototype._subscribe = function (subscriber) {
        var _a, _b;
        return (_b = (_a = this.source) === null || _a === void 0 ? void 0 : _a.subscribe(subscriber)) !== null && _b !== void 0 ? _b : EMPTY_SUBSCRIPTION;
    };
    return AnonymousSubject;
}(Subject));

var BehaviorSubject = (function (_super) {
    __extends(BehaviorSubject, _super);
    function BehaviorSubject(_value) {
        var _this = _super.call(this) || this;
        _this._value = _value;
        return _this;
    }
    Object.defineProperty(BehaviorSubject.prototype, "value", {
        get: function () {
            return this.getValue();
        },
        enumerable: false,
        configurable: true
    });
    BehaviorSubject.prototype._subscribe = function (subscriber) {
        var subscription = _super.prototype._subscribe.call(this, subscriber);
        !subscription.closed && subscriber.next(this._value);
        return subscription;
    };
    BehaviorSubject.prototype.getValue = function () {
        var _a = this, hasError = _a.hasError, thrownError = _a.thrownError, _value = _a._value;
        if (hasError) {
            throw thrownError;
        }
        this._throwIfClosed();
        return _value;
    };
    BehaviorSubject.prototype.next = function (value) {
        _super.prototype.next.call(this, (this._value = value));
    };
    return BehaviorSubject;
}(Subject));

var dateTimestampProvider = {
    now: function () {
        return (dateTimestampProvider.delegate || Date).now();
    },
    delegate: undefined,
};

var ReplaySubject = (function (_super) {
    __extends(ReplaySubject, _super);
    function ReplaySubject(_bufferSize, _windowTime, _timestampProvider) {
        if (_bufferSize === void 0) { _bufferSize = Infinity; }
        if (_windowTime === void 0) { _windowTime = Infinity; }
        if (_timestampProvider === void 0) { _timestampProvider = dateTimestampProvider; }
        var _this = _super.call(this) || this;
        _this._bufferSize = _bufferSize;
        _this._windowTime = _windowTime;
        _this._timestampProvider = _timestampProvider;
        _this._buffer = [];
        _this._infiniteTimeWindow = true;
        _this._infiniteTimeWindow = _windowTime === Infinity;
        _this._bufferSize = Math.max(1, _bufferSize);
        _this._windowTime = Math.max(1, _windowTime);
        return _this;
    }
    ReplaySubject.prototype.next = function (value) {
        var _a = this, isStopped = _a.isStopped, _buffer = _a._buffer, _infiniteTimeWindow = _a._infiniteTimeWindow, _timestampProvider = _a._timestampProvider, _windowTime = _a._windowTime;
        if (!isStopped) {
            _buffer.push(value);
            !_infiniteTimeWindow && _buffer.push(_timestampProvider.now() + _windowTime);
        }
        this._trimBuffer();
        _super.prototype.next.call(this, value);
    };
    ReplaySubject.prototype._subscribe = function (subscriber) {
        this._throwIfClosed();
        this._trimBuffer();
        var subscription = this._innerSubscribe(subscriber);
        var _a = this, _infiniteTimeWindow = _a._infiniteTimeWindow, _buffer = _a._buffer;
        var copy = _buffer.slice();
        for (var i = 0; i < copy.length && !subscriber.closed; i += _infiniteTimeWindow ? 1 : 2) {
            subscriber.next(copy[i]);
        }
        this._checkFinalizedStatuses(subscriber);
        return subscription;
    };
    ReplaySubject.prototype._trimBuffer = function () {
        var _a = this, _bufferSize = _a._bufferSize, _timestampProvider = _a._timestampProvider, _buffer = _a._buffer, _infiniteTimeWindow = _a._infiniteTimeWindow;
        var adjustedBufferSize = (_infiniteTimeWindow ? 1 : 2) * _bufferSize;
        _bufferSize < Infinity && adjustedBufferSize < _buffer.length && _buffer.splice(0, _buffer.length - adjustedBufferSize);
        if (!_infiniteTimeWindow) {
            var now = _timestampProvider.now();
            var last = 0;
            for (var i = 1; i < _buffer.length && _buffer[i] <= now; i += 2) {
                last = i;
            }
            last && _buffer.splice(0, last + 1);
        }
    };
    return ReplaySubject;
}(Subject));

var AsyncSubject = (function (_super) {
    __extends(AsyncSubject, _super);
    function AsyncSubject() {
        var _this = _super !== null && _super.apply(this, arguments) || this;
        _this._value = null;
        _this._hasValue = false;
        _this._isComplete = false;
        return _this;
    }
    AsyncSubject.prototype._checkFinalizedStatuses = function (subscriber) {
        var _a = this, hasError = _a.hasError, _hasValue = _a._hasValue, _value = _a._value, thrownError = _a.thrownError, isStopped = _a.isStopped, _isComplete = _a._isComplete;
        if (hasError) {
            subscriber.error(thrownError);
        }
        else if (isStopped || _isComplete) {
            _hasValue && subscriber.next(_value);
            subscriber.complete();
        }
    };
    AsyncSubject.prototype.next = function (value) {
        if (!this.isStopped) {
            this._value = value;
            this._hasValue = true;
        }
    };
    AsyncSubject.prototype.complete = function () {
        var _a = this, _hasValue = _a._hasValue, _value = _a._value, _isComplete = _a._isComplete;
        if (!_isComplete) {
            this._isComplete = true;
            _hasValue && _super.prototype.next.call(this, _value);
            _super.prototype.complete.call(this);
        }
    };
    return AsyncSubject;
}(Subject));

var Action = (function (_super) {
    __extends(Action, _super);
    function Action(scheduler, work) {
        return _super.call(this) || this;
    }
    Action.prototype.schedule = function (state, delay) {
        return this;
    };
    return Action;
}(Subscription));

var intervalProvider = {
    setInterval: function (handler, timeout) {
        var args = [];
        for (var _i = 2; _i < arguments.length; _i++) {
            args[_i - 2] = arguments[_i];
        }
        return setInterval.apply(void 0, __spreadArray([handler, timeout], __read(args)));
    },
    clearInterval: function (handle) {
        return (clearInterval)(handle);
    },
    delegate: undefined,
};

var AsyncAction = (function (_super) {
    __extends(AsyncAction, _super);
    function AsyncAction(scheduler, work) {
        var _this = _super.call(this, scheduler, work) || this;
        _this.scheduler = scheduler;
        _this.work = work;
        _this.pending = false;
        return _this;
    }
    AsyncAction.prototype.schedule = function (state, delay) {
        var _a;
        if (delay === void 0) { delay = 0; }
        if (this.closed) {
            return this;
        }
        this.state = state;
        var id = this.id;
        var scheduler = this.scheduler;
        if (id != null) {
            this.id = this.recycleAsyncId(scheduler, id, delay);
        }
        this.pending = true;
        this.delay = delay;
        this.id = (_a = this.id) !== null && _a !== void 0 ? _a : this.requestAsyncId(scheduler, this.id, delay);
        return this;
    };
    AsyncAction.prototype.requestAsyncId = function (scheduler, _id, delay) {
        if (delay === void 0) { delay = 0; }
        return intervalProvider.setInterval(scheduler.flush.bind(scheduler, this), delay);
    };
    AsyncAction.prototype.recycleAsyncId = function (_scheduler, id, delay) {
        if (delay === void 0) { delay = 0; }
        if (delay != null && this.delay === delay && this.pending === false) {
            return id;
        }
        if (id != null) {
            intervalProvider.clearInterval(id);
        }
        return undefined;
    };
    AsyncAction.prototype.execute = function (state, delay) {
        if (this.closed) {
            return new Error('executing a cancelled action');
        }
        this.pending = false;
        var error = this._execute(state, delay);
        if (error) {
            return error;
        }
        else if (this.pending === false && this.id != null) {
            this.id = this.recycleAsyncId(this.scheduler, this.id, null);
        }
    };
    AsyncAction.prototype._execute = function (state, _delay) {
        var errored = false;
        var errorValue;
        try {
            this.work(state);
        }
        catch (e) {
            errored = true;
            errorValue = e ? e : new Error('Scheduled action threw falsy error');
        }
        if (errored) {
            this.unsubscribe();
            return errorValue;
        }
    };
    AsyncAction.prototype.unsubscribe = function () {
        if (!this.closed) {
            var _a = this, id = _a.id, scheduler = _a.scheduler;
            var actions = scheduler.actions;
            this.work = this.state = this.scheduler = null;
            this.pending = false;
            arrRemove(actions, this);
            if (id != null) {
                this.id = this.recycleAsyncId(scheduler, id, null);
            }
            this.delay = null;
            _super.prototype.unsubscribe.call(this);
        }
    };
    return AsyncAction;
}(Action));

var nextHandle = 1;
var resolved;
var activeHandles = {};
function findAndClearHandle(handle) {
    if (handle in activeHandles) {
        delete activeHandles[handle];
        return true;
    }
    return false;
}
var Immediate = {
    setImmediate: function (cb) {
        var handle = nextHandle++;
        activeHandles[handle] = true;
        if (!resolved) {
            resolved = Promise.resolve();
        }
        resolved.then(function () { return findAndClearHandle(handle) && cb(); });
        return handle;
    },
    clearImmediate: function (handle) {
        findAndClearHandle(handle);
    },
};

var setImmediate = Immediate.setImmediate, clearImmediate = Immediate.clearImmediate;
var immediateProvider = {
    setImmediate: function () {
        var args = [];
        for (var _i = 0; _i < arguments.length; _i++) {
            args[_i] = arguments[_i];
        }
        return (setImmediate).apply(void 0, __spreadArray([], __read(args)));
    },
    clearImmediate: function (handle) {
        return (clearImmediate)(handle);
    },
    delegate: undefined,
};

var AsapAction = (function (_super) {
    __extends(AsapAction, _super);
    function AsapAction(scheduler, work) {
        var _this = _super.call(this, scheduler, work) || this;
        _this.scheduler = scheduler;
        _this.work = work;
        return _this;
    }
    AsapAction.prototype.requestAsyncId = function (scheduler, id, delay) {
        if (delay === void 0) { delay = 0; }
        if (delay !== null && delay > 0) {
            return _super.prototype.requestAsyncId.call(this, scheduler, id, delay);
        }
        scheduler.actions.push(this);
        return scheduler._scheduled || (scheduler._scheduled = immediateProvider.setImmediate(scheduler.flush.bind(scheduler, undefined)));
    };
    AsapAction.prototype.recycleAsyncId = function (scheduler, id, delay) {
        var _a;
        if (delay === void 0) { delay = 0; }
        if (delay != null ? delay > 0 : this.delay > 0) {
            return _super.prototype.recycleAsyncId.call(this, scheduler, id, delay);
        }
        var actions = scheduler.actions;
        if (id != null && ((_a = actions[actions.length - 1]) === null || _a === void 0 ? void 0 : _a.id) !== id) {
            immediateProvider.clearImmediate(id);
            if (scheduler._scheduled === id) {
                scheduler._scheduled = undefined;
            }
        }
        return undefined;
    };
    return AsapAction;
}(AsyncAction));

var Scheduler = (function () {
    function Scheduler(schedulerActionCtor, now) {
        if (now === void 0) { now = Scheduler.now; }
        this.schedulerActionCtor = schedulerActionCtor;
        this.now = now;
    }
    Scheduler.prototype.schedule = function (work, delay, state) {
        if (delay === void 0) { delay = 0; }
        return new this.schedulerActionCtor(this, work).schedule(state, delay);
    };
    Scheduler.now = dateTimestampProvider.now;
    return Scheduler;
}());

var AsyncScheduler = (function (_super) {
    __extends(AsyncScheduler, _super);
    function AsyncScheduler(SchedulerAction, now) {
        if (now === void 0) { now = Scheduler.now; }
        var _this = _super.call(this, SchedulerAction, now) || this;
        _this.actions = [];
        _this._active = false;
        return _this;
    }
    AsyncScheduler.prototype.flush = function (action) {
        var actions = this.actions;
        if (this._active) {
            actions.push(action);
            return;
        }
        var error;
        this._active = true;
        do {
            if ((error = action.execute(action.state, action.delay))) {
                break;
            }
        } while ((action = actions.shift()));
        this._active = false;
        if (error) {
            while ((action = actions.shift())) {
                action.unsubscribe();
            }
            throw error;
        }
    };
    return AsyncScheduler;
}(Scheduler));

var AsapScheduler = (function (_super) {
    __extends(AsapScheduler, _super);
    function AsapScheduler() {
        return _super !== null && _super.apply(this, arguments) || this;
    }
    AsapScheduler.prototype.flush = function (action) {
        this._active = true;
        var flushId = this._scheduled;
        this._scheduled = undefined;
        var actions = this.actions;
        var error;
        action = action || actions.shift();
        do {
            if ((error = action.execute(action.state, action.delay))) {
                break;
            }
        } while ((action = actions[0]) && action.id === flushId && actions.shift());
        this._active = false;
        if (error) {
            while ((action = actions[0]) && action.id === flushId && actions.shift()) {
                action.unsubscribe();
            }
            throw error;
        }
    };
    return AsapScheduler;
}(AsyncScheduler));

var asapScheduler = new AsapScheduler(AsapAction);
var asap = asapScheduler;

var asyncScheduler = new AsyncScheduler(AsyncAction);
var async = asyncScheduler;

var QueueAction = (function (_super) {
    __extends(QueueAction, _super);
    function QueueAction(scheduler, work) {
        var _this = _super.call(this, scheduler, work) || this;
        _this.scheduler = scheduler;
        _this.work = work;
        return _this;
    }
    QueueAction.prototype.schedule = function (state, delay) {
        if (delay === void 0) { delay = 0; }
        if (delay > 0) {
            return _super.prototype.schedule.call(this, state, delay);
        }
        this.delay = delay;
        this.state = state;
        this.scheduler.flush(this);
        return this;
    };
    QueueAction.prototype.execute = function (state, delay) {
        return delay > 0 || this.closed ? _super.prototype.execute.call(this, state, delay) : this._execute(state, delay);
    };
    QueueAction.prototype.requestAsyncId = function (scheduler, id, delay) {
        if (delay === void 0) { delay = 0; }
        if ((delay != null && delay > 0) || (delay == null && this.delay > 0)) {
            return _super.prototype.requestAsyncId.call(this, scheduler, id, delay);
        }
        scheduler.flush(this);
        return 0;
    };
    return QueueAction;
}(AsyncAction));

var QueueScheduler = (function (_super) {
    __extends(QueueScheduler, _super);
    function QueueScheduler() {
        return _super !== null && _super.apply(this, arguments) || this;
    }
    return QueueScheduler;
}(AsyncScheduler));

var queueScheduler = new QueueScheduler(QueueAction);
var queue = queueScheduler;

var AnimationFrameAction = (function (_super) {
    __extends(AnimationFrameAction, _super);
    function AnimationFrameAction(scheduler, work) {
        var _this = _super.call(this, scheduler, work) || this;
        _this.scheduler = scheduler;
        _this.work = work;
        return _this;
    }
    AnimationFrameAction.prototype.requestAsyncId = function (scheduler, id, delay) {
        if (delay === void 0) { delay = 0; }
        if (delay !== null && delay > 0) {
            return _super.prototype.requestAsyncId.call(this, scheduler, id, delay);
        }
        scheduler.actions.push(this);
        return scheduler._scheduled || (scheduler._scheduled = animationFrameProvider.requestAnimationFrame(function () { return scheduler.flush(undefined); }));
    };
    AnimationFrameAction.prototype.recycleAsyncId = function (scheduler, id, delay) {
        var _a;
        if (delay === void 0) { delay = 0; }
        if (delay != null ? delay > 0 : this.delay > 0) {
            return _super.prototype.recycleAsyncId.call(this, scheduler, id, delay);
        }
        var actions = scheduler.actions;
        if (id != null && id === scheduler._scheduled && ((_a = actions[actions.length - 1]) === null || _a === void 0 ? void 0 : _a.id) !== id) {
            animationFrameProvider.cancelAnimationFrame(id);
            scheduler._scheduled = undefined;
        }
        return undefined;
    };
    return AnimationFrameAction;
}(AsyncAction));

var AnimationFrameScheduler = (function (_super) {
    __extends(AnimationFrameScheduler, _super);
    function AnimationFrameScheduler() {
        return _super !== null && _super.apply(this, arguments) || this;
    }
    AnimationFrameScheduler.prototype.flush = function (action) {
        this._active = true;
        var flushId;
        if (action) {
            flushId = action.id;
        }
        else {
            flushId = this._scheduled;
            this._scheduled = undefined;
        }
        var actions = this.actions;
        var error;
        action = action || actions.shift();
        do {
            if ((error = action.execute(action.state, action.delay))) {
                break;
            }
        } while ((action = actions[0]) && action.id === flushId && actions.shift());
        this._active = false;
        if (error) {
            while ((action = actions[0]) && action.id === flushId && actions.shift()) {
                action.unsubscribe();
            }
            throw error;
        }
    };
    return AnimationFrameScheduler;
}(AsyncScheduler));

var animationFrameScheduler = new AnimationFrameScheduler(AnimationFrameAction);
var animationFrame = animationFrameScheduler;

var VirtualTimeScheduler = (function (_super) {
    __extends(VirtualTimeScheduler, _super);
    function VirtualTimeScheduler(schedulerActionCtor, maxFrames) {
        if (schedulerActionCtor === void 0) { schedulerActionCtor = VirtualAction; }
        if (maxFrames === void 0) { maxFrames = Infinity; }
        var _this = _super.call(this, schedulerActionCtor, function () { return _this.frame; }) || this;
        _this.maxFrames = maxFrames;
        _this.frame = 0;
        _this.index = -1;
        return _this;
    }
    VirtualTimeScheduler.prototype.flush = function () {
        var _a = this, actions = _a.actions, maxFrames = _a.maxFrames;
        var error;
        var action;
        while ((action = actions[0]) && action.delay <= maxFrames) {
            actions.shift();
            this.frame = action.delay;
            if ((error = action.execute(action.state, action.delay))) {
                break;
            }
        }
        if (error) {
            while ((action = actions.shift())) {
                action.unsubscribe();
            }
            throw error;
        }
    };
    VirtualTimeScheduler.frameTimeFactor = 10;
    return VirtualTimeScheduler;
}(AsyncScheduler));
var VirtualAction = (function (_super) {
    __extends(VirtualAction, _super);
    function VirtualAction(scheduler, work, index) {
        if (index === void 0) { index = (scheduler.index += 1); }
        var _this = _super.call(this, scheduler, work) || this;
        _this.scheduler = scheduler;
        _this.work = work;
        _this.index = index;
        _this.active = true;
        _this.index = scheduler.index = index;
        return _this;
    }
    VirtualAction.prototype.schedule = function (state, delay) {
        if (delay === void 0) { delay = 0; }
        if (Number.isFinite(delay)) {
            if (!this.id) {
                return _super.prototype.schedule.call(this, state, delay);
            }
            this.active = false;
            var action = new VirtualAction(this.scheduler, this.work);
            this.add(action);
            return action.schedule(state, delay);
        }
        else {
            return Subscription.EMPTY;
        }
    };
    VirtualAction.prototype.requestAsyncId = function (scheduler, id, delay) {
        if (delay === void 0) { delay = 0; }
        this.delay = scheduler.frame + delay;
        var actions = scheduler.actions;
        actions.push(this);
        actions.sort(VirtualAction.sortActions);
        return 1;
    };
    VirtualAction.prototype.recycleAsyncId = function (scheduler, id, delay) {
        return undefined;
    };
    VirtualAction.prototype._execute = function (state, delay) {
        if (this.active === true) {
            return _super.prototype._execute.call(this, state, delay);
        }
    };
    VirtualAction.sortActions = function (a, b) {
        if (a.delay === b.delay) {
            if (a.index === b.index) {
                return 0;
            }
            else if (a.index > b.index) {
                return 1;
            }
            else {
                return -1;
            }
        }
        else if (a.delay > b.delay) {
            return 1;
        }
        else {
            return -1;
        }
    };
    return VirtualAction;
}(AsyncAction));

var EMPTY = new Observable(function (subscriber) { return subscriber.complete(); });
function empty$1(scheduler) {
    return scheduler ? emptyScheduled(scheduler) : EMPTY;
}
function emptyScheduled(scheduler) {
    return new Observable(function (subscriber) { return scheduler.schedule(function () { return subscriber.complete(); }); });
}

function isScheduler(value) {
    return value && isFunction$1(value.schedule);
}

function last$1(arr) {
    return arr[arr.length - 1];
}
function popResultSelector(args) {
    return isFunction$1(last$1(args)) ? args.pop() : undefined;
}
function popScheduler(args) {
    return isScheduler(last$1(args)) ? args.pop() : undefined;
}
function popNumber(args, defaultValue) {
    return typeof last$1(args) === 'number' ? args.pop() : defaultValue;
}

var isArrayLike = (function (x) { return x && typeof x.length === 'number' && typeof x !== 'function'; });

function isPromise(value) {
    return isFunction$1(value === null || value === void 0 ? void 0 : value.then);
}

function isInteropObservable(input) {
    return isFunction$1(input[observable]);
}

function isAsyncIterable(obj) {
    return Symbol.asyncIterator && isFunction$1(obj === null || obj === void 0 ? void 0 : obj[Symbol.asyncIterator]);
}

function createInvalidObservableTypeError(input) {
    return new TypeError("You provided " + (input !== null && typeof input === 'object' ? 'an invalid object' : "'" + input + "'") + " where a stream was expected. You can provide an Observable, Promise, ReadableStream, Array, AsyncIterable, or Iterable.");
}

function getSymbolIterator() {
    if (typeof Symbol !== 'function' || !Symbol.iterator) {
        return '@@iterator';
    }
    return Symbol.iterator;
}
var iterator = getSymbolIterator();

function isIterable(input) {
    return isFunction$1(input === null || input === void 0 ? void 0 : input[iterator]);
}

function readableStreamLikeToAsyncGenerator(readableStream) {
    return __asyncGenerator(this, arguments, function readableStreamLikeToAsyncGenerator_1() {
        var reader, _a, value, done;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    reader = readableStream.getReader();
                    _b.label = 1;
                case 1:
                    _b.trys.push([1, , 9, 10]);
                    _b.label = 2;
                case 2:
                    return [4, __await(reader.read())];
                case 3:
                    _a = _b.sent(), value = _a.value, done = _a.done;
                    if (!done) return [3, 5];
                    return [4, __await(void 0)];
                case 4: return [2, _b.sent()];
                case 5: return [4, __await(value)];
                case 6: return [4, _b.sent()];
                case 7:
                    _b.sent();
                    return [3, 2];
                case 8: return [3, 10];
                case 9:
                    reader.releaseLock();
                    return [7];
                case 10: return [2];
            }
        });
    });
}
function isReadableStreamLike(obj) {
    return isFunction$1(obj === null || obj === void 0 ? void 0 : obj.getReader);
}

function innerFrom(input) {
    if (input instanceof Observable) {
        return input;
    }
    if (input != null) {
        if (isInteropObservable(input)) {
            return fromInteropObservable(input);
        }
        if (isArrayLike(input)) {
            return fromArrayLike(input);
        }
        if (isPromise(input)) {
            return fromPromise(input);
        }
        if (isAsyncIterable(input)) {
            return fromAsyncIterable(input);
        }
        if (isIterable(input)) {
            return fromIterable(input);
        }
        if (isReadableStreamLike(input)) {
            return fromReadableStreamLike(input);
        }
    }
    throw createInvalidObservableTypeError(input);
}
function fromInteropObservable(obj) {
    return new Observable(function (subscriber) {
        var obs = obj[observable]();
        if (isFunction$1(obs.subscribe)) {
            return obs.subscribe(subscriber);
        }
        throw new TypeError('Provided object does not correctly implement Symbol.observable');
    });
}
function fromArrayLike(array) {
    return new Observable(function (subscriber) {
        for (var i = 0; i < array.length && !subscriber.closed; i++) {
            subscriber.next(array[i]);
        }
        subscriber.complete();
    });
}
function fromPromise(promise) {
    return new Observable(function (subscriber) {
        promise
            .then(function (value) {
            if (!subscriber.closed) {
                subscriber.next(value);
                subscriber.complete();
            }
        }, function (err) { return subscriber.error(err); })
            .then(null, reportUnhandledError);
    });
}
function fromIterable(iterable) {
    return new Observable(function (subscriber) {
        var e_1, _a;
        try {
            for (var iterable_1 = __values(iterable), iterable_1_1 = iterable_1.next(); !iterable_1_1.done; iterable_1_1 = iterable_1.next()) {
                var value = iterable_1_1.value;
                subscriber.next(value);
                if (subscriber.closed) {
                    return;
                }
            }
        }
        catch (e_1_1) { e_1 = { error: e_1_1 }; }
        finally {
            try {
                if (iterable_1_1 && !iterable_1_1.done && (_a = iterable_1.return)) _a.call(iterable_1);
            }
            finally { if (e_1) throw e_1.error; }
        }
        subscriber.complete();
    });
}
function fromAsyncIterable(asyncIterable) {
    return new Observable(function (subscriber) {
        process$1(asyncIterable, subscriber).catch(function (err) { return subscriber.error(err); });
    });
}
function fromReadableStreamLike(readableStream) {
    return fromAsyncIterable(readableStreamLikeToAsyncGenerator(readableStream));
}
function process$1(asyncIterable, subscriber) {
    var asyncIterable_1, asyncIterable_1_1;
    var e_2, _a;
    return __awaiter(this, void 0, void 0, function () {
        var value, e_2_1;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    _b.trys.push([0, 5, 6, 11]);
                    asyncIterable_1 = __asyncValues(asyncIterable);
                    _b.label = 1;
                case 1: return [4, asyncIterable_1.next()];
                case 2:
                    if (!(asyncIterable_1_1 = _b.sent(), !asyncIterable_1_1.done)) return [3, 4];
                    value = asyncIterable_1_1.value;
                    subscriber.next(value);
                    if (subscriber.closed) {
                        return [2];
                    }
                    _b.label = 3;
                case 3: return [3, 1];
                case 4: return [3, 11];
                case 5:
                    e_2_1 = _b.sent();
                    e_2 = { error: e_2_1 };
                    return [3, 11];
                case 6:
                    _b.trys.push([6, , 9, 10]);
                    if (!(asyncIterable_1_1 && !asyncIterable_1_1.done && (_a = asyncIterable_1.return))) return [3, 8];
                    return [4, _a.call(asyncIterable_1)];
                case 7:
                    _b.sent();
                    _b.label = 8;
                case 8: return [3, 10];
                case 9:
                    if (e_2) throw e_2.error;
                    return [7];
                case 10: return [7];
                case 11:
                    subscriber.complete();
                    return [2];
            }
        });
    });
}

function executeSchedule(parentSubscription, scheduler, work, delay, repeat) {
    if (delay === void 0) { delay = 0; }
    if (repeat === void 0) { repeat = false; }
    var scheduleSubscription = scheduler.schedule(function () {
        work();
        if (repeat) {
            parentSubscription.add(this.schedule(null, delay));
        }
        else {
            this.unsubscribe();
        }
    }, delay);
    parentSubscription.add(scheduleSubscription);
    if (!repeat) {
        return scheduleSubscription;
    }
}

function observeOn(scheduler, delay) {
    if (delay === void 0) { delay = 0; }
    return operate(function (source, subscriber) {
        source.subscribe(createOperatorSubscriber(subscriber, function (value) { return executeSchedule(subscriber, scheduler, function () { return subscriber.next(value); }, delay); }, function () { return executeSchedule(subscriber, scheduler, function () { return subscriber.complete(); }, delay); }, function (err) { return executeSchedule(subscriber, scheduler, function () { return subscriber.error(err); }, delay); }));
    });
}

function subscribeOn(scheduler, delay) {
    if (delay === void 0) { delay = 0; }
    return operate(function (source, subscriber) {
        subscriber.add(scheduler.schedule(function () { return source.subscribe(subscriber); }, delay));
    });
}

function scheduleObservable(input, scheduler) {
    return innerFrom(input).pipe(subscribeOn(scheduler), observeOn(scheduler));
}

function schedulePromise(input, scheduler) {
    return innerFrom(input).pipe(subscribeOn(scheduler), observeOn(scheduler));
}

function scheduleArray(input, scheduler) {
    return new Observable(function (subscriber) {
        var i = 0;
        return scheduler.schedule(function () {
            if (i === input.length) {
                subscriber.complete();
            }
            else {
                subscriber.next(input[i++]);
                if (!subscriber.closed) {
                    this.schedule();
                }
            }
        });
    });
}

function scheduleIterable(input, scheduler) {
    return new Observable(function (subscriber) {
        var iterator$1;
        executeSchedule(subscriber, scheduler, function () {
            iterator$1 = input[iterator]();
            executeSchedule(subscriber, scheduler, function () {
                var _a;
                var value;
                var done;
                try {
                    (_a = iterator$1.next(), value = _a.value, done = _a.done);
                }
                catch (err) {
                    subscriber.error(err);
                    return;
                }
                if (done) {
                    subscriber.complete();
                }
                else {
                    subscriber.next(value);
                }
            }, 0, true);
        });
        return function () { return isFunction$1(iterator$1 === null || iterator$1 === void 0 ? void 0 : iterator$1.return) && iterator$1.return(); };
    });
}

function scheduleAsyncIterable(input, scheduler) {
    if (!input) {
        throw new Error('Iterable cannot be null');
    }
    return new Observable(function (subscriber) {
        executeSchedule(subscriber, scheduler, function () {
            var iterator = input[Symbol.asyncIterator]();
            executeSchedule(subscriber, scheduler, function () {
                iterator.next().then(function (result) {
                    if (result.done) {
                        subscriber.complete();
                    }
                    else {
                        subscriber.next(result.value);
                    }
                });
            }, 0, true);
        });
    });
}

function scheduleReadableStreamLike(input, scheduler) {
    return scheduleAsyncIterable(readableStreamLikeToAsyncGenerator(input), scheduler);
}

function scheduled(input, scheduler) {
    if (input != null) {
        if (isInteropObservable(input)) {
            return scheduleObservable(input, scheduler);
        }
        if (isArrayLike(input)) {
            return scheduleArray(input, scheduler);
        }
        if (isPromise(input)) {
            return schedulePromise(input, scheduler);
        }
        if (isAsyncIterable(input)) {
            return scheduleAsyncIterable(input, scheduler);
        }
        if (isIterable(input)) {
            return scheduleIterable(input, scheduler);
        }
        if (isReadableStreamLike(input)) {
            return scheduleReadableStreamLike(input, scheduler);
        }
    }
    throw createInvalidObservableTypeError(input);
}

function from(input, scheduler) {
    return scheduler ? scheduled(input, scheduler) : innerFrom(input);
}

function of() {
    var args = [];
    for (var _i = 0; _i < arguments.length; _i++) {
        args[_i] = arguments[_i];
    }
    var scheduler = popScheduler(args);
    return from(args, scheduler);
}

function throwError(errorOrErrorFactory, scheduler) {
    var errorFactory = isFunction$1(errorOrErrorFactory) ? errorOrErrorFactory : function () { return errorOrErrorFactory; };
    var init = function (subscriber) { return subscriber.error(errorFactory()); };
    return new Observable(scheduler ? function (subscriber) { return scheduler.schedule(init, 0, subscriber); } : init);
}

var NotificationKind;
(function (NotificationKind) {
    NotificationKind["NEXT"] = "N";
    NotificationKind["ERROR"] = "E";
    NotificationKind["COMPLETE"] = "C";
})(NotificationKind || (NotificationKind = {}));
var Notification = (function () {
    function Notification(kind, value, error) {
        this.kind = kind;
        this.value = value;
        this.error = error;
        this.hasValue = kind === 'N';
    }
    Notification.prototype.observe = function (observer) {
        return observeNotification(this, observer);
    };
    Notification.prototype.do = function (nextHandler, errorHandler, completeHandler) {
        var _a = this, kind = _a.kind, value = _a.value, error = _a.error;
        return kind === 'N' ? nextHandler === null || nextHandler === void 0 ? void 0 : nextHandler(value) : kind === 'E' ? errorHandler === null || errorHandler === void 0 ? void 0 : errorHandler(error) : completeHandler === null || completeHandler === void 0 ? void 0 : completeHandler();
    };
    Notification.prototype.accept = function (nextOrObserver, error, complete) {
        var _a;
        return isFunction$1((_a = nextOrObserver) === null || _a === void 0 ? void 0 : _a.next)
            ? this.observe(nextOrObserver)
            : this.do(nextOrObserver, error, complete);
    };
    Notification.prototype.toObservable = function () {
        var _a = this, kind = _a.kind, value = _a.value, error = _a.error;
        var result = kind === 'N'
            ?
                of(value)
            :
                kind === 'E'
                    ?
                        throwError(function () { return error; })
                    :
                        kind === 'C'
                            ?
                                EMPTY
                            :
                                0;
        if (!result) {
            throw new TypeError("Unexpected notification kind " + kind);
        }
        return result;
    };
    Notification.createNext = function (value) {
        return new Notification('N', value);
    };
    Notification.createError = function (err) {
        return new Notification('E', undefined, err);
    };
    Notification.createComplete = function () {
        return Notification.completeNotification;
    };
    Notification.completeNotification = new Notification('C');
    return Notification;
}());
function observeNotification(notification, observer) {
    var _a, _b, _c;
    var _d = notification, kind = _d.kind, value = _d.value, error = _d.error;
    if (typeof kind !== 'string') {
        throw new TypeError('Invalid notification, missing "kind"');
    }
    kind === 'N' ? (_a = observer.next) === null || _a === void 0 ? void 0 : _a.call(observer, value) : kind === 'E' ? (_b = observer.error) === null || _b === void 0 ? void 0 : _b.call(observer, error) : (_c = observer.complete) === null || _c === void 0 ? void 0 : _c.call(observer);
}

function isObservable(obj) {
    return !!obj && (obj instanceof Observable || (isFunction$1(obj.lift) && isFunction$1(obj.subscribe)));
}

var EmptyError = createErrorClass(function (_super) {
    return function EmptyErrorImpl() {
        _super(this);
        this.name = 'EmptyError';
        this.message = 'no elements in sequence';
    };
});

function lastValueFrom(source, config) {
    var hasConfig = typeof config === 'object';
    return new Promise(function (resolve, reject) {
        var _hasValue = false;
        var _value;
        source.subscribe({
            next: function (value) {
                _value = value;
                _hasValue = true;
            },
            error: reject,
            complete: function () {
                if (_hasValue) {
                    resolve(_value);
                }
                else if (hasConfig) {
                    resolve(config.defaultValue);
                }
                else {
                    reject(new EmptyError());
                }
            },
        });
    });
}

function firstValueFrom(source, config) {
    var hasConfig = typeof config === 'object';
    return new Promise(function (resolve, reject) {
        var subscriber = new SafeSubscriber({
            next: function (value) {
                resolve(value);
                subscriber.unsubscribe();
            },
            error: reject,
            complete: function () {
                if (hasConfig) {
                    resolve(config.defaultValue);
                }
                else {
                    reject(new EmptyError());
                }
            },
        });
        source.subscribe(subscriber);
    });
}

var ArgumentOutOfRangeError = createErrorClass(function (_super) {
    return function ArgumentOutOfRangeErrorImpl() {
        _super(this);
        this.name = 'ArgumentOutOfRangeError';
        this.message = 'argument out of range';
    };
});

var NotFoundError = createErrorClass(function (_super) {
    return function NotFoundErrorImpl(message) {
        _super(this);
        this.name = 'NotFoundError';
        this.message = message;
    };
});

var SequenceError = createErrorClass(function (_super) {
    return function SequenceErrorImpl(message) {
        _super(this);
        this.name = 'SequenceError';
        this.message = message;
    };
});

function isValidDate(value) {
    return value instanceof Date && !isNaN(value);
}

var TimeoutError = createErrorClass(function (_super) {
    return function TimeoutErrorImpl(info) {
        if (info === void 0) { info = null; }
        _super(this);
        this.message = 'Timeout has occurred';
        this.name = 'TimeoutError';
        this.info = info;
    };
});
function timeout(config, schedulerArg) {
    var _a = (isValidDate(config) ? { first: config } : typeof config === 'number' ? { each: config } : config), first = _a.first, each = _a.each, _b = _a.with, _with = _b === void 0 ? timeoutErrorFactory : _b, _c = _a.scheduler, scheduler = _c === void 0 ? schedulerArg !== null && schedulerArg !== void 0 ? schedulerArg : asyncScheduler : _c, _d = _a.meta, meta = _d === void 0 ? null : _d;
    if (first == null && each == null) {
        throw new TypeError('No timeout provided.');
    }
    return operate(function (source, subscriber) {
        var originalSourceSubscription;
        var timerSubscription;
        var lastValue = null;
        var seen = 0;
        var startTimer = function (delay) {
            timerSubscription = executeSchedule(subscriber, scheduler, function () {
                try {
                    originalSourceSubscription.unsubscribe();
                    innerFrom(_with({
                        meta: meta,
                        lastValue: lastValue,
                        seen: seen,
                    })).subscribe(subscriber);
                }
                catch (err) {
                    subscriber.error(err);
                }
            }, delay);
        };
        originalSourceSubscription = source.subscribe(createOperatorSubscriber(subscriber, function (value) {
            timerSubscription === null || timerSubscription === void 0 ? void 0 : timerSubscription.unsubscribe();
            seen++;
            subscriber.next((lastValue = value));
            each > 0 && startTimer(each);
        }, undefined, undefined, function () {
            if (!(timerSubscription === null || timerSubscription === void 0 ? void 0 : timerSubscription.closed)) {
                timerSubscription === null || timerSubscription === void 0 ? void 0 : timerSubscription.unsubscribe();
            }
            lastValue = null;
        }));
        !seen && startTimer(first != null ? (typeof first === 'number' ? first : +first - scheduler.now()) : each);
    });
}
function timeoutErrorFactory(info) {
    throw new TimeoutError(info);
}

function map$1(project, thisArg) {
    return operate(function (source, subscriber) {
        var index = 0;
        source.subscribe(createOperatorSubscriber(subscriber, function (value) {
            subscriber.next(project.call(thisArg, value, index++));
        }));
    });
}

var isArray$3 = Array.isArray;
function callOrApply(fn, args) {
    return isArray$3(args) ? fn.apply(void 0, __spreadArray([], __read(args))) : fn(args);
}
function mapOneOrManyArgs(fn) {
    return map$1(function (args) { return callOrApply(fn, args); });
}

function bindCallbackInternals(isNodeStyle, callbackFunc, resultSelector, scheduler) {
    if (resultSelector) {
        if (isScheduler(resultSelector)) {
            scheduler = resultSelector;
        }
        else {
            return function () {
                var args = [];
                for (var _i = 0; _i < arguments.length; _i++) {
                    args[_i] = arguments[_i];
                }
                return bindCallbackInternals(isNodeStyle, callbackFunc, scheduler)
                    .apply(this, args)
                    .pipe(mapOneOrManyArgs(resultSelector));
            };
        }
    }
    if (scheduler) {
        return function () {
            var args = [];
            for (var _i = 0; _i < arguments.length; _i++) {
                args[_i] = arguments[_i];
            }
            return bindCallbackInternals(isNodeStyle, callbackFunc)
                .apply(this, args)
                .pipe(subscribeOn(scheduler), observeOn(scheduler));
        };
    }
    return function () {
        var _this = this;
        var args = [];
        for (var _i = 0; _i < arguments.length; _i++) {
            args[_i] = arguments[_i];
        }
        var subject = new AsyncSubject();
        var uninitialized = true;
        return new Observable(function (subscriber) {
            var subs = subject.subscribe(subscriber);
            if (uninitialized) {
                uninitialized = false;
                var isAsync_1 = false;
                var isComplete_1 = false;
                callbackFunc.apply(_this, __spreadArray(__spreadArray([], __read(args)), [
                    function () {
                        var results = [];
                        for (var _i = 0; _i < arguments.length; _i++) {
                            results[_i] = arguments[_i];
                        }
                        if (isNodeStyle) {
                            var err = results.shift();
                            if (err != null) {
                                subject.error(err);
                                return;
                            }
                        }
                        subject.next(1 < results.length ? results : results[0]);
                        isComplete_1 = true;
                        if (isAsync_1) {
                            subject.complete();
                        }
                    },
                ]));
                if (isComplete_1) {
                    subject.complete();
                }
                isAsync_1 = true;
            }
            return subs;
        });
    };
}

function bindCallback(callbackFunc, resultSelector, scheduler) {
    return bindCallbackInternals(false, callbackFunc, resultSelector, scheduler);
}

function bindNodeCallback(callbackFunc, resultSelector, scheduler) {
    return bindCallbackInternals(true, callbackFunc, resultSelector, scheduler);
}

var isArray$2 = Array.isArray;
var getPrototypeOf$1 = Object.getPrototypeOf, objectProto = Object.prototype, getKeys = Object.keys;
function argsArgArrayOrObject(args) {
    if (args.length === 1) {
        var first_1 = args[0];
        if (isArray$2(first_1)) {
            return { args: first_1, keys: null };
        }
        if (isPOJO(first_1)) {
            var keys = getKeys(first_1);
            return {
                args: keys.map(function (key) { return first_1[key]; }),
                keys: keys,
            };
        }
    }
    return { args: args, keys: null };
}
function isPOJO(obj) {
    return obj && typeof obj === 'object' && getPrototypeOf$1(obj) === objectProto;
}

function createObject(keys, values) {
    return keys.reduce(function (result, key, i) { return ((result[key] = values[i]), result); }, {});
}

function combineLatest$1() {
    var args = [];
    for (var _i = 0; _i < arguments.length; _i++) {
        args[_i] = arguments[_i];
    }
    var scheduler = popScheduler(args);
    var resultSelector = popResultSelector(args);
    var _a = argsArgArrayOrObject(args), observables = _a.args, keys = _a.keys;
    if (observables.length === 0) {
        return from([], scheduler);
    }
    var result = new Observable(combineLatestInit(observables, scheduler, keys
        ?
            function (values) { return createObject(keys, values); }
        :
            identity));
    return resultSelector ? result.pipe(mapOneOrManyArgs(resultSelector)) : result;
}
function combineLatestInit(observables, scheduler, valueTransform) {
    if (valueTransform === void 0) { valueTransform = identity; }
    return function (subscriber) {
        maybeSchedule(scheduler, function () {
            var length = observables.length;
            var values = new Array(length);
            var active = length;
            var remainingFirstValues = length;
            var _loop_1 = function (i) {
                maybeSchedule(scheduler, function () {
                    var source = from(observables[i], scheduler);
                    var hasFirstValue = false;
                    source.subscribe(createOperatorSubscriber(subscriber, function (value) {
                        values[i] = value;
                        if (!hasFirstValue) {
                            hasFirstValue = true;
                            remainingFirstValues--;
                        }
                        if (!remainingFirstValues) {
                            subscriber.next(valueTransform(values.slice()));
                        }
                    }, function () {
                        if (!--active) {
                            subscriber.complete();
                        }
                    }));
                }, subscriber);
            };
            for (var i = 0; i < length; i++) {
                _loop_1(i);
            }
        }, subscriber);
    };
}
function maybeSchedule(scheduler, execute, subscription) {
    if (scheduler) {
        executeSchedule(subscription, scheduler, execute);
    }
    else {
        execute();
    }
}

function mergeInternals(source, subscriber, project, concurrent, onBeforeNext, expand, innerSubScheduler, additionalFinalizer) {
    var buffer = [];
    var active = 0;
    var index = 0;
    var isComplete = false;
    var checkComplete = function () {
        if (isComplete && !buffer.length && !active) {
            subscriber.complete();
        }
    };
    var outerNext = function (value) { return (active < concurrent ? doInnerSub(value) : buffer.push(value)); };
    var doInnerSub = function (value) {
        expand && subscriber.next(value);
        active++;
        var innerComplete = false;
        innerFrom(project(value, index++)).subscribe(createOperatorSubscriber(subscriber, function (innerValue) {
            onBeforeNext === null || onBeforeNext === void 0 ? void 0 : onBeforeNext(innerValue);
            if (expand) {
                outerNext(innerValue);
            }
            else {
                subscriber.next(innerValue);
            }
        }, function () {
            innerComplete = true;
        }, undefined, function () {
            if (innerComplete) {
                try {
                    active--;
                    var _loop_1 = function () {
                        var bufferedValue = buffer.shift();
                        if (innerSubScheduler) {
                            executeSchedule(subscriber, innerSubScheduler, function () { return doInnerSub(bufferedValue); });
                        }
                        else {
                            doInnerSub(bufferedValue);
                        }
                    };
                    while (buffer.length && active < concurrent) {
                        _loop_1();
                    }
                    checkComplete();
                }
                catch (err) {
                    subscriber.error(err);
                }
            }
        }));
    };
    source.subscribe(createOperatorSubscriber(subscriber, outerNext, function () {
        isComplete = true;
        checkComplete();
    }));
    return function () {
        additionalFinalizer === null || additionalFinalizer === void 0 ? void 0 : additionalFinalizer();
    };
}

function mergeMap(project, resultSelector, concurrent) {
    if (concurrent === void 0) { concurrent = Infinity; }
    if (isFunction$1(resultSelector)) {
        return mergeMap(function (a, i) { return map$1(function (b, ii) { return resultSelector(a, b, i, ii); })(innerFrom(project(a, i))); }, concurrent);
    }
    else if (typeof resultSelector === 'number') {
        concurrent = resultSelector;
    }
    return operate(function (source, subscriber) { return mergeInternals(source, subscriber, project, concurrent); });
}

function mergeAll(concurrent) {
    if (concurrent === void 0) { concurrent = Infinity; }
    return mergeMap(identity, concurrent);
}

function concatAll() {
    return mergeAll(1);
}

function concat$1() {
    var args = [];
    for (var _i = 0; _i < arguments.length; _i++) {
        args[_i] = arguments[_i];
    }
    return concatAll()(from(args, popScheduler(args)));
}

function defer(observableFactory) {
    return new Observable(function (subscriber) {
        innerFrom(observableFactory()).subscribe(subscriber);
    });
}

var DEFAULT_CONFIG$1 = {
    connector: function () { return new Subject(); },
    resetOnDisconnect: true,
};
function connectable(source, config) {
    if (config === void 0) { config = DEFAULT_CONFIG$1; }
    var connection = null;
    var connector = config.connector, _a = config.resetOnDisconnect, resetOnDisconnect = _a === void 0 ? true : _a;
    var subject = connector();
    var result = new Observable(function (subscriber) {
        return subject.subscribe(subscriber);
    });
    result.connect = function () {
        if (!connection || connection.closed) {
            connection = defer(function () { return source; }).subscribe(subject);
            if (resetOnDisconnect) {
                connection.add(function () { return (subject = connector()); });
            }
        }
        return connection;
    };
    return result;
}

function forkJoin() {
    var args = [];
    for (var _i = 0; _i < arguments.length; _i++) {
        args[_i] = arguments[_i];
    }
    var resultSelector = popResultSelector(args);
    var _a = argsArgArrayOrObject(args), sources = _a.args, keys = _a.keys;
    var result = new Observable(function (subscriber) {
        var length = sources.length;
        if (!length) {
            subscriber.complete();
            return;
        }
        var values = new Array(length);
        var remainingCompletions = length;
        var remainingEmissions = length;
        var _loop_1 = function (sourceIndex) {
            var hasValue = false;
            innerFrom(sources[sourceIndex]).subscribe(createOperatorSubscriber(subscriber, function (value) {
                if (!hasValue) {
                    hasValue = true;
                    remainingEmissions--;
                }
                values[sourceIndex] = value;
            }, function () { return remainingCompletions--; }, undefined, function () {
                if (!remainingCompletions || !hasValue) {
                    if (!remainingEmissions) {
                        subscriber.next(keys ? createObject(keys, values) : values);
                    }
                    subscriber.complete();
                }
            }));
        };
        for (var sourceIndex = 0; sourceIndex < length; sourceIndex++) {
            _loop_1(sourceIndex);
        }
    });
    return resultSelector ? result.pipe(mapOneOrManyArgs(resultSelector)) : result;
}

var nodeEventEmitterMethods = ['addListener', 'removeListener'];
var eventTargetMethods = ['addEventListener', 'removeEventListener'];
var jqueryMethods = ['on', 'off'];
function fromEvent(target, eventName, options, resultSelector) {
    if (isFunction$1(options)) {
        resultSelector = options;
        options = undefined;
    }
    if (resultSelector) {
        return fromEvent(target, eventName, options).pipe(mapOneOrManyArgs(resultSelector));
    }
    var _a = __read(isEventTarget(target)
        ? eventTargetMethods.map(function (methodName) { return function (handler) { return target[methodName](eventName, handler, options); }; })
        :
            isNodeStyleEventEmitter(target)
                ? nodeEventEmitterMethods.map(toCommonHandlerRegistry(target, eventName))
                : isJQueryStyleEventEmitter(target)
                    ? jqueryMethods.map(toCommonHandlerRegistry(target, eventName))
                    : [], 2), add = _a[0], remove = _a[1];
    if (!add) {
        if (isArrayLike(target)) {
            return mergeMap(function (subTarget) { return fromEvent(subTarget, eventName, options); })(innerFrom(target));
        }
    }
    if (!add) {
        throw new TypeError('Invalid event target');
    }
    return new Observable(function (subscriber) {
        var handler = function () {
            var args = [];
            for (var _i = 0; _i < arguments.length; _i++) {
                args[_i] = arguments[_i];
            }
            return subscriber.next(1 < args.length ? args : args[0]);
        };
        add(handler);
        return function () { return remove(handler); };
    });
}
function toCommonHandlerRegistry(target, eventName) {
    return function (methodName) { return function (handler) { return target[methodName](eventName, handler); }; };
}
function isNodeStyleEventEmitter(target) {
    return isFunction$1(target.addListener) && isFunction$1(target.removeListener);
}
function isJQueryStyleEventEmitter(target) {
    return isFunction$1(target.on) && isFunction$1(target.off);
}
function isEventTarget(target) {
    return isFunction$1(target.addEventListener) && isFunction$1(target.removeEventListener);
}

function fromEventPattern(addHandler, removeHandler, resultSelector) {
    if (resultSelector) {
        return fromEventPattern(addHandler, removeHandler).pipe(mapOneOrManyArgs(resultSelector));
    }
    return new Observable(function (subscriber) {
        var handler = function () {
            var e = [];
            for (var _i = 0; _i < arguments.length; _i++) {
                e[_i] = arguments[_i];
            }
            return subscriber.next(e.length === 1 ? e[0] : e);
        };
        var retValue = addHandler(handler);
        return isFunction$1(removeHandler) ? function () { return removeHandler(handler, retValue); } : undefined;
    });
}

function generate(initialStateOrOptions, condition, iterate, resultSelectorOrScheduler, scheduler) {
    var _a, _b;
    var resultSelector;
    var initialState;
    if (arguments.length === 1) {
        (_a = initialStateOrOptions, initialState = _a.initialState, condition = _a.condition, iterate = _a.iterate, _b = _a.resultSelector, resultSelector = _b === void 0 ? identity : _b, scheduler = _a.scheduler);
    }
    else {
        initialState = initialStateOrOptions;
        if (!resultSelectorOrScheduler || isScheduler(resultSelectorOrScheduler)) {
            resultSelector = identity;
            scheduler = resultSelectorOrScheduler;
        }
        else {
            resultSelector = resultSelectorOrScheduler;
        }
    }
    function gen() {
        var state;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    state = initialState;
                    _a.label = 1;
                case 1:
                    if (!(!condition || condition(state))) return [3, 4];
                    return [4, resultSelector(state)];
                case 2:
                    _a.sent();
                    _a.label = 3;
                case 3:
                    state = iterate(state);
                    return [3, 1];
                case 4: return [2];
            }
        });
    }
    return defer((scheduler
        ?
            function () { return scheduleIterable(gen(), scheduler); }
        :
            gen));
}

function iif(condition, trueResult, falseResult) {
    return defer(function () { return (condition() ? trueResult : falseResult); });
}

function timer(dueTime, intervalOrScheduler, scheduler) {
    if (dueTime === void 0) { dueTime = 0; }
    if (scheduler === void 0) { scheduler = async; }
    var intervalDuration = -1;
    if (intervalOrScheduler != null) {
        if (isScheduler(intervalOrScheduler)) {
            scheduler = intervalOrScheduler;
        }
        else {
            intervalDuration = intervalOrScheduler;
        }
    }
    return new Observable(function (subscriber) {
        var due = isValidDate(dueTime) ? +dueTime - scheduler.now() : dueTime;
        if (due < 0) {
            due = 0;
        }
        var n = 0;
        return scheduler.schedule(function () {
            if (!subscriber.closed) {
                subscriber.next(n++);
                if (0 <= intervalDuration) {
                    this.schedule(undefined, intervalDuration);
                }
                else {
                    subscriber.complete();
                }
            }
        }, due);
    });
}

function interval(period, scheduler) {
    if (period === void 0) { period = 0; }
    if (scheduler === void 0) { scheduler = asyncScheduler; }
    if (period < 0) {
        period = 0;
    }
    return timer(period, period, scheduler);
}

function merge$1() {
    var args = [];
    for (var _i = 0; _i < arguments.length; _i++) {
        args[_i] = arguments[_i];
    }
    var scheduler = popScheduler(args);
    var concurrent = popNumber(args, Infinity);
    var sources = args;
    return !sources.length
        ?
            EMPTY
        : sources.length === 1
            ?
                innerFrom(sources[0])
            :
                mergeAll(concurrent)(from(sources, scheduler));
}

var NEVER = new Observable(noop);
function never$1() {
    return NEVER;
}

var isArray$1 = Array.isArray;
function argsOrArgArray(args) {
    return args.length === 1 && isArray$1(args[0]) ? args[0] : args;
}

function onErrorResumeNext() {
    var sources = [];
    for (var _i = 0; _i < arguments.length; _i++) {
        sources[_i] = arguments[_i];
    }
    var nextSources = argsOrArgArray(sources);
    return new Observable(function (subscriber) {
        var sourceIndex = 0;
        var subscribeNext = function () {
            if (sourceIndex < nextSources.length) {
                var nextSource = void 0;
                try {
                    nextSource = innerFrom(nextSources[sourceIndex++]);
                }
                catch (err) {
                    subscribeNext();
                    return;
                }
                var innerSubscriber = new OperatorSubscriber(subscriber, undefined, noop, noop);
                nextSource.subscribe(innerSubscriber);
                innerSubscriber.add(subscribeNext);
            }
            else {
                subscriber.complete();
            }
        };
        subscribeNext();
    });
}

function pairs(obj, scheduler) {
    return from(Object.entries(obj), scheduler);
}

function not(pred, thisArg) {
    return function (value, index) { return !pred.call(thisArg, value, index); };
}

function filter(predicate, thisArg) {
    return operate(function (source, subscriber) {
        var index = 0;
        source.subscribe(createOperatorSubscriber(subscriber, function (value) { return predicate.call(thisArg, value, index++) && subscriber.next(value); }));
    });
}

function partition(source, predicate, thisArg) {
    return [filter(predicate, thisArg)(innerFrom(source)), filter(not(predicate, thisArg))(innerFrom(source))];
}

function race() {
    var sources = [];
    for (var _i = 0; _i < arguments.length; _i++) {
        sources[_i] = arguments[_i];
    }
    sources = argsOrArgArray(sources);
    return sources.length === 1 ? innerFrom(sources[0]) : new Observable(raceInit(sources));
}
function raceInit(sources) {
    return function (subscriber) {
        var subscriptions = [];
        var _loop_1 = function (i) {
            subscriptions.push(innerFrom(sources[i]).subscribe(createOperatorSubscriber(subscriber, function (value) {
                if (subscriptions) {
                    for (var s = 0; s < subscriptions.length; s++) {
                        s !== i && subscriptions[s].unsubscribe();
                    }
                    subscriptions = null;
                }
                subscriber.next(value);
            })));
        };
        for (var i = 0; subscriptions && !subscriber.closed && i < sources.length; i++) {
            _loop_1(i);
        }
    };
}

function range(start, count, scheduler) {
    if (count == null) {
        count = start;
        start = 0;
    }
    if (count <= 0) {
        return EMPTY;
    }
    var end = count + start;
    return new Observable(scheduler
        ?
            function (subscriber) {
                var n = start;
                return scheduler.schedule(function () {
                    if (n < end) {
                        subscriber.next(n++);
                        this.schedule();
                    }
                    else {
                        subscriber.complete();
                    }
                });
            }
        :
            function (subscriber) {
                var n = start;
                while (n < end && !subscriber.closed) {
                    subscriber.next(n++);
                }
                subscriber.complete();
            });
}

function using(resourceFactory, observableFactory) {
    return new Observable(function (subscriber) {
        var resource = resourceFactory();
        var result = observableFactory(resource);
        var source = result ? innerFrom(result) : EMPTY;
        source.subscribe(subscriber);
        return function () {
            if (resource) {
                resource.unsubscribe();
            }
        };
    });
}

function zip$1() {
    var args = [];
    for (var _i = 0; _i < arguments.length; _i++) {
        args[_i] = arguments[_i];
    }
    var resultSelector = popResultSelector(args);
    var sources = argsOrArgArray(args);
    return sources.length
        ? new Observable(function (subscriber) {
            var buffers = sources.map(function () { return []; });
            var completed = sources.map(function () { return false; });
            subscriber.add(function () {
                buffers = completed = null;
            });
            var _loop_1 = function (sourceIndex) {
                innerFrom(sources[sourceIndex]).subscribe(createOperatorSubscriber(subscriber, function (value) {
                    buffers[sourceIndex].push(value);
                    if (buffers.every(function (buffer) { return buffer.length; })) {
                        var result = buffers.map(function (buffer) { return buffer.shift(); });
                        subscriber.next(resultSelector ? resultSelector.apply(void 0, __spreadArray([], __read(result))) : result);
                        if (buffers.some(function (buffer, i) { return !buffer.length && completed[i]; })) {
                            subscriber.complete();
                        }
                    }
                }, function () {
                    completed[sourceIndex] = true;
                    !buffers[sourceIndex].length && subscriber.complete();
                }));
            };
            for (var sourceIndex = 0; !subscriber.closed && sourceIndex < sources.length; sourceIndex++) {
                _loop_1(sourceIndex);
            }
            return function () {
                buffers = completed = null;
            };
        })
        : EMPTY;
}

function audit(durationSelector) {
    return operate(function (source, subscriber) {
        var hasValue = false;
        var lastValue = null;
        var durationSubscriber = null;
        var isComplete = false;
        var endDuration = function () {
            durationSubscriber === null || durationSubscriber === void 0 ? void 0 : durationSubscriber.unsubscribe();
            durationSubscriber = null;
            if (hasValue) {
                hasValue = false;
                var value = lastValue;
                lastValue = null;
                subscriber.next(value);
            }
            isComplete && subscriber.complete();
        };
        var cleanupDuration = function () {
            durationSubscriber = null;
            isComplete && subscriber.complete();
        };
        source.subscribe(createOperatorSubscriber(subscriber, function (value) {
            hasValue = true;
            lastValue = value;
            if (!durationSubscriber) {
                innerFrom(durationSelector(value)).subscribe((durationSubscriber = createOperatorSubscriber(subscriber, endDuration, cleanupDuration)));
            }
        }, function () {
            isComplete = true;
            (!hasValue || !durationSubscriber || durationSubscriber.closed) && subscriber.complete();
        }));
    });
}

function auditTime(duration, scheduler) {
    if (scheduler === void 0) { scheduler = asyncScheduler; }
    return audit(function () { return timer(duration, scheduler); });
}

function buffer(closingNotifier) {
    return operate(function (source, subscriber) {
        var currentBuffer = [];
        source.subscribe(createOperatorSubscriber(subscriber, function (value) { return currentBuffer.push(value); }, function () {
            subscriber.next(currentBuffer);
            subscriber.complete();
        }));
        innerFrom(closingNotifier).subscribe(createOperatorSubscriber(subscriber, function () {
            var b = currentBuffer;
            currentBuffer = [];
            subscriber.next(b);
        }, noop));
        return function () {
            currentBuffer = null;
        };
    });
}

function bufferCount(bufferSize, startBufferEvery) {
    if (startBufferEvery === void 0) { startBufferEvery = null; }
    startBufferEvery = startBufferEvery !== null && startBufferEvery !== void 0 ? startBufferEvery : bufferSize;
    return operate(function (source, subscriber) {
        var buffers = [];
        var count = 0;
        source.subscribe(createOperatorSubscriber(subscriber, function (value) {
            var e_1, _a, e_2, _b;
            var toEmit = null;
            if (count++ % startBufferEvery === 0) {
                buffers.push([]);
            }
            try {
                for (var buffers_1 = __values(buffers), buffers_1_1 = buffers_1.next(); !buffers_1_1.done; buffers_1_1 = buffers_1.next()) {
                    var buffer = buffers_1_1.value;
                    buffer.push(value);
                    if (bufferSize <= buffer.length) {
                        toEmit = toEmit !== null && toEmit !== void 0 ? toEmit : [];
                        toEmit.push(buffer);
                    }
                }
            }
            catch (e_1_1) { e_1 = { error: e_1_1 }; }
            finally {
                try {
                    if (buffers_1_1 && !buffers_1_1.done && (_a = buffers_1.return)) _a.call(buffers_1);
                }
                finally { if (e_1) throw e_1.error; }
            }
            if (toEmit) {
                try {
                    for (var toEmit_1 = __values(toEmit), toEmit_1_1 = toEmit_1.next(); !toEmit_1_1.done; toEmit_1_1 = toEmit_1.next()) {
                        var buffer = toEmit_1_1.value;
                        arrRemove(buffers, buffer);
                        subscriber.next(buffer);
                    }
                }
                catch (e_2_1) { e_2 = { error: e_2_1 }; }
                finally {
                    try {
                        if (toEmit_1_1 && !toEmit_1_1.done && (_b = toEmit_1.return)) _b.call(toEmit_1);
                    }
                    finally { if (e_2) throw e_2.error; }
                }
            }
        }, function () {
            var e_3, _a;
            try {
                for (var buffers_2 = __values(buffers), buffers_2_1 = buffers_2.next(); !buffers_2_1.done; buffers_2_1 = buffers_2.next()) {
                    var buffer = buffers_2_1.value;
                    subscriber.next(buffer);
                }
            }
            catch (e_3_1) { e_3 = { error: e_3_1 }; }
            finally {
                try {
                    if (buffers_2_1 && !buffers_2_1.done && (_a = buffers_2.return)) _a.call(buffers_2);
                }
                finally { if (e_3) throw e_3.error; }
            }
            subscriber.complete();
        }, undefined, function () {
            buffers = null;
        }));
    });
}

function bufferTime(bufferTimeSpan) {
    var _a, _b;
    var otherArgs = [];
    for (var _i = 1; _i < arguments.length; _i++) {
        otherArgs[_i - 1] = arguments[_i];
    }
    var scheduler = (_a = popScheduler(otherArgs)) !== null && _a !== void 0 ? _a : asyncScheduler;
    var bufferCreationInterval = (_b = otherArgs[0]) !== null && _b !== void 0 ? _b : null;
    var maxBufferSize = otherArgs[1] || Infinity;
    return operate(function (source, subscriber) {
        var bufferRecords = [];
        var restartOnEmit = false;
        var emit = function (record) {
            var buffer = record.buffer, subs = record.subs;
            subs.unsubscribe();
            arrRemove(bufferRecords, record);
            subscriber.next(buffer);
            restartOnEmit && startBuffer();
        };
        var startBuffer = function () {
            if (bufferRecords) {
                var subs = new Subscription();
                subscriber.add(subs);
                var buffer = [];
                var record_1 = {
                    buffer: buffer,
                    subs: subs,
                };
                bufferRecords.push(record_1);
                executeSchedule(subs, scheduler, function () { return emit(record_1); }, bufferTimeSpan);
            }
        };
        if (bufferCreationInterval !== null && bufferCreationInterval >= 0) {
            executeSchedule(subscriber, scheduler, startBuffer, bufferCreationInterval, true);
        }
        else {
            restartOnEmit = true;
        }
        startBuffer();
        var bufferTimeSubscriber = createOperatorSubscriber(subscriber, function (value) {
            var e_1, _a;
            var recordsCopy = bufferRecords.slice();
            try {
                for (var recordsCopy_1 = __values(recordsCopy), recordsCopy_1_1 = recordsCopy_1.next(); !recordsCopy_1_1.done; recordsCopy_1_1 = recordsCopy_1.next()) {
                    var record = recordsCopy_1_1.value;
                    var buffer = record.buffer;
                    buffer.push(value);
                    maxBufferSize <= buffer.length && emit(record);
                }
            }
            catch (e_1_1) { e_1 = { error: e_1_1 }; }
            finally {
                try {
                    if (recordsCopy_1_1 && !recordsCopy_1_1.done && (_a = recordsCopy_1.return)) _a.call(recordsCopy_1);
                }
                finally { if (e_1) throw e_1.error; }
            }
        }, function () {
            while (bufferRecords === null || bufferRecords === void 0 ? void 0 : bufferRecords.length) {
                subscriber.next(bufferRecords.shift().buffer);
            }
            bufferTimeSubscriber === null || bufferTimeSubscriber === void 0 ? void 0 : bufferTimeSubscriber.unsubscribe();
            subscriber.complete();
            subscriber.unsubscribe();
        }, undefined, function () { return (bufferRecords = null); });
        source.subscribe(bufferTimeSubscriber);
    });
}

function bufferToggle(openings, closingSelector) {
    return operate(function (source, subscriber) {
        var buffers = [];
        innerFrom(openings).subscribe(createOperatorSubscriber(subscriber, function (openValue) {
            var buffer = [];
            buffers.push(buffer);
            var closingSubscription = new Subscription();
            var emitBuffer = function () {
                arrRemove(buffers, buffer);
                subscriber.next(buffer);
                closingSubscription.unsubscribe();
            };
            closingSubscription.add(innerFrom(closingSelector(openValue)).subscribe(createOperatorSubscriber(subscriber, emitBuffer, noop)));
        }, noop));
        source.subscribe(createOperatorSubscriber(subscriber, function (value) {
            var e_1, _a;
            try {
                for (var buffers_1 = __values(buffers), buffers_1_1 = buffers_1.next(); !buffers_1_1.done; buffers_1_1 = buffers_1.next()) {
                    var buffer = buffers_1_1.value;
                    buffer.push(value);
                }
            }
            catch (e_1_1) { e_1 = { error: e_1_1 }; }
            finally {
                try {
                    if (buffers_1_1 && !buffers_1_1.done && (_a = buffers_1.return)) _a.call(buffers_1);
                }
                finally { if (e_1) throw e_1.error; }
            }
        }, function () {
            while (buffers.length > 0) {
                subscriber.next(buffers.shift());
            }
            subscriber.complete();
        }));
    });
}

function bufferWhen(closingSelector) {
    return operate(function (source, subscriber) {
        var buffer = null;
        var closingSubscriber = null;
        var openBuffer = function () {
            closingSubscriber === null || closingSubscriber === void 0 ? void 0 : closingSubscriber.unsubscribe();
            var b = buffer;
            buffer = [];
            b && subscriber.next(b);
            innerFrom(closingSelector()).subscribe((closingSubscriber = createOperatorSubscriber(subscriber, openBuffer, noop)));
        };
        openBuffer();
        source.subscribe(createOperatorSubscriber(subscriber, function (value) { return buffer === null || buffer === void 0 ? void 0 : buffer.push(value); }, function () {
            buffer && subscriber.next(buffer);
            subscriber.complete();
        }, undefined, function () { return (buffer = closingSubscriber = null); }));
    });
}

function catchError(selector) {
    return operate(function (source, subscriber) {
        var innerSub = null;
        var syncUnsub = false;
        var handledResult;
        innerSub = source.subscribe(createOperatorSubscriber(subscriber, undefined, undefined, function (err) {
            handledResult = innerFrom(selector(err, catchError(selector)(source)));
            if (innerSub) {
                innerSub.unsubscribe();
                innerSub = null;
                handledResult.subscribe(subscriber);
            }
            else {
                syncUnsub = true;
            }
        }));
        if (syncUnsub) {
            innerSub.unsubscribe();
            innerSub = null;
            handledResult.subscribe(subscriber);
        }
    });
}

function scanInternals(accumulator, seed, hasSeed, emitOnNext, emitBeforeComplete) {
    return function (source, subscriber) {
        var hasState = hasSeed;
        var state = seed;
        var index = 0;
        source.subscribe(createOperatorSubscriber(subscriber, function (value) {
            var i = index++;
            state = hasState
                ?
                    accumulator(state, value, i)
                :
                    ((hasState = true), value);
            emitOnNext && subscriber.next(state);
        }, emitBeforeComplete &&
            (function () {
                hasState && subscriber.next(state);
                subscriber.complete();
            })));
    };
}

function reduce(accumulator, seed) {
    return operate(scanInternals(accumulator, seed, arguments.length >= 2, false, true));
}

var arrReducer = function (arr, value) { return (arr.push(value), arr); };
function toArray() {
    return operate(function (source, subscriber) {
        reduce(arrReducer, [])(source).subscribe(subscriber);
    });
}

function joinAllInternals(joinFn, project) {
    return pipe$1(toArray(), mergeMap(function (sources) { return joinFn(sources); }), project ? mapOneOrManyArgs(project) : identity);
}

function combineLatestAll(project) {
    return joinAllInternals(combineLatest$1, project);
}

var combineAll = combineLatestAll;

function combineLatest() {
    var args = [];
    for (var _i = 0; _i < arguments.length; _i++) {
        args[_i] = arguments[_i];
    }
    var resultSelector = popResultSelector(args);
    return resultSelector
        ? pipe$1(combineLatest.apply(void 0, __spreadArray([], __read(args))), mapOneOrManyArgs(resultSelector))
        : operate(function (source, subscriber) {
            combineLatestInit(__spreadArray([source], __read(argsOrArgArray(args))))(subscriber);
        });
}

function combineLatestWith() {
    var otherSources = [];
    for (var _i = 0; _i < arguments.length; _i++) {
        otherSources[_i] = arguments[_i];
    }
    return combineLatest.apply(void 0, __spreadArray([], __read(otherSources)));
}

function concatMap(project, resultSelector) {
    return isFunction$1(resultSelector) ? mergeMap(project, resultSelector, 1) : mergeMap(project, 1);
}

function concatMapTo(innerObservable, resultSelector) {
    return isFunction$1(resultSelector) ? concatMap(function () { return innerObservable; }, resultSelector) : concatMap(function () { return innerObservable; });
}

function concat() {
    var args = [];
    for (var _i = 0; _i < arguments.length; _i++) {
        args[_i] = arguments[_i];
    }
    var scheduler = popScheduler(args);
    return operate(function (source, subscriber) {
        concatAll()(from(__spreadArray([source], __read(args)), scheduler)).subscribe(subscriber);
    });
}

function concatWith() {
    var otherSources = [];
    for (var _i = 0; _i < arguments.length; _i++) {
        otherSources[_i] = arguments[_i];
    }
    return concat.apply(void 0, __spreadArray([], __read(otherSources)));
}

function fromSubscribable(subscribable) {
    return new Observable(function (subscriber) { return subscribable.subscribe(subscriber); });
}

var DEFAULT_CONFIG = {
    connector: function () { return new Subject(); },
};
function connect(selector, config) {
    if (config === void 0) { config = DEFAULT_CONFIG; }
    var connector = config.connector;
    return operate(function (source, subscriber) {
        var subject = connector();
        innerFrom(selector(fromSubscribable(subject))).subscribe(subscriber);
        subscriber.add(source.subscribe(subject));
    });
}

function count(predicate) {
    return reduce(function (total, value, i) { return (!predicate || predicate(value, i) ? total + 1 : total); }, 0);
}

function debounce(durationSelector) {
    return operate(function (source, subscriber) {
        var hasValue = false;
        var lastValue = null;
        var durationSubscriber = null;
        var emit = function () {
            durationSubscriber === null || durationSubscriber === void 0 ? void 0 : durationSubscriber.unsubscribe();
            durationSubscriber = null;
            if (hasValue) {
                hasValue = false;
                var value = lastValue;
                lastValue = null;
                subscriber.next(value);
            }
        };
        source.subscribe(createOperatorSubscriber(subscriber, function (value) {
            durationSubscriber === null || durationSubscriber === void 0 ? void 0 : durationSubscriber.unsubscribe();
            hasValue = true;
            lastValue = value;
            durationSubscriber = createOperatorSubscriber(subscriber, emit, noop);
            innerFrom(durationSelector(value)).subscribe(durationSubscriber);
        }, function () {
            emit();
            subscriber.complete();
        }, undefined, function () {
            lastValue = durationSubscriber = null;
        }));
    });
}

function debounceTime(dueTime, scheduler) {
    if (scheduler === void 0) { scheduler = asyncScheduler; }
    return operate(function (source, subscriber) {
        var activeTask = null;
        var lastValue = null;
        var lastTime = null;
        var emit = function () {
            if (activeTask) {
                activeTask.unsubscribe();
                activeTask = null;
                var value = lastValue;
                lastValue = null;
                subscriber.next(value);
            }
        };
        function emitWhenIdle() {
            var targetTime = lastTime + dueTime;
            var now = scheduler.now();
            if (now < targetTime) {
                activeTask = this.schedule(undefined, targetTime - now);
                subscriber.add(activeTask);
                return;
            }
            emit();
        }
        source.subscribe(createOperatorSubscriber(subscriber, function (value) {
            lastValue = value;
            lastTime = scheduler.now();
            if (!activeTask) {
                activeTask = scheduler.schedule(emitWhenIdle, dueTime);
                subscriber.add(activeTask);
            }
        }, function () {
            emit();
            subscriber.complete();
        }, undefined, function () {
            lastValue = activeTask = null;
        }));
    });
}

function defaultIfEmpty(defaultValue) {
    return operate(function (source, subscriber) {
        var hasValue = false;
        source.subscribe(createOperatorSubscriber(subscriber, function (value) {
            hasValue = true;
            subscriber.next(value);
        }, function () {
            if (!hasValue) {
                subscriber.next(defaultValue);
            }
            subscriber.complete();
        }));
    });
}

function take(count) {
    return count <= 0
        ?
            function () { return EMPTY; }
        : operate(function (source, subscriber) {
            var seen = 0;
            source.subscribe(createOperatorSubscriber(subscriber, function (value) {
                if (++seen <= count) {
                    subscriber.next(value);
                    if (count <= seen) {
                        subscriber.complete();
                    }
                }
            }));
        });
}

function ignoreElements() {
    return operate(function (source, subscriber) {
        source.subscribe(createOperatorSubscriber(subscriber, noop));
    });
}

function mapTo(value) {
    return map$1(function () { return value; });
}

function delayWhen(delayDurationSelector, subscriptionDelay) {
    if (subscriptionDelay) {
        return function (source) {
            return concat$1(subscriptionDelay.pipe(take(1), ignoreElements()), source.pipe(delayWhen(delayDurationSelector)));
        };
    }
    return mergeMap(function (value, index) { return innerFrom(delayDurationSelector(value, index)).pipe(take(1), mapTo(value)); });
}

function delay(due, scheduler) {
    if (scheduler === void 0) { scheduler = asyncScheduler; }
    var duration = timer(due, scheduler);
    return delayWhen(function () { return duration; });
}

function dematerialize() {
    return operate(function (source, subscriber) {
        source.subscribe(createOperatorSubscriber(subscriber, function (notification) { return observeNotification(notification, subscriber); }));
    });
}

function distinct(keySelector, flushes) {
    return operate(function (source, subscriber) {
        var distinctKeys = new Set();
        source.subscribe(createOperatorSubscriber(subscriber, function (value) {
            var key = keySelector ? keySelector(value) : value;
            if (!distinctKeys.has(key)) {
                distinctKeys.add(key);
                subscriber.next(value);
            }
        }));
        flushes && innerFrom(flushes).subscribe(createOperatorSubscriber(subscriber, function () { return distinctKeys.clear(); }, noop));
    });
}

function distinctUntilChanged(comparator, keySelector) {
    if (keySelector === void 0) { keySelector = identity; }
    comparator = comparator !== null && comparator !== void 0 ? comparator : defaultCompare;
    return operate(function (source, subscriber) {
        var previousKey;
        var first = true;
        source.subscribe(createOperatorSubscriber(subscriber, function (value) {
            var currentKey = keySelector(value);
            if (first || !comparator(previousKey, currentKey)) {
                first = false;
                previousKey = currentKey;
                subscriber.next(value);
            }
        }));
    });
}
function defaultCompare(a, b) {
    return a === b;
}

function distinctUntilKeyChanged(key, compare) {
    return distinctUntilChanged(function (x, y) { return (compare ? compare(x[key], y[key]) : x[key] === y[key]); });
}

function throwIfEmpty(errorFactory) {
    if (errorFactory === void 0) { errorFactory = defaultErrorFactory; }
    return operate(function (source, subscriber) {
        var hasValue = false;
        source.subscribe(createOperatorSubscriber(subscriber, function (value) {
            hasValue = true;
            subscriber.next(value);
        }, function () { return (hasValue ? subscriber.complete() : subscriber.error(errorFactory())); }));
    });
}
function defaultErrorFactory() {
    return new EmptyError();
}

function elementAt(index, defaultValue) {
    if (index < 0) {
        throw new ArgumentOutOfRangeError();
    }
    var hasDefaultValue = arguments.length >= 2;
    return function (source) {
        return source.pipe(filter(function (v, i) { return i === index; }), take(1), hasDefaultValue ? defaultIfEmpty(defaultValue) : throwIfEmpty(function () { return new ArgumentOutOfRangeError(); }));
    };
}

function endWith() {
    var values = [];
    for (var _i = 0; _i < arguments.length; _i++) {
        values[_i] = arguments[_i];
    }
    return function (source) { return concat$1(source, of.apply(void 0, __spreadArray([], __read(values)))); };
}

function every(predicate, thisArg) {
    return operate(function (source, subscriber) {
        var index = 0;
        source.subscribe(createOperatorSubscriber(subscriber, function (value) {
            if (!predicate.call(thisArg, value, index++, source)) {
                subscriber.next(false);
                subscriber.complete();
            }
        }, function () {
            subscriber.next(true);
            subscriber.complete();
        }));
    });
}

function exhaustMap(project, resultSelector) {
    if (resultSelector) {
        return function (source) {
            return source.pipe(exhaustMap(function (a, i) { return innerFrom(project(a, i)).pipe(map$1(function (b, ii) { return resultSelector(a, b, i, ii); })); }));
        };
    }
    return operate(function (source, subscriber) {
        var index = 0;
        var innerSub = null;
        var isComplete = false;
        source.subscribe(createOperatorSubscriber(subscriber, function (outerValue) {
            if (!innerSub) {
                innerSub = createOperatorSubscriber(subscriber, undefined, function () {
                    innerSub = null;
                    isComplete && subscriber.complete();
                });
                innerFrom(project(outerValue, index++)).subscribe(innerSub);
            }
        }, function () {
            isComplete = true;
            !innerSub && subscriber.complete();
        }));
    });
}

function exhaustAll() {
    return exhaustMap(identity);
}

var exhaust = exhaustAll;

function expand(project, concurrent, scheduler) {
    if (concurrent === void 0) { concurrent = Infinity; }
    concurrent = (concurrent || 0) < 1 ? Infinity : concurrent;
    return operate(function (source, subscriber) {
        return mergeInternals(source, subscriber, project, concurrent, undefined, true, scheduler);
    });
}

function finalize$1(callback) {
    return operate(function (source, subscriber) {
        try {
            source.subscribe(subscriber);
        }
        finally {
            subscriber.add(callback);
        }
    });
}

function find(predicate, thisArg) {
    return operate(createFind(predicate, thisArg, 'value'));
}
function createFind(predicate, thisArg, emit) {
    var findIndex = emit === 'index';
    return function (source, subscriber) {
        var index = 0;
        source.subscribe(createOperatorSubscriber(subscriber, function (value) {
            var i = index++;
            if (predicate.call(thisArg, value, i, source)) {
                subscriber.next(findIndex ? i : value);
                subscriber.complete();
            }
        }, function () {
            subscriber.next(findIndex ? -1 : undefined);
            subscriber.complete();
        }));
    };
}

function findIndex(predicate, thisArg) {
    return operate(createFind(predicate, thisArg, 'index'));
}

function first(predicate, defaultValue) {
    var hasDefaultValue = arguments.length >= 2;
    return function (source) {
        return source.pipe(predicate ? filter(function (v, i) { return predicate(v, i, source); }) : identity, take(1), hasDefaultValue ? defaultIfEmpty(defaultValue) : throwIfEmpty(function () { return new EmptyError(); }));
    };
}

function groupBy(keySelector, elementOrOptions, duration, connector) {
    return operate(function (source, subscriber) {
        var element;
        if (!elementOrOptions || typeof elementOrOptions === 'function') {
            element = elementOrOptions;
        }
        else {
            (duration = elementOrOptions.duration, element = elementOrOptions.element, connector = elementOrOptions.connector);
        }
        var groups = new Map();
        var notify = function (cb) {
            groups.forEach(cb);
            cb(subscriber);
        };
        var handleError = function (err) { return notify(function (consumer) { return consumer.error(err); }); };
        var activeGroups = 0;
        var teardownAttempted = false;
        var groupBySourceSubscriber = new OperatorSubscriber(subscriber, function (value) {
            try {
                var key_1 = keySelector(value);
                var group_1 = groups.get(key_1);
                if (!group_1) {
                    groups.set(key_1, (group_1 = connector ? connector() : new Subject()));
                    var grouped = createGroupedObservable(key_1, group_1);
                    subscriber.next(grouped);
                    if (duration) {
                        var durationSubscriber_1 = createOperatorSubscriber(group_1, function () {
                            group_1.complete();
                            durationSubscriber_1 === null || durationSubscriber_1 === void 0 ? void 0 : durationSubscriber_1.unsubscribe();
                        }, undefined, undefined, function () { return groups.delete(key_1); });
                        groupBySourceSubscriber.add(innerFrom(duration(grouped)).subscribe(durationSubscriber_1));
                    }
                }
                group_1.next(element ? element(value) : value);
            }
            catch (err) {
                handleError(err);
            }
        }, function () { return notify(function (consumer) { return consumer.complete(); }); }, handleError, function () { return groups.clear(); }, function () {
            teardownAttempted = true;
            return activeGroups === 0;
        });
        source.subscribe(groupBySourceSubscriber);
        function createGroupedObservable(key, groupSubject) {
            var result = new Observable(function (groupSubscriber) {
                activeGroups++;
                var innerSub = groupSubject.subscribe(groupSubscriber);
                return function () {
                    innerSub.unsubscribe();
                    --activeGroups === 0 && teardownAttempted && groupBySourceSubscriber.unsubscribe();
                };
            });
            result.key = key;
            return result;
        }
    });
}

function isEmpty() {
    return operate(function (source, subscriber) {
        source.subscribe(createOperatorSubscriber(subscriber, function () {
            subscriber.next(false);
            subscriber.complete();
        }, function () {
            subscriber.next(true);
            subscriber.complete();
        }));
    });
}

function takeLast(count) {
    return count <= 0
        ? function () { return EMPTY; }
        : operate(function (source, subscriber) {
            var buffer = [];
            source.subscribe(createOperatorSubscriber(subscriber, function (value) {
                buffer.push(value);
                count < buffer.length && buffer.shift();
            }, function () {
                var e_1, _a;
                try {
                    for (var buffer_1 = __values(buffer), buffer_1_1 = buffer_1.next(); !buffer_1_1.done; buffer_1_1 = buffer_1.next()) {
                        var value = buffer_1_1.value;
                        subscriber.next(value);
                    }
                }
                catch (e_1_1) { e_1 = { error: e_1_1 }; }
                finally {
                    try {
                        if (buffer_1_1 && !buffer_1_1.done && (_a = buffer_1.return)) _a.call(buffer_1);
                    }
                    finally { if (e_1) throw e_1.error; }
                }
                subscriber.complete();
            }, undefined, function () {
                buffer = null;
            }));
        });
}

function last(predicate, defaultValue) {
    var hasDefaultValue = arguments.length >= 2;
    return function (source) {
        return source.pipe(predicate ? filter(function (v, i) { return predicate(v, i, source); }) : identity, takeLast(1), hasDefaultValue ? defaultIfEmpty(defaultValue) : throwIfEmpty(function () { return new EmptyError(); }));
    };
}

function materialize() {
    return operate(function (source, subscriber) {
        source.subscribe(createOperatorSubscriber(subscriber, function (value) {
            subscriber.next(Notification.createNext(value));
        }, function () {
            subscriber.next(Notification.createComplete());
            subscriber.complete();
        }, function (err) {
            subscriber.next(Notification.createError(err));
            subscriber.complete();
        }));
    });
}

function max(comparer) {
    return reduce(isFunction$1(comparer) ? function (x, y) { return (comparer(x, y) > 0 ? x : y); } : function (x, y) { return (x > y ? x : y); });
}

var flatMap = mergeMap;

function mergeMapTo(innerObservable, resultSelector, concurrent) {
    if (concurrent === void 0) { concurrent = Infinity; }
    if (isFunction$1(resultSelector)) {
        return mergeMap(function () { return innerObservable; }, resultSelector, concurrent);
    }
    if (typeof resultSelector === 'number') {
        concurrent = resultSelector;
    }
    return mergeMap(function () { return innerObservable; }, concurrent);
}

function mergeScan(accumulator, seed, concurrent) {
    if (concurrent === void 0) { concurrent = Infinity; }
    return operate(function (source, subscriber) {
        var state = seed;
        return mergeInternals(source, subscriber, function (value, index) { return accumulator(state, value, index); }, concurrent, function (value) {
            state = value;
        }, false, undefined, function () { return (state = null); });
    });
}

function merge() {
    var args = [];
    for (var _i = 0; _i < arguments.length; _i++) {
        args[_i] = arguments[_i];
    }
    var scheduler = popScheduler(args);
    var concurrent = popNumber(args, Infinity);
    return operate(function (source, subscriber) {
        mergeAll(concurrent)(from(__spreadArray([source], __read(args)), scheduler)).subscribe(subscriber);
    });
}

function mergeWith() {
    var otherSources = [];
    for (var _i = 0; _i < arguments.length; _i++) {
        otherSources[_i] = arguments[_i];
    }
    return merge.apply(void 0, __spreadArray([], __read(otherSources)));
}

function min(comparer) {
    return reduce(isFunction$1(comparer) ? function (x, y) { return (comparer(x, y) < 0 ? x : y); } : function (x, y) { return (x < y ? x : y); });
}

function multicast(subjectOrSubjectFactory, selector) {
    var subjectFactory = isFunction$1(subjectOrSubjectFactory) ? subjectOrSubjectFactory : function () { return subjectOrSubjectFactory; };
    if (isFunction$1(selector)) {
        return connect(selector, {
            connector: subjectFactory,
        });
    }
    return function (source) { return new ConnectableObservable(source, subjectFactory); };
}

function onErrorResumeNextWith() {
    var sources = [];
    for (var _i = 0; _i < arguments.length; _i++) {
        sources[_i] = arguments[_i];
    }
    var nextSources = argsOrArgArray(sources);
    return function (source) { return onErrorResumeNext.apply(void 0, __spreadArray([source], __read(nextSources))); };
}

function pairwise() {
    return operate(function (source, subscriber) {
        var prev;
        var hasPrev = false;
        source.subscribe(createOperatorSubscriber(subscriber, function (value) {
            var p = prev;
            prev = value;
            hasPrev && subscriber.next([p, value]);
            hasPrev = true;
        }));
    });
}

function pluck() {
    var properties = [];
    for (var _i = 0; _i < arguments.length; _i++) {
        properties[_i] = arguments[_i];
    }
    var length = properties.length;
    if (length === 0) {
        throw new Error('list of properties cannot be empty.');
    }
    return map$1(function (x) {
        var currentProp = x;
        for (var i = 0; i < length; i++) {
            var p = currentProp === null || currentProp === void 0 ? void 0 : currentProp[properties[i]];
            if (typeof p !== 'undefined') {
                currentProp = p;
            }
            else {
                return undefined;
            }
        }
        return currentProp;
    });
}

function publish(selector) {
    return selector ? function (source) { return connect(selector)(source); } : function (source) { return multicast(new Subject())(source); };
}

function publishBehavior(initialValue) {
    return function (source) {
        var subject = new BehaviorSubject(initialValue);
        return new ConnectableObservable(source, function () { return subject; });
    };
}

function publishLast() {
    return function (source) {
        var subject = new AsyncSubject();
        return new ConnectableObservable(source, function () { return subject; });
    };
}

function publishReplay(bufferSize, windowTime, selectorOrScheduler, timestampProvider) {
    if (selectorOrScheduler && !isFunction$1(selectorOrScheduler)) {
        timestampProvider = selectorOrScheduler;
    }
    var selector = isFunction$1(selectorOrScheduler) ? selectorOrScheduler : undefined;
    return function (source) { return multicast(new ReplaySubject(bufferSize, windowTime, timestampProvider), selector)(source); };
}

function raceWith() {
    var otherSources = [];
    for (var _i = 0; _i < arguments.length; _i++) {
        otherSources[_i] = arguments[_i];
    }
    return !otherSources.length
        ? identity
        : operate(function (source, subscriber) {
            raceInit(__spreadArray([source], __read(otherSources)))(subscriber);
        });
}

function repeat(countOrConfig) {
    var _a;
    var count = Infinity;
    var delay;
    if (countOrConfig != null) {
        if (typeof countOrConfig === 'object') {
            (_a = countOrConfig.count, count = _a === void 0 ? Infinity : _a, delay = countOrConfig.delay);
        }
        else {
            count = countOrConfig;
        }
    }
    return count <= 0
        ? function () { return EMPTY; }
        : operate(function (source, subscriber) {
            var soFar = 0;
            var sourceSub;
            var resubscribe = function () {
                sourceSub === null || sourceSub === void 0 ? void 0 : sourceSub.unsubscribe();
                sourceSub = null;
                if (delay != null) {
                    var notifier = typeof delay === 'number' ? timer(delay) : innerFrom(delay(soFar));
                    var notifierSubscriber_1 = createOperatorSubscriber(subscriber, function () {
                        notifierSubscriber_1.unsubscribe();
                        subscribeToSource();
                    });
                    notifier.subscribe(notifierSubscriber_1);
                }
                else {
                    subscribeToSource();
                }
            };
            var subscribeToSource = function () {
                var syncUnsub = false;
                sourceSub = source.subscribe(createOperatorSubscriber(subscriber, undefined, function () {
                    if (++soFar < count) {
                        if (sourceSub) {
                            resubscribe();
                        }
                        else {
                            syncUnsub = true;
                        }
                    }
                    else {
                        subscriber.complete();
                    }
                }));
                if (syncUnsub) {
                    resubscribe();
                }
            };
            subscribeToSource();
        });
}

function repeatWhen(notifier) {
    return operate(function (source, subscriber) {
        var innerSub;
        var syncResub = false;
        var completions$;
        var isNotifierComplete = false;
        var isMainComplete = false;
        var checkComplete = function () { return isMainComplete && isNotifierComplete && (subscriber.complete(), true); };
        var getCompletionSubject = function () {
            if (!completions$) {
                completions$ = new Subject();
                innerFrom(notifier(completions$)).subscribe(createOperatorSubscriber(subscriber, function () {
                    if (innerSub) {
                        subscribeForRepeatWhen();
                    }
                    else {
                        syncResub = true;
                    }
                }, function () {
                    isNotifierComplete = true;
                    checkComplete();
                }));
            }
            return completions$;
        };
        var subscribeForRepeatWhen = function () {
            isMainComplete = false;
            innerSub = source.subscribe(createOperatorSubscriber(subscriber, undefined, function () {
                isMainComplete = true;
                !checkComplete() && getCompletionSubject().next();
            }));
            if (syncResub) {
                innerSub.unsubscribe();
                innerSub = null;
                syncResub = false;
                subscribeForRepeatWhen();
            }
        };
        subscribeForRepeatWhen();
    });
}

function retry(configOrCount) {
    if (configOrCount === void 0) { configOrCount = Infinity; }
    var config;
    if (configOrCount && typeof configOrCount === 'object') {
        config = configOrCount;
    }
    else {
        config = {
            count: configOrCount,
        };
    }
    var _a = config.count, count = _a === void 0 ? Infinity : _a, delay = config.delay, _b = config.resetOnSuccess, resetOnSuccess = _b === void 0 ? false : _b;
    return count <= 0
        ? identity
        : operate(function (source, subscriber) {
            var soFar = 0;
            var innerSub;
            var subscribeForRetry = function () {
                var syncUnsub = false;
                innerSub = source.subscribe(createOperatorSubscriber(subscriber, function (value) {
                    if (resetOnSuccess) {
                        soFar = 0;
                    }
                    subscriber.next(value);
                }, undefined, function (err) {
                    if (soFar++ < count) {
                        var resub_1 = function () {
                            if (innerSub) {
                                innerSub.unsubscribe();
                                innerSub = null;
                                subscribeForRetry();
                            }
                            else {
                                syncUnsub = true;
                            }
                        };
                        if (delay != null) {
                            var notifier = typeof delay === 'number' ? timer(delay) : innerFrom(delay(err, soFar));
                            var notifierSubscriber_1 = createOperatorSubscriber(subscriber, function () {
                                notifierSubscriber_1.unsubscribe();
                                resub_1();
                            }, function () {
                                subscriber.complete();
                            });
                            notifier.subscribe(notifierSubscriber_1);
                        }
                        else {
                            resub_1();
                        }
                    }
                    else {
                        subscriber.error(err);
                    }
                }));
                if (syncUnsub) {
                    innerSub.unsubscribe();
                    innerSub = null;
                    subscribeForRetry();
                }
            };
            subscribeForRetry();
        });
}

function retryWhen(notifier) {
    return operate(function (source, subscriber) {
        var innerSub;
        var syncResub = false;
        var errors$;
        var subscribeForRetryWhen = function () {
            innerSub = source.subscribe(createOperatorSubscriber(subscriber, undefined, undefined, function (err) {
                if (!errors$) {
                    errors$ = new Subject();
                    innerFrom(notifier(errors$)).subscribe(createOperatorSubscriber(subscriber, function () {
                        return innerSub ? subscribeForRetryWhen() : (syncResub = true);
                    }));
                }
                if (errors$) {
                    errors$.next(err);
                }
            }));
            if (syncResub) {
                innerSub.unsubscribe();
                innerSub = null;
                syncResub = false;
                subscribeForRetryWhen();
            }
        };
        subscribeForRetryWhen();
    });
}

function sample(notifier) {
    return operate(function (source, subscriber) {
        var hasValue = false;
        var lastValue = null;
        source.subscribe(createOperatorSubscriber(subscriber, function (value) {
            hasValue = true;
            lastValue = value;
        }));
        innerFrom(notifier).subscribe(createOperatorSubscriber(subscriber, function () {
            if (hasValue) {
                hasValue = false;
                var value = lastValue;
                lastValue = null;
                subscriber.next(value);
            }
        }, noop));
    });
}

function sampleTime(period, scheduler) {
    if (scheduler === void 0) { scheduler = asyncScheduler; }
    return sample(interval(period, scheduler));
}

function scan(accumulator, seed) {
    return operate(scanInternals(accumulator, seed, arguments.length >= 2, true));
}

function sequenceEqual(compareTo, comparator) {
    if (comparator === void 0) { comparator = function (a, b) { return a === b; }; }
    return operate(function (source, subscriber) {
        var aState = createState();
        var bState = createState();
        var emit = function (isEqual) {
            subscriber.next(isEqual);
            subscriber.complete();
        };
        var createSubscriber = function (selfState, otherState) {
            var sequenceEqualSubscriber = createOperatorSubscriber(subscriber, function (a) {
                var buffer = otherState.buffer, complete = otherState.complete;
                if (buffer.length === 0) {
                    complete ? emit(false) : selfState.buffer.push(a);
                }
                else {
                    !comparator(a, buffer.shift()) && emit(false);
                }
            }, function () {
                selfState.complete = true;
                var complete = otherState.complete, buffer = otherState.buffer;
                complete && emit(buffer.length === 0);
                sequenceEqualSubscriber === null || sequenceEqualSubscriber === void 0 ? void 0 : sequenceEqualSubscriber.unsubscribe();
            });
            return sequenceEqualSubscriber;
        };
        source.subscribe(createSubscriber(aState, bState));
        innerFrom(compareTo).subscribe(createSubscriber(bState, aState));
    });
}
function createState() {
    return {
        buffer: [],
        complete: false,
    };
}

function share(options) {
    if (options === void 0) { options = {}; }
    var _a = options.connector, connector = _a === void 0 ? function () { return new Subject(); } : _a, _b = options.resetOnError, resetOnError = _b === void 0 ? true : _b, _c = options.resetOnComplete, resetOnComplete = _c === void 0 ? true : _c, _d = options.resetOnRefCountZero, resetOnRefCountZero = _d === void 0 ? true : _d;
    return function (wrapperSource) {
        var connection;
        var resetConnection;
        var subject;
        var refCount = 0;
        var hasCompleted = false;
        var hasErrored = false;
        var cancelReset = function () {
            resetConnection === null || resetConnection === void 0 ? void 0 : resetConnection.unsubscribe();
            resetConnection = undefined;
        };
        var reset = function () {
            cancelReset();
            connection = subject = undefined;
            hasCompleted = hasErrored = false;
        };
        var resetAndUnsubscribe = function () {
            var conn = connection;
            reset();
            conn === null || conn === void 0 ? void 0 : conn.unsubscribe();
        };
        return operate(function (source, subscriber) {
            refCount++;
            if (!hasErrored && !hasCompleted) {
                cancelReset();
            }
            var dest = (subject = subject !== null && subject !== void 0 ? subject : connector());
            subscriber.add(function () {
                refCount--;
                if (refCount === 0 && !hasErrored && !hasCompleted) {
                    resetConnection = handleReset(resetAndUnsubscribe, resetOnRefCountZero);
                }
            });
            dest.subscribe(subscriber);
            if (!connection &&
                refCount > 0) {
                connection = new SafeSubscriber({
                    next: function (value) { return dest.next(value); },
                    error: function (err) {
                        hasErrored = true;
                        cancelReset();
                        resetConnection = handleReset(reset, resetOnError, err);
                        dest.error(err);
                    },
                    complete: function () {
                        hasCompleted = true;
                        cancelReset();
                        resetConnection = handleReset(reset, resetOnComplete);
                        dest.complete();
                    },
                });
                innerFrom(source).subscribe(connection);
            }
        })(wrapperSource);
    };
}
function handleReset(reset, on) {
    var args = [];
    for (var _i = 2; _i < arguments.length; _i++) {
        args[_i - 2] = arguments[_i];
    }
    if (on === true) {
        reset();
        return;
    }
    if (on === false) {
        return;
    }
    var onSubscriber = new SafeSubscriber({
        next: function () {
            onSubscriber.unsubscribe();
            reset();
        },
    });
    return innerFrom(on.apply(void 0, __spreadArray([], __read(args)))).subscribe(onSubscriber);
}

function shareReplay(configOrBufferSize, windowTime, scheduler) {
    var _a, _b, _c;
    var bufferSize;
    var refCount = false;
    if (configOrBufferSize && typeof configOrBufferSize === 'object') {
        (_a = configOrBufferSize.bufferSize, bufferSize = _a === void 0 ? Infinity : _a, _b = configOrBufferSize.windowTime, windowTime = _b === void 0 ? Infinity : _b, _c = configOrBufferSize.refCount, refCount = _c === void 0 ? false : _c, scheduler = configOrBufferSize.scheduler);
    }
    else {
        bufferSize = (configOrBufferSize !== null && configOrBufferSize !== void 0 ? configOrBufferSize : Infinity);
    }
    return share({
        connector: function () { return new ReplaySubject(bufferSize, windowTime, scheduler); },
        resetOnError: true,
        resetOnComplete: false,
        resetOnRefCountZero: refCount,
    });
}

function single(predicate) {
    return operate(function (source, subscriber) {
        var hasValue = false;
        var singleValue;
        var seenValue = false;
        var index = 0;
        source.subscribe(createOperatorSubscriber(subscriber, function (value) {
            seenValue = true;
            if (!predicate || predicate(value, index++, source)) {
                hasValue && subscriber.error(new SequenceError('Too many matching values'));
                hasValue = true;
                singleValue = value;
            }
        }, function () {
            if (hasValue) {
                subscriber.next(singleValue);
                subscriber.complete();
            }
            else {
                subscriber.error(seenValue ? new NotFoundError('No matching values') : new EmptyError());
            }
        }));
    });
}

function skip(count) {
    return filter(function (_, index) { return count <= index; });
}

function skipLast(skipCount) {
    return skipCount <= 0
        ?
            identity
        : operate(function (source, subscriber) {
            var ring = new Array(skipCount);
            var seen = 0;
            source.subscribe(createOperatorSubscriber(subscriber, function (value) {
                var valueIndex = seen++;
                if (valueIndex < skipCount) {
                    ring[valueIndex] = value;
                }
                else {
                    var index = valueIndex % skipCount;
                    var oldValue = ring[index];
                    ring[index] = value;
                    subscriber.next(oldValue);
                }
            }));
            return function () {
                ring = null;
            };
        });
}

function skipUntil(notifier) {
    return operate(function (source, subscriber) {
        var taking = false;
        var skipSubscriber = createOperatorSubscriber(subscriber, function () {
            skipSubscriber === null || skipSubscriber === void 0 ? void 0 : skipSubscriber.unsubscribe();
            taking = true;
        }, noop);
        innerFrom(notifier).subscribe(skipSubscriber);
        source.subscribe(createOperatorSubscriber(subscriber, function (value) { return taking && subscriber.next(value); }));
    });
}

function skipWhile(predicate) {
    return operate(function (source, subscriber) {
        var taking = false;
        var index = 0;
        source.subscribe(createOperatorSubscriber(subscriber, function (value) { return (taking || (taking = !predicate(value, index++))) && subscriber.next(value); }));
    });
}

function startWith() {
    var values = [];
    for (var _i = 0; _i < arguments.length; _i++) {
        values[_i] = arguments[_i];
    }
    var scheduler = popScheduler(values);
    return operate(function (source, subscriber) {
        (scheduler ? concat$1(values, source, scheduler) : concat$1(values, source)).subscribe(subscriber);
    });
}

function switchMap(project, resultSelector) {
    return operate(function (source, subscriber) {
        var innerSubscriber = null;
        var index = 0;
        var isComplete = false;
        var checkComplete = function () { return isComplete && !innerSubscriber && subscriber.complete(); };
        source.subscribe(createOperatorSubscriber(subscriber, function (value) {
            innerSubscriber === null || innerSubscriber === void 0 ? void 0 : innerSubscriber.unsubscribe();
            var innerIndex = 0;
            var outerIndex = index++;
            innerFrom(project(value, outerIndex)).subscribe((innerSubscriber = createOperatorSubscriber(subscriber, function (innerValue) { return subscriber.next(resultSelector ? resultSelector(value, innerValue, outerIndex, innerIndex++) : innerValue); }, function () {
                innerSubscriber = null;
                checkComplete();
            })));
        }, function () {
            isComplete = true;
            checkComplete();
        }));
    });
}

function switchAll() {
    return switchMap(identity);
}

function switchMapTo(innerObservable, resultSelector) {
    return isFunction$1(resultSelector) ? switchMap(function () { return innerObservable; }, resultSelector) : switchMap(function () { return innerObservable; });
}

function switchScan(accumulator, seed) {
    return operate(function (source, subscriber) {
        var state = seed;
        switchMap(function (value, index) { return accumulator(state, value, index); }, function (_, innerValue) { return ((state = innerValue), innerValue); })(source).subscribe(subscriber);
        return function () {
            state = null;
        };
    });
}

function takeUntil(notifier) {
    return operate(function (source, subscriber) {
        innerFrom(notifier).subscribe(createOperatorSubscriber(subscriber, function () { return subscriber.complete(); }, noop));
        !subscriber.closed && source.subscribe(subscriber);
    });
}

function takeWhile(predicate, inclusive) {
    if (inclusive === void 0) { inclusive = false; }
    return operate(function (source, subscriber) {
        var index = 0;
        source.subscribe(createOperatorSubscriber(subscriber, function (value) {
            var result = predicate(value, index++);
            (result || inclusive) && subscriber.next(value);
            !result && subscriber.complete();
        }));
    });
}

function tap(observerOrNext, error, complete) {
    var tapObserver = isFunction$1(observerOrNext) || error || complete
        ?
            { next: observerOrNext, error: error, complete: complete }
        : observerOrNext;
    return tapObserver
        ? operate(function (source, subscriber) {
            var _a;
            (_a = tapObserver.subscribe) === null || _a === void 0 ? void 0 : _a.call(tapObserver);
            var isUnsub = true;
            source.subscribe(createOperatorSubscriber(subscriber, function (value) {
                var _a;
                (_a = tapObserver.next) === null || _a === void 0 ? void 0 : _a.call(tapObserver, value);
                subscriber.next(value);
            }, function () {
                var _a;
                isUnsub = false;
                (_a = tapObserver.complete) === null || _a === void 0 ? void 0 : _a.call(tapObserver);
                subscriber.complete();
            }, function (err) {
                var _a;
                isUnsub = false;
                (_a = tapObserver.error) === null || _a === void 0 ? void 0 : _a.call(tapObserver, err);
                subscriber.error(err);
            }, function () {
                var _a, _b;
                if (isUnsub) {
                    (_a = tapObserver.unsubscribe) === null || _a === void 0 ? void 0 : _a.call(tapObserver);
                }
                (_b = tapObserver.finalize) === null || _b === void 0 ? void 0 : _b.call(tapObserver);
            }));
        })
        :
            identity;
}

function throttle(durationSelector, config) {
    return operate(function (source, subscriber) {
        var _a = config !== null && config !== void 0 ? config : {}, _b = _a.leading, leading = _b === void 0 ? true : _b, _c = _a.trailing, trailing = _c === void 0 ? false : _c;
        var hasValue = false;
        var sendValue = null;
        var throttled = null;
        var isComplete = false;
        var endThrottling = function () {
            throttled === null || throttled === void 0 ? void 0 : throttled.unsubscribe();
            throttled = null;
            if (trailing) {
                send();
                isComplete && subscriber.complete();
            }
        };
        var cleanupThrottling = function () {
            throttled = null;
            isComplete && subscriber.complete();
        };
        var startThrottle = function (value) {
            return (throttled = innerFrom(durationSelector(value)).subscribe(createOperatorSubscriber(subscriber, endThrottling, cleanupThrottling)));
        };
        var send = function () {
            if (hasValue) {
                hasValue = false;
                var value = sendValue;
                sendValue = null;
                subscriber.next(value);
                !isComplete && startThrottle(value);
            }
        };
        source.subscribe(createOperatorSubscriber(subscriber, function (value) {
            hasValue = true;
            sendValue = value;
            !(throttled && !throttled.closed) && (leading ? send() : startThrottle(value));
        }, function () {
            isComplete = true;
            !(trailing && hasValue && throttled && !throttled.closed) && subscriber.complete();
        }));
    });
}

function throttleTime(duration, scheduler, config) {
    if (scheduler === void 0) { scheduler = asyncScheduler; }
    var duration$ = timer(duration, scheduler);
    return throttle(function () { return duration$; }, config);
}

function timeInterval(scheduler) {
    if (scheduler === void 0) { scheduler = asyncScheduler; }
    return operate(function (source, subscriber) {
        var last = scheduler.now();
        source.subscribe(createOperatorSubscriber(subscriber, function (value) {
            var now = scheduler.now();
            var interval = now - last;
            last = now;
            subscriber.next(new TimeInterval(value, interval));
        }));
    });
}
var TimeInterval = (function () {
    function TimeInterval(value, interval) {
        this.value = value;
        this.interval = interval;
    }
    return TimeInterval;
}());

function timeoutWith(due, withObservable, scheduler) {
    var first;
    var each;
    var _with;
    scheduler = scheduler !== null && scheduler !== void 0 ? scheduler : async;
    if (isValidDate(due)) {
        first = due;
    }
    else if (typeof due === 'number') {
        each = due;
    }
    if (withObservable) {
        _with = function () { return withObservable; };
    }
    else {
        throw new TypeError('No observable provided to switch to');
    }
    if (first == null && each == null) {
        throw new TypeError('No timeout provided.');
    }
    return timeout({
        first: first,
        each: each,
        scheduler: scheduler,
        with: _with,
    });
}

function timestamp(timestampProvider) {
    if (timestampProvider === void 0) { timestampProvider = dateTimestampProvider; }
    return map$1(function (value) { return ({ value: value, timestamp: timestampProvider.now() }); });
}

function window(windowBoundaries) {
    return operate(function (source, subscriber) {
        var windowSubject = new Subject();
        subscriber.next(windowSubject.asObservable());
        var errorHandler = function (err) {
            windowSubject.error(err);
            subscriber.error(err);
        };
        source.subscribe(createOperatorSubscriber(subscriber, function (value) { return windowSubject === null || windowSubject === void 0 ? void 0 : windowSubject.next(value); }, function () {
            windowSubject.complete();
            subscriber.complete();
        }, errorHandler));
        innerFrom(windowBoundaries).subscribe(createOperatorSubscriber(subscriber, function () {
            windowSubject.complete();
            subscriber.next((windowSubject = new Subject()));
        }, noop, errorHandler));
        return function () {
            windowSubject === null || windowSubject === void 0 ? void 0 : windowSubject.unsubscribe();
            windowSubject = null;
        };
    });
}

function windowCount(windowSize, startWindowEvery) {
    if (startWindowEvery === void 0) { startWindowEvery = 0; }
    var startEvery = startWindowEvery > 0 ? startWindowEvery : windowSize;
    return operate(function (source, subscriber) {
        var windows = [new Subject()];
        var starts = [];
        var count = 0;
        subscriber.next(windows[0].asObservable());
        source.subscribe(createOperatorSubscriber(subscriber, function (value) {
            var e_1, _a;
            try {
                for (var windows_1 = __values(windows), windows_1_1 = windows_1.next(); !windows_1_1.done; windows_1_1 = windows_1.next()) {
                    var window_1 = windows_1_1.value;
                    window_1.next(value);
                }
            }
            catch (e_1_1) { e_1 = { error: e_1_1 }; }
            finally {
                try {
                    if (windows_1_1 && !windows_1_1.done && (_a = windows_1.return)) _a.call(windows_1);
                }
                finally { if (e_1) throw e_1.error; }
            }
            var c = count - windowSize + 1;
            if (c >= 0 && c % startEvery === 0) {
                windows.shift().complete();
            }
            if (++count % startEvery === 0) {
                var window_2 = new Subject();
                windows.push(window_2);
                subscriber.next(window_2.asObservable());
            }
        }, function () {
            while (windows.length > 0) {
                windows.shift().complete();
            }
            subscriber.complete();
        }, function (err) {
            while (windows.length > 0) {
                windows.shift().error(err);
            }
            subscriber.error(err);
        }, function () {
            starts = null;
            windows = null;
        }));
    });
}

function windowTime(windowTimeSpan) {
    var _a, _b;
    var otherArgs = [];
    for (var _i = 1; _i < arguments.length; _i++) {
        otherArgs[_i - 1] = arguments[_i];
    }
    var scheduler = (_a = popScheduler(otherArgs)) !== null && _a !== void 0 ? _a : asyncScheduler;
    var windowCreationInterval = (_b = otherArgs[0]) !== null && _b !== void 0 ? _b : null;
    var maxWindowSize = otherArgs[1] || Infinity;
    return operate(function (source, subscriber) {
        var windowRecords = [];
        var restartOnClose = false;
        var closeWindow = function (record) {
            var window = record.window, subs = record.subs;
            window.complete();
            subs.unsubscribe();
            arrRemove(windowRecords, record);
            restartOnClose && startWindow();
        };
        var startWindow = function () {
            if (windowRecords) {
                var subs = new Subscription();
                subscriber.add(subs);
                var window_1 = new Subject();
                var record_1 = {
                    window: window_1,
                    subs: subs,
                    seen: 0,
                };
                windowRecords.push(record_1);
                subscriber.next(window_1.asObservable());
                executeSchedule(subs, scheduler, function () { return closeWindow(record_1); }, windowTimeSpan);
            }
        };
        if (windowCreationInterval !== null && windowCreationInterval >= 0) {
            executeSchedule(subscriber, scheduler, startWindow, windowCreationInterval, true);
        }
        else {
            restartOnClose = true;
        }
        startWindow();
        var loop = function (cb) { return windowRecords.slice().forEach(cb); };
        var terminate = function (cb) {
            loop(function (_a) {
                var window = _a.window;
                return cb(window);
            });
            cb(subscriber);
            subscriber.unsubscribe();
        };
        source.subscribe(createOperatorSubscriber(subscriber, function (value) {
            loop(function (record) {
                record.window.next(value);
                maxWindowSize <= ++record.seen && closeWindow(record);
            });
        }, function () { return terminate(function (consumer) { return consumer.complete(); }); }, function (err) { return terminate(function (consumer) { return consumer.error(err); }); }));
        return function () {
            windowRecords = null;
        };
    });
}

function windowToggle(openings, closingSelector) {
    return operate(function (source, subscriber) {
        var windows = [];
        var handleError = function (err) {
            while (0 < windows.length) {
                windows.shift().error(err);
            }
            subscriber.error(err);
        };
        innerFrom(openings).subscribe(createOperatorSubscriber(subscriber, function (openValue) {
            var window = new Subject();
            windows.push(window);
            var closingSubscription = new Subscription();
            var closeWindow = function () {
                arrRemove(windows, window);
                window.complete();
                closingSubscription.unsubscribe();
            };
            var closingNotifier;
            try {
                closingNotifier = innerFrom(closingSelector(openValue));
            }
            catch (err) {
                handleError(err);
                return;
            }
            subscriber.next(window.asObservable());
            closingSubscription.add(closingNotifier.subscribe(createOperatorSubscriber(subscriber, closeWindow, noop, handleError)));
        }, noop));
        source.subscribe(createOperatorSubscriber(subscriber, function (value) {
            var e_1, _a;
            var windowsCopy = windows.slice();
            try {
                for (var windowsCopy_1 = __values(windowsCopy), windowsCopy_1_1 = windowsCopy_1.next(); !windowsCopy_1_1.done; windowsCopy_1_1 = windowsCopy_1.next()) {
                    var window_1 = windowsCopy_1_1.value;
                    window_1.next(value);
                }
            }
            catch (e_1_1) { e_1 = { error: e_1_1 }; }
            finally {
                try {
                    if (windowsCopy_1_1 && !windowsCopy_1_1.done && (_a = windowsCopy_1.return)) _a.call(windowsCopy_1);
                }
                finally { if (e_1) throw e_1.error; }
            }
        }, function () {
            while (0 < windows.length) {
                windows.shift().complete();
            }
            subscriber.complete();
        }, handleError, function () {
            while (0 < windows.length) {
                windows.shift().unsubscribe();
            }
        }));
    });
}

function windowWhen(closingSelector) {
    return operate(function (source, subscriber) {
        var window;
        var closingSubscriber;
        var handleError = function (err) {
            window.error(err);
            subscriber.error(err);
        };
        var openWindow = function () {
            closingSubscriber === null || closingSubscriber === void 0 ? void 0 : closingSubscriber.unsubscribe();
            window === null || window === void 0 ? void 0 : window.complete();
            window = new Subject();
            subscriber.next(window.asObservable());
            var closingNotifier;
            try {
                closingNotifier = innerFrom(closingSelector());
            }
            catch (err) {
                handleError(err);
                return;
            }
            closingNotifier.subscribe((closingSubscriber = createOperatorSubscriber(subscriber, openWindow, openWindow, handleError)));
        };
        openWindow();
        source.subscribe(createOperatorSubscriber(subscriber, function (value) { return window.next(value); }, function () {
            window.complete();
            subscriber.complete();
        }, handleError, function () {
            closingSubscriber === null || closingSubscriber === void 0 ? void 0 : closingSubscriber.unsubscribe();
            window = null;
        }));
    });
}

function withLatestFrom() {
    var inputs = [];
    for (var _i = 0; _i < arguments.length; _i++) {
        inputs[_i] = arguments[_i];
    }
    var project = popResultSelector(inputs);
    return operate(function (source, subscriber) {
        var len = inputs.length;
        var otherValues = new Array(len);
        var hasValue = inputs.map(function () { return false; });
        var ready = false;
        var _loop_1 = function (i) {
            innerFrom(inputs[i]).subscribe(createOperatorSubscriber(subscriber, function (value) {
                otherValues[i] = value;
                if (!ready && !hasValue[i]) {
                    hasValue[i] = true;
                    (ready = hasValue.every(identity)) && (hasValue = null);
                }
            }, noop));
        };
        for (var i = 0; i < len; i++) {
            _loop_1(i);
        }
        source.subscribe(createOperatorSubscriber(subscriber, function (value) {
            if (ready) {
                var values = __spreadArray([value], __read(otherValues));
                subscriber.next(project ? project.apply(void 0, __spreadArray([], __read(values))) : values);
            }
        }));
    });
}

function zipAll(project) {
    return joinAllInternals(zip$1, project);
}

function zip() {
    var sources = [];
    for (var _i = 0; _i < arguments.length; _i++) {
        sources[_i] = arguments[_i];
    }
    return operate(function (source, subscriber) {
        zip$1.apply(void 0, __spreadArray([source], __read(sources))).subscribe(subscriber);
    });
}

function zipWith() {
    var otherInputs = [];
    for (var _i = 0; _i < arguments.length; _i++) {
        otherInputs[_i] = arguments[_i];
    }
    return zip.apply(void 0, __spreadArray([], __read(otherInputs)));
}

var index$1 = /*#__PURE__*/Object.freeze({
    __proto__: null,
    ArgumentOutOfRangeError: ArgumentOutOfRangeError,
    AsyncSubject: AsyncSubject,
    BehaviorSubject: BehaviorSubject,
    ConnectableObservable: ConnectableObservable,
    EMPTY: EMPTY,
    EmptyError: EmptyError,
    NEVER: NEVER,
    NotFoundError: NotFoundError,
    Notification: Notification,
    get NotificationKind () { return NotificationKind; },
    ObjectUnsubscribedError: ObjectUnsubscribedError,
    Observable: Observable,
    ReplaySubject: ReplaySubject,
    Scheduler: Scheduler,
    SequenceError: SequenceError,
    Subject: Subject,
    Subscriber: Subscriber,
    Subscription: Subscription,
    TimeoutError: TimeoutError,
    UnsubscriptionError: UnsubscriptionError,
    VirtualAction: VirtualAction,
    VirtualTimeScheduler: VirtualTimeScheduler,
    animationFrame: animationFrame,
    animationFrameScheduler: animationFrameScheduler,
    animationFrames: animationFrames,
    asap: asap,
    asapScheduler: asapScheduler,
    async: async,
    asyncScheduler: asyncScheduler,
    audit: audit,
    auditTime: auditTime,
    bindCallback: bindCallback,
    bindNodeCallback: bindNodeCallback,
    buffer: buffer,
    bufferCount: bufferCount,
    bufferTime: bufferTime,
    bufferToggle: bufferToggle,
    bufferWhen: bufferWhen,
    catchError: catchError,
    combineAll: combineAll,
    combineLatest: combineLatest$1,
    combineLatestAll: combineLatestAll,
    combineLatestWith: combineLatestWith,
    concat: concat$1,
    concatAll: concatAll,
    concatMap: concatMap,
    concatMapTo: concatMapTo,
    concatWith: concatWith,
    config: config$1,
    connect: connect,
    connectable: connectable,
    count: count,
    debounce: debounce,
    debounceTime: debounceTime,
    defaultIfEmpty: defaultIfEmpty,
    defer: defer,
    delay: delay,
    delayWhen: delayWhen,
    dematerialize: dematerialize,
    distinct: distinct,
    distinctUntilChanged: distinctUntilChanged,
    distinctUntilKeyChanged: distinctUntilKeyChanged,
    elementAt: elementAt,
    empty: empty$1,
    endWith: endWith,
    every: every,
    exhaust: exhaust,
    exhaustAll: exhaustAll,
    exhaustMap: exhaustMap,
    expand: expand,
    filter: filter,
    finalize: finalize$1,
    find: find,
    findIndex: findIndex,
    first: first,
    firstValueFrom: firstValueFrom,
    flatMap: flatMap,
    forkJoin: forkJoin,
    from: from,
    fromEvent: fromEvent,
    fromEventPattern: fromEventPattern,
    generate: generate,
    groupBy: groupBy,
    identity: identity,
    ignoreElements: ignoreElements,
    iif: iif,
    interval: interval,
    isEmpty: isEmpty,
    isObservable: isObservable,
    last: last,
    lastValueFrom: lastValueFrom,
    map: map$1,
    mapTo: mapTo,
    materialize: materialize,
    max: max,
    merge: merge$1,
    mergeAll: mergeAll,
    mergeMap: mergeMap,
    mergeMapTo: mergeMapTo,
    mergeScan: mergeScan,
    mergeWith: mergeWith,
    min: min,
    multicast: multicast,
    never: never$1,
    noop: noop,
    observable: observable,
    observeOn: observeOn,
    of: of,
    onErrorResumeNext: onErrorResumeNext,
    onErrorResumeNextWith: onErrorResumeNextWith,
    pairs: pairs,
    pairwise: pairwise,
    partition: partition,
    pipe: pipe$1,
    pluck: pluck,
    publish: publish,
    publishBehavior: publishBehavior,
    publishLast: publishLast,
    publishReplay: publishReplay,
    queue: queue,
    queueScheduler: queueScheduler,
    race: race,
    raceWith: raceWith,
    range: range,
    reduce: reduce,
    refCount: refCount,
    repeat: repeat,
    repeatWhen: repeatWhen,
    retry: retry,
    retryWhen: retryWhen,
    sample: sample,
    sampleTime: sampleTime,
    scan: scan,
    scheduled: scheduled,
    sequenceEqual: sequenceEqual,
    share: share,
    shareReplay: shareReplay,
    single: single,
    skip: skip,
    skipLast: skipLast,
    skipUntil: skipUntil,
    skipWhile: skipWhile,
    startWith: startWith,
    subscribeOn: subscribeOn,
    switchAll: switchAll,
    switchMap: switchMap,
    switchMapTo: switchMapTo,
    switchScan: switchScan,
    take: take,
    takeLast: takeLast,
    takeUntil: takeUntil,
    takeWhile: takeWhile,
    tap: tap,
    throttle: throttle,
    throttleTime: throttleTime,
    throwError: throwError,
    throwIfEmpty: throwIfEmpty,
    timeInterval: timeInterval,
    timeout: timeout,
    timeoutWith: timeoutWith,
    timer: timer,
    timestamp: timestamp,
    toArray: toArray,
    using: using,
    window: window,
    windowCount: windowCount,
    windowTime: windowTime,
    windowToggle: windowToggle,
    windowWhen: windowWhen,
    withLatestFrom: withLatestFrom,
    zip: zip$1,
    zipAll: zipAll,
    zipWith: zipWith
});

//#region src/storages/globalConfig/globalConfig.ts
let store$4;
/**
* Sets the global configuration.
*
* @param config The configuration.
*/
function setGlobalConfig(config$1) {
	store$4 = {
		...store$4,
		...config$1
	};
}
/**
* Returns the global configuration.
*
* @param config The config to merge.
*
* @returns The configuration.
*/
/* @__NO_SIDE_EFFECTS__ */
function getGlobalConfig(config$1) {
	return {
		lang: config$1?.lang ?? store$4?.lang,
		message: config$1?.message,
		abortEarly: config$1?.abortEarly ?? store$4?.abortEarly,
		abortPipeEarly: config$1?.abortPipeEarly ?? store$4?.abortPipeEarly
	};
}
/**
* Deletes the global configuration.
*/
function deleteGlobalConfig() {
	store$4 = void 0;
}

//#endregion
//#region src/storages/globalMessage/globalMessage.ts
let store$3;
/**
* Sets a global error message.
*
* @param message The error message.
* @param lang The language of the message.
*/
function setGlobalMessage(message$1, lang) {
	if (!store$3) store$3 = /* @__PURE__ */ new Map();
	store$3.set(lang, message$1);
}
/**
* Returns a global error message.
*
* @param lang The language of the message.
*
* @returns The error message.
*/
/* @__NO_SIDE_EFFECTS__ */
function getGlobalMessage(lang) {
	return store$3?.get(lang);
}
/**
* Deletes a global error message.
*
* @param lang The language of the message.
*/
function deleteGlobalMessage(lang) {
	store$3?.delete(lang);
}

//#endregion
//#region src/storages/schemaMessage/schemaMessage.ts
let store$2;
/**
* Sets a schema error message.
*
* @param message The error message.
* @param lang The language of the message.
*/
function setSchemaMessage(message$1, lang) {
	if (!store$2) store$2 = /* @__PURE__ */ new Map();
	store$2.set(lang, message$1);
}
/**
* Returns a schema error message.
*
* @param lang The language of the message.
*
* @returns The error message.
*/
/* @__NO_SIDE_EFFECTS__ */
function getSchemaMessage(lang) {
	return store$2?.get(lang);
}
/**
* Deletes a schema error message.
*
* @param lang The language of the message.
*/
function deleteSchemaMessage(lang) {
	store$2?.delete(lang);
}

//#endregion
//#region src/storages/specificMessage/specificMessage.ts
let store$1;
/**
* Sets a specific error message.
*
* @param reference The identifier reference.
* @param message The error message.
* @param lang The language of the message.
*/
function setSpecificMessage(reference, message$1, lang) {
	if (!store$1) store$1 = /* @__PURE__ */ new Map();
	if (!store$1.get(reference)) store$1.set(reference, /* @__PURE__ */ new Map());
	store$1.get(reference).set(lang, message$1);
}
/**
* Returns a specific error message.
*
* @param reference The identifier reference.
* @param lang The language of the message.
*
* @returns The error message.
*/
/* @__NO_SIDE_EFFECTS__ */
function getSpecificMessage(reference, lang) {
	return store$1?.get(reference)?.get(lang);
}
/**
* Deletes a specific error message.
*
* @param reference The identifier reference.
* @param lang The language of the message.
*/
function deleteSpecificMessage(reference, lang) {
	store$1?.get(reference)?.delete(lang);
}

//#endregion
//#region src/utils/_stringify/_stringify.ts
/**
* Stringifies an unknown input to a literal or type string.
*
* @param input The unknown input.
*
* @returns A literal or type string.
*
* @internal
*/
/* @__NO_SIDE_EFFECTS__ */
function _stringify(input) {
	const type = typeof input;
	if (type === "string") return `"${input}"`;
	if (type === "number" || type === "bigint" || type === "boolean") return `${input}`;
	if (type === "object" || type === "function") return (input && Object.getPrototypeOf(input)?.constructor?.name) ?? "null";
	return type;
}

//#endregion
//#region src/utils/_addIssue/_addIssue.ts
/**
* Adds an issue to the dataset.
*
* @param context The issue context.
* @param label The issue label.
* @param dataset The input dataset.
* @param config The configuration.
* @param other The optional props.
*
* @internal
*/
function _addIssue(context, label, dataset, config$1, other) {
	const input = other && "input" in other ? other.input : dataset.value;
	const expected = other?.expected ?? context.expects ?? null;
	const received = other?.received ?? /* @__PURE__ */ _stringify(input);
	const issue = {
		kind: context.kind,
		type: context.type,
		input,
		expected,
		received,
		message: `Invalid ${label}: ${expected ? `Expected ${expected} but r` : "R"}eceived ${received}`,
		requirement: context.requirement,
		path: other?.path,
		issues: other?.issues,
		lang: config$1.lang,
		abortEarly: config$1.abortEarly,
		abortPipeEarly: config$1.abortPipeEarly
	};
	const isSchema = context.kind === "schema";
	const message$1 = other?.message ?? context.message ?? /* @__PURE__ */ getSpecificMessage(context.reference, issue.lang) ?? (isSchema ? /* @__PURE__ */ getSchemaMessage(issue.lang) : null) ?? config$1.message ?? /* @__PURE__ */ getGlobalMessage(issue.lang);
	if (message$1 !== void 0) issue.message = typeof message$1 === "function" ? message$1(issue) : message$1;
	if (isSchema) dataset.typed = false;
	if (dataset.issues) dataset.issues.push(issue);
	else dataset.issues = [issue];
}

//#endregion
//#region src/utils/_cloneDataset/_cloneDataset.ts
/**
* Creates a shallow copy of a dataset.
*
* Hint: The `value` is copied by reference, but the `issues` array is cloned
* to avoid reusing mutable dataset state across multiple runs. Mutating a
* returned object or array value can therefore affect later cache hits that
* reuse the same cached output.
*
* @param dataset The output dataset.
*
* @returns The copied output dataset.
*/
/* @__NO_SIDE_EFFECTS__ */
function _cloneDataset(dataset) {
	return {
		typed: dataset.typed,
		value: dataset.value,
		issues: dataset.issues && [...dataset.issues]
	};
}

//#endregion
//#region src/utils/_getByteCount/_getByteCount.ts
let textEncoder;
/**
* Returns the byte count of the input.
*
* @param input The input to be measured.
*
* @returns The byte count.
*
* @internal
*/
/* @__NO_SIDE_EFFECTS__ */
function _getByteCount(input) {
	if (!textEncoder) textEncoder = new TextEncoder();
	return textEncoder.encode(input).length;
}

//#endregion
//#region src/utils/_getGraphemeCount/_getGraphemeCount.ts
let segmenter;
/**
* Returns the grapheme count of the input.
*
* @param input The input to be measured.
*
* @returns The grapheme count.
*
* @internal
*/
/* @__NO_SIDE_EFFECTS__ */
function _getGraphemeCount(input) {
	if (!segmenter) segmenter = new Intl.Segmenter();
	const segments = segmenter.segment(input);
	let count = 0;
	for (const _ of segments) count++;
	return count;
}

//#endregion
//#region src/utils/_getLastMetadata/_getLastMetadata.ts
/**
* Returns the last top-level value of a given metadata type from a schema
* using a breadth-first search that starts with the last item in the pipeline.
*
* @param schema The schema to search.
* @param type The metadata type.
*
* @returns The value, if any.
*
* @internal
*/
/* @__NO_SIDE_EFFECTS__ */
function _getLastMetadata(schema, type) {
	if ("pipe" in schema) {
		const nestedSchemas = [];
		for (let index = schema.pipe.length - 1; index >= 0; index--) {
			const item = schema.pipe[index];
			if (item.kind === "schema" && "pipe" in item) nestedSchemas.push(item);
			else if (item.kind === "metadata" && item.type === type) return item[type];
		}
		for (const nestedSchema of nestedSchemas) {
			const result = /* @__PURE__ */ _getLastMetadata(nestedSchema, type);
			if (result !== void 0) return result;
		}
	}
}

//#endregion
//#region src/utils/_getStandardProps/_getStandardProps.ts
/**
* Returns the Standard Schema properties.
*
* @param context The schema context.
*
* @returns The Standard Schema properties.
*/
/* @__NO_SIDE_EFFECTS__ */
function _getStandardProps(context) {
	return {
		version: 1,
		vendor: "valibot",
		validate(value$1) {
			return context["~run"]({ value: value$1 }, /* @__PURE__ */ getGlobalConfig());
		}
	};
}

//#endregion
//#region src/utils/_getWordCount/_getWordCount.ts
let store;
/**
* Returns the word count of the input.
*
* @param locales The locales to be used.
* @param input The input to be measured.
*
* @returns The word count.
*
* @internal
*/
/* @__NO_SIDE_EFFECTS__ */
function _getWordCount(locales, input) {
	if (!store) store = /* @__PURE__ */ new Map();
	if (!store.get(locales)) store.set(locales, new Intl.Segmenter(locales, { granularity: "word" }));
	const segments = store.get(locales).segment(input);
	let count = 0;
	for (const segment of segments) if (segment.isWordLike) count++;
	return count;
}

//#endregion
//#region src/utils/_isLuhnAlgo/_isLuhnAlgo.ts
/**
* Non-digit regex.
*/
const NON_DIGIT_REGEX = /\D/gu;
/**
* Checks whether a string with numbers corresponds to the luhn algorithm.
*
* @param input The input to be checked.
*
* @returns Whether input is valid.
*
* @internal
*/
/* @__NO_SIDE_EFFECTS__ */
function _isLuhnAlgo(input) {
	const number$1 = input.replace(NON_DIGIT_REGEX, "");
	let length$1 = number$1.length;
	let bit = 1;
	let sum = 0;
	while (length$1) {
		const value$1 = +number$1[--length$1];
		bit ^= 1;
		sum += bit ? [
			0,
			2,
			4,
			6,
			8,
			1,
			3,
			5,
			7,
			9
		][value$1] : value$1;
	}
	return sum % 10 === 0;
}

//#endregion
//#region src/utils/_isValidObjectKey/_isValidObjectKey.ts
/**
* Disallows inherited object properties and prevents object prototype
* pollution by disallowing certain keys.
*
* @param object The object to check.
* @param key The key to check.
*
* @returns Whether the key is allowed.
*
* @internal
*/
/* @__NO_SIDE_EFFECTS__ */
function _isValidObjectKey(object$1, key) {
	return Object.hasOwn(object$1, key) && key !== "__proto__" && key !== "prototype" && key !== "constructor";
}

//#endregion
//#region src/utils/_joinExpects/_joinExpects.ts
/**
* Joins multiple `expects` values with the given separator.
*
* @param values The `expects` values.
* @param separator The separator.
*
* @returns The joined `expects` property.
*
* @internal
*/
/* @__NO_SIDE_EFFECTS__ */
function _joinExpects(values$1, separator) {
	const list = [...new Set(values$1)];
	if (list.length > 1) return `(${list.join(` ${separator} `)})`;
	return list[0] ?? "never";
}

//#endregion
//#region src/utils/entriesFromList/entriesFromList.ts
/**
* Creates an object entries definition from a list of keys and a schema.
*
* @param list A list of keys.
* @param schema The schema of the keys.
*
* @returns The object entries.
*/
/* @__NO_SIDE_EFFECTS__ */
function entriesFromList(list, schema) {
	const entries$1 = {};
	for (const key of list) entries$1[key] = schema;
	return entries$1;
}

//#endregion
//#region src/utils/entriesFromObjects/entriesFromObjects.ts
/* @__NO_SIDE_EFFECTS__ */
function entriesFromObjects(schemas) {
	const entries$1 = {};
	for (const schema of schemas) Object.assign(entries$1, schema.entries);
	return entries$1;
}

//#endregion
//#region src/utils/getDotPath/getDotPath.ts
/* @__NO_SIDE_EFFECTS__ */
function getDotPath(issue) {
	if (issue.path) {
		let key = "";
		for (const item of issue.path) if (typeof item.key === "string" || typeof item.key === "number") if (key) key += `.${item.key}`;
		else key += item.key;
		else return null;
		return key;
	}
	return null;
}

//#endregion
//#region src/utils/isOfKind/isOfKind.ts
/**
* A generic type guard to check the kind of an object.
*
* @param kind The kind to check for.
* @param object The object to check.
*
* @returns Whether it matches.
*/
/* @__NO_SIDE_EFFECTS__ */
function isOfKind(kind, object$1) {
	return object$1.kind === kind;
}

//#endregion
//#region src/utils/isOfType/isOfType.ts
/**
* A generic type guard to check the type of an object.
*
* @param type The type to check for.
* @param object The object to check.
*
* @returns Whether it matches.
*/
/* @__NO_SIDE_EFFECTS__ */
function isOfType(type, object$1) {
	return object$1.type === type;
}

//#endregion
//#region src/utils/isValiError/isValiError.ts
/**
* A type guard to check if an error is a ValiError.
*
* @param error The error to check.
*
* @returns Whether its a ValiError.
*/
/* @__NO_SIDE_EFFECTS__ */
function isValiError(error) {
	return error instanceof ValiError;
}

//#endregion
//#region src/utils/ValiError/ValiError.ts
/**
* A Valibot error with useful information.
*/
var ValiError = class extends Error {
	/**
	* Creates a Valibot error with useful information.
	*
	* @param issues The error issues.
	*/
	constructor(issues) {
		super(issues[0].message);
		this.name = "ValiError";
		this.issues = issues;
	}
};

//#endregion
//#region src/actions/args/args.ts
/* @__NO_SIDE_EFFECTS__ */
function args(schema) {
	return {
		kind: "transformation",
		type: "args",
		reference: args,
		async: false,
		schema,
		"~run"(dataset, config$1) {
			const func = dataset.value;
			dataset.value = (...args_) => {
				const argsDataset = this.schema["~run"]({ value: args_ }, config$1);
				if (argsDataset.issues) throw new ValiError(argsDataset.issues);
				return func(...argsDataset.value);
			};
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/args/argsAsync.ts
/* @__NO_SIDE_EFFECTS__ */
function argsAsync(schema) {
	return {
		kind: "transformation",
		type: "args",
		reference: argsAsync,
		async: false,
		schema,
		"~run"(dataset, config$1) {
			const func = dataset.value;
			dataset.value = async (...args$1) => {
				const argsDataset = await schema["~run"]({ value: args$1 }, config$1);
				if (argsDataset.issues) throw new ValiError(argsDataset.issues);
				return func(...argsDataset.value);
			};
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/await/awaitAsync.ts
/**
* Creates an await transformation action.
*
* @returns An await action.
*/
/* @__NO_SIDE_EFFECTS__ */
function awaitAsync() {
	return {
		kind: "transformation",
		type: "await",
		reference: awaitAsync,
		async: true,
		async "~run"(dataset) {
			dataset.value = await dataset.value;
			return dataset;
		}
	};
}

//#endregion
//#region src/regex.ts
/**
* [Base64](https://en.wikipedia.org/wiki/Base64) regex.
*/
const BASE64_REGEX = /^(?:[\da-z+/]{4})*(?:[\da-z+/]{2}==|[\da-z+/]{3}=)?$/iu;
/**
* [BIC](https://en.wikipedia.org/wiki/ISO_9362) regex.
*/
const BIC_REGEX = /^[A-Z]{6}(?!00)[\dA-Z]{2}(?:[\dA-Z]{3})?$/u;
/**
* [Cuid2](https://github.com/paralleldrive/cuid2) regex.
*/
const CUID2_REGEX = /^[a-z][\da-z]*$/u;
/**
* [Decimal](https://en.wikipedia.org/wiki/Decimal) regex.
*/
const DECIMAL_REGEX = /^[+-]?(?:\d*\.)?\d+$/u;
/**
* [Digits](https://en.wikipedia.org/wiki/Numerical_digit) regex.
*/
const DIGITS_REGEX = /^\d+$/u;
/**
* [Domain name](https://en.wikipedia.org/wiki/Domain_name) regex.
*
* Hint: We decided against the `i` flag for better JSON Schema compatibility.
* ASCII-only validation. Internationalized domain names (IDNs) are not
* supported, including Punycode-encoded labels.
*/
const DOMAIN_REGEX = /^(?=.{1,253}$)(?:(?![Xx][Nn]--)[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$/u;
/**
* [Email address](https://en.wikipedia.org/wiki/Email_address) regex.
*/
const EMAIL_REGEX = /^[\w+-]+(?:\.[\w+-]+)*@[\da-z]+(?:[.-][\da-z]+)*\.[a-z]{2,}$/iu;
/**
* Emoji regex from [emoji-regex-xs](https://github.com/slevithan/emoji-regex-xs) v1.0.0 (MIT license).
*
* Hint: We decided against the newer `/^\p{RGI_Emoji}+$/v` regex because it is
* not supported in older runtimes and does not match all emoji.
*/
const EMOJI_REGEX = /^(?:[\u{1F1E6}-\u{1F1FF}]{2}|\u{1F3F4}[\u{E0061}-\u{E007A}]{2}[\u{E0030}-\u{E0039}\u{E0061}-\u{E007A}]{1,3}\u{E007F}|(?:\p{Emoji}\uFE0F\u20E3?|\p{Emoji_Modifier_Base}\p{Emoji_Modifier}?|(?![\p{Emoji_Modifier_Base}\u{1F1E6}-\u{1F1FF}])\p{Emoji_Presentation})(?:\u200D(?:\p{Emoji}\uFE0F\u20E3?|\p{Emoji_Modifier_Base}\p{Emoji_Modifier}?|(?![\p{Emoji_Modifier_Base}\u{1F1E6}-\u{1F1FF}])\p{Emoji_Presentation}))*)+$/u;
/**
* [Hexadecimal](https://en.wikipedia.org/wiki/Hexadecimal) regex.
*
* Hint: We decided against the `i` flag for better JSON Schema compatibility.
*/
const HEXADECIMAL_REGEX = /^(?:0[hx])?[\da-fA-F]+$/u;
/**
* [Hex color](https://en.wikipedia.org/wiki/Web_colors#Hex_triplet) regex.
*
* Hint: We decided against the `i` flag for better JSON Schema compatibility.
*/
const HEX_COLOR_REGEX = /^#(?:[\da-fA-F]{3,4}|[\da-fA-F]{6}|[\da-fA-F]{8})$/u;
/**
* [IMEI](https://en.wikipedia.org/wiki/International_Mobile_Equipment_Identity) regex.
*/
const IMEI_REGEX = /^\d{15}$|^\d{2}-\d{6}-\d{6}-\d$/u;
/**
* [IPv4](https://en.wikipedia.org/wiki/IPv4) regex.
*/
const IPV4_REGEX = /^(?:(?:[1-9]|1\d|2[0-4])?\d|25[0-5])(?:\.(?:(?:[1-9]|1\d|2[0-4])?\d|25[0-5])){3}$/u;
/**
* [IPv6](https://en.wikipedia.org/wiki/IPv6) regex.
*/
const IPV6_REGEX = /^(?:(?:[\da-f]{1,4}:){7}[\da-f]{1,4}|(?:[\da-f]{1,4}:){1,7}:|(?:[\da-f]{1,4}:){1,6}:[\da-f]{1,4}|(?:[\da-f]{1,4}:){1,5}(?::[\da-f]{1,4}){1,2}|(?:[\da-f]{1,4}:){1,4}(?::[\da-f]{1,4}){1,3}|(?:[\da-f]{1,4}:){1,3}(?::[\da-f]{1,4}){1,4}|(?:[\da-f]{1,4}:){1,2}(?::[\da-f]{1,4}){1,5}|[\da-f]{1,4}:(?::[\da-f]{1,4}){1,6}|:(?:(?::[\da-f]{1,4}){1,7}|:)|fe80:(?::[\da-f]{0,4}){0,4}%[\da-z]+|::(?:f{4}(?::0{1,4})?:)?(?:(?:25[0-5]|(?:2[0-4]|1?\d)?\d)\.){3}(?:25[0-5]|(?:2[0-4]|1?\d)?\d)|(?:[\da-f]{1,4}:){1,4}:(?:(?:25[0-5]|(?:2[0-4]|1?\d)?\d)\.){3}(?:25[0-5]|(?:2[0-4]|1?\d)?\d))$/iu;
/**
* [IP](https://en.wikipedia.org/wiki/IP_address) regex.
*/
const IP_REGEX = /^(?:(?:[1-9]|1\d|2[0-4])?\d|25[0-5])(?:\.(?:(?:[1-9]|1\d|2[0-4])?\d|25[0-5])){3}$|^(?:(?:[\da-f]{1,4}:){7}[\da-f]{1,4}|(?:[\da-f]{1,4}:){1,7}:|(?:[\da-f]{1,4}:){1,6}:[\da-f]{1,4}|(?:[\da-f]{1,4}:){1,5}(?::[\da-f]{1,4}){1,2}|(?:[\da-f]{1,4}:){1,4}(?::[\da-f]{1,4}){1,3}|(?:[\da-f]{1,4}:){1,3}(?::[\da-f]{1,4}){1,4}|(?:[\da-f]{1,4}:){1,2}(?::[\da-f]{1,4}){1,5}|[\da-f]{1,4}:(?::[\da-f]{1,4}){1,6}|:(?:(?::[\da-f]{1,4}){1,7}|:)|fe80:(?::[\da-f]{0,4}){0,4}%[\da-z]+|::(?:f{4}(?::0{1,4})?:)?(?:(?:25[0-5]|(?:2[0-4]|1?\d)?\d)\.){3}(?:25[0-5]|(?:2[0-4]|1?\d)?\d)|(?:[\da-f]{1,4}:){1,4}:(?:(?:25[0-5]|(?:2[0-4]|1?\d)?\d)\.){3}(?:25[0-5]|(?:2[0-4]|1?\d)?\d))$/iu;
/**
* [ISO 8601](https://en.wikipedia.org/wiki/ISO_8601) date regex.
*/
const ISO_DATE_REGEX = /^\d{4}-(?:0[1-9]|1[0-2])-(?:[12]\d|0[1-9]|3[01])$/u;
/**
* [ISO 8601](https://en.wikipedia.org/wiki/ISO_8601) date-time regex.
*/
const ISO_DATE_TIME_REGEX = /^\d{4}-(?:0[1-9]|1[0-2])-(?:[12]\d|0[1-9]|3[01])[T ](?:0\d|1\d|2[0-3]):[0-5]\d$/u;
/**
* [ISO 8601](https://en.wikipedia.org/wiki/ISO_8601) time regex.
*/
const ISO_TIME_REGEX = /^(?:0\d|1\d|2[0-3]):[0-5]\d$/u;
/**
* [ISO 8601](https://en.wikipedia.org/wiki/ISO_8601) time with seconds regex.
*/
const ISO_TIME_SECOND_REGEX = /^(?:0\d|1\d|2[0-3])(?::[0-5]\d){2}$/u;
/**
* [ISO 8601](https://en.wikipedia.org/wiki/ISO_8601) timestamp regex. Allows a
* space as a date/time separator and an optional space before the UTC offset.
*/
const ISO_TIMESTAMP_REGEX = /^\d{4}-(?:0[1-9]|1[0-2])-(?:[12]\d|0[1-9]|3[01])[T ](?:0\d|1\d|2[0-3])(?::[0-5]\d){2}(?:\.\d{1,9})?(?:Z| ?[+-](?:0\d|1\d|2[0-3])(?::?[0-5]\d)?)$/u;
/**
* [ISO 8601](https://en.wikipedia.org/wiki/ISO_8601) week regex.
*/
const ISO_WEEK_REGEX = /^\d{4}-W(?:0[1-9]|[1-4]\d|5[0-3])$/u;
/**
* [JWS compact serialization](https://datatracker.ietf.org/doc/html/rfc7515#section-3.1)
* regex.
*
* Hint: Empty payload and signature segments are allowed because the
* Base64URL-encoded representation of an empty octet sequence is an empty
* string.
*/
const JWS_COMPACT_REGEX = /^(?:[\w-]{2,3}|(?:[\w-]{4})+(?:[\w-]{2,3})?)\.(?:[\w-]{2,3}|(?:[\w-]{4})+(?:[\w-]{2,3})?)?\.(?:[\w-]{2,3}|(?:[\w-]{4})+(?:[\w-]{2,3})?)?$/u;
/**
* [ISRC](https://en.wikipedia.org/wiki/International_Standard_Recording_Code) regex.
*/
const ISRC_REGEX = /^(?:[A-Z]{2}[A-Z\d]{3}\d{7}|[A-Z]{2}-[A-Z\d]{3}-\d{2}-\d{5})$/u;
/**
* [MAC](https://en.wikipedia.org/wiki/MAC_address) 48 bit regex.
*
* Hint: We decided against the `i` flag for better JSON Schema compatibility.
*/
const MAC48_REGEX = /^(?:[\da-fA-F]{2}:){5}[\da-fA-F]{2}$|^(?:[\da-fA-F]{2}-){5}[\da-fA-F]{2}$|^(?:[\da-fA-F]{4}\.){2}[\da-fA-F]{4}$/u;
/**
* [MAC](https://en.wikipedia.org/wiki/MAC_address) 64 bit regex.
*
* Hint: We decided against the `i` flag for better JSON Schema compatibility.
*/
const MAC64_REGEX = /^(?:[\da-fA-F]{2}:){7}[\da-fA-F]{2}$|^(?:[\da-fA-F]{2}-){7}[\da-fA-F]{2}$|^(?:[\da-fA-F]{4}\.){3}[\da-fA-F]{4}$|^(?:[\da-fA-F]{4}:){3}[\da-fA-F]{4}$/u;
/**
* [MAC](https://en.wikipedia.org/wiki/MAC_address) regex.
*
* Hint: We decided against the `i` flag for better JSON Schema compatibility.
*/
const MAC_REGEX = /^(?:[\da-fA-F]{2}:){5}[\da-fA-F]{2}$|^(?:[\da-fA-F]{2}-){5}[\da-fA-F]{2}$|^(?:[\da-fA-F]{4}\.){2}[\da-fA-F]{4}$|^(?:[\da-fA-F]{2}:){7}[\da-fA-F]{2}$|^(?:[\da-fA-F]{2}-){7}[\da-fA-F]{2}$|^(?:[\da-fA-F]{4}\.){3}[\da-fA-F]{4}$|^(?:[\da-fA-F]{4}:){3}[\da-fA-F]{4}$/u;
/**
* [Nano ID](https://github.com/ai/nanoid) regex.
*/
const NANO_ID_REGEX = /^[\w-]+$/u;
/**
* [Octal](https://en.wikipedia.org/wiki/Octal) regex.
*/
const OCTAL_REGEX = /^(?:0o)?[0-7]+$/u;
/**
* [RFC 5322 email address](https://datatracker.ietf.org/doc/html/rfc5322#section-3.4.1) regex.
*
* Hint: This regex was taken from the [HTML Living Standard Specification](https://html.spec.whatwg.org/multipage/input.html#valid-e-mail-address) and does not perfectly represent RFC 5322.
*/
const RFC_EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+\/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
/**
* [Slug](https://en.wikipedia.org/wiki/Clean_URL#Slug) regex.
*/
const SLUG_REGEX = /^[\da-z]+(?:[-_][\da-z]+)*$/u;
/**
* [ULID](https://github.com/ulid/spec) regex.
*
* Hint: We decided against the `i` flag for better JSON Schema compatibility.
*/
const ULID_REGEX = /^[\da-hjkmnp-tv-zA-HJKMNP-TV-Z]{26}$/u;
/**
* [UUID](https://en.wikipedia.org/wiki/Universally_unique_identifier) regex.
*/
const UUID_REGEX = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/iu;

//#endregion
//#region src/actions/base64/base64.ts
/* @__NO_SIDE_EFFECTS__ */
function base64(message$1) {
	return {
		kind: "validation",
		type: "base64",
		reference: base64,
		async: false,
		expects: null,
		requirement: BASE64_REGEX,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement.test(dataset.value)) _addIssue(this, "Base64", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/bic/bic.ts
/* @__NO_SIDE_EFFECTS__ */
function bic(message$1) {
	return {
		kind: "validation",
		type: "bic",
		reference: bic,
		async: false,
		expects: null,
		requirement: BIC_REGEX,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement.test(dataset.value)) _addIssue(this, "BIC", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/brand/brand.ts
/**
* Creates a brand transformation action.
*
* @param name The brand name.
*
* @returns A brand action.
*/
/* @__NO_SIDE_EFFECTS__ */
function brand(name) {
	return {
		kind: "transformation",
		type: "brand",
		reference: brand,
		async: false,
		name,
		"~run"(dataset) {
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/bytes/bytes.ts
/* @__NO_SIDE_EFFECTS__ */
function bytes(requirement, message$1) {
	return {
		kind: "validation",
		type: "bytes",
		reference: bytes,
		async: false,
		expects: `${requirement}`,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed) {
				const length$1 = /* @__PURE__ */ _getByteCount(dataset.value);
				if (length$1 !== this.requirement) _addIssue(this, "bytes", dataset, config$1, { received: `${length$1}` });
			}
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/check/check.ts
/* @__NO_SIDE_EFFECTS__ */
function check(requirement, message$1) {
	return {
		kind: "validation",
		type: "check",
		reference: check,
		async: false,
		expects: null,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement(dataset.value)) _addIssue(this, "input", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/check/checkAsync.ts
/* @__NO_SIDE_EFFECTS__ */
function checkAsync(requirement, message$1) {
	return {
		kind: "validation",
		type: "check",
		reference: checkAsync,
		async: true,
		expects: null,
		requirement,
		message: message$1,
		async "~run"(dataset, config$1) {
			if (dataset.typed && !await this.requirement(dataset.value)) _addIssue(this, "input", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/checkItems/checkItems.ts
/* @__NO_SIDE_EFFECTS__ */
function checkItems(requirement, message$1) {
	return {
		kind: "validation",
		type: "check_items",
		reference: checkItems,
		async: false,
		expects: null,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed) for (let index = 0; index < dataset.value.length; index++) {
				const item = dataset.value[index];
				if (!this.requirement(item, index, dataset.value)) _addIssue(this, "item", dataset, config$1, {
					input: item,
					path: [{
						type: "array",
						origin: "value",
						input: dataset.value,
						key: index,
						value: item
					}]
				});
			}
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/checkItems/checkItemsAsync.ts
/* @__NO_SIDE_EFFECTS__ */
function checkItemsAsync(requirement, message$1) {
	return {
		kind: "validation",
		type: "check_items",
		reference: checkItemsAsync,
		async: true,
		expects: null,
		requirement,
		message: message$1,
		async "~run"(dataset, config$1) {
			if (dataset.typed) {
				const requirementResults = await Promise.all(dataset.value.map(this.requirement));
				for (let index = 0; index < dataset.value.length; index++) if (!requirementResults[index]) {
					const item = dataset.value[index];
					_addIssue(this, "item", dataset, config$1, {
						input: item,
						path: [{
							type: "array",
							origin: "value",
							input: dataset.value,
							key: index,
							value: item
						}]
					});
				}
			}
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/creditCard/creditCard.ts
/**
* Credit card regex.
*/
const CREDIT_CARD_REGEX = /^(?:\d{13,19}|\d{4}(?: \d{3,6}){2,4}|\d{4}(?:-\d{3,6}){2,4})$/u;
/**
* Sanitize regex.
*/
const SANITIZE_REGEX = /[- ]/gu;
/**
* Provider regex list.
*/
const PROVIDER_REGEX_LIST = [
	/^3[47]\d{13}$/u,
	/^3(?:0[0-5]|[68]\d)\d{11,13}$/u,
	/^6(?:011|5\d{2})\d{12,15}$/u,
	/^(?:2131|1800|35\d{3})\d{11}$/u,
	/^5[1-5]\d{2}|(?:222\d|22[3-9]\d|2[3-6]\d{2}|27[01]\d|2720)\d{12}$/u,
	/^(?:6[27]\d{14,17}|81\d{14,17})$/u,
	/^4\d{12}(?:\d{3,6})?$/u
];
/* @__NO_SIDE_EFFECTS__ */
function creditCard(message$1) {
	return {
		kind: "validation",
		type: "credit_card",
		reference: creditCard,
		async: false,
		expects: null,
		requirement(input) {
			let sanitized;
			return CREDIT_CARD_REGEX.test(input) && (sanitized = input.replace(SANITIZE_REGEX, "")) && PROVIDER_REGEX_LIST.some((regex$1) => regex$1.test(sanitized)) && /* @__PURE__ */ _isLuhnAlgo(sanitized);
		},
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement(dataset.value)) _addIssue(this, "credit card", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/cuid2/cuid2.ts
/* @__NO_SIDE_EFFECTS__ */
function cuid2(message$1) {
	return {
		kind: "validation",
		type: "cuid2",
		reference: cuid2,
		async: false,
		expects: null,
		requirement: CUID2_REGEX,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement.test(dataset.value)) _addIssue(this, "Cuid2", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/decimal/decimal.ts
/* @__NO_SIDE_EFFECTS__ */
function decimal(message$1) {
	return {
		kind: "validation",
		type: "decimal",
		reference: decimal,
		async: false,
		expects: null,
		requirement: DECIMAL_REGEX,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement.test(dataset.value)) _addIssue(this, "decimal", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/description/description.ts
/**
* Creates a description metadata action.
*
* @param description_ The description text.
*
* @returns A description action.
*/
/* @__NO_SIDE_EFFECTS__ */
function description(description_) {
	return {
		kind: "metadata",
		type: "description",
		reference: description,
		description: description_
	};
}

//#endregion
//#region src/actions/digits/digits.ts
/* @__NO_SIDE_EFFECTS__ */
function digits(message$1) {
	return {
		kind: "validation",
		type: "digits",
		reference: digits,
		async: false,
		expects: null,
		requirement: DIGITS_REGEX,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement.test(dataset.value)) _addIssue(this, "digits", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/domain/domain.ts
/* @__NO_SIDE_EFFECTS__ */
function domain(message$1) {
	return {
		kind: "validation",
		type: "domain",
		reference: domain,
		expects: null,
		async: false,
		requirement: DOMAIN_REGEX,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement.test(dataset.value)) _addIssue(this, "domain", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/email/email.ts
/* @__NO_SIDE_EFFECTS__ */
function email(message$1) {
	return {
		kind: "validation",
		type: "email",
		reference: email,
		expects: null,
		async: false,
		requirement: EMAIL_REGEX,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement.test(dataset.value)) _addIssue(this, "email", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/emoji/emoji.ts
/* @__NO_SIDE_EFFECTS__ */
function emoji(message$1) {
	return {
		kind: "validation",
		type: "emoji",
		reference: emoji,
		async: false,
		expects: null,
		requirement: EMOJI_REGEX,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement.test(dataset.value)) _addIssue(this, "emoji", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/empty/empty.ts
/* @__NO_SIDE_EFFECTS__ */
function empty(message$1) {
	return {
		kind: "validation",
		type: "empty",
		reference: empty,
		async: false,
		expects: "0",
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && dataset.value.length > 0) _addIssue(this, "length", dataset, config$1, { received: `${dataset.value.length}` });
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/endsWith/endsWith.ts
/* @__NO_SIDE_EFFECTS__ */
function endsWith(requirement, message$1) {
	return {
		kind: "validation",
		type: "ends_with",
		reference: endsWith,
		async: false,
		expects: `"${requirement}"`,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !dataset.value.endsWith(this.requirement)) _addIssue(this, "end", dataset, config$1, { received: `"${dataset.value.slice(-this.requirement.length)}"` });
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/entries/entries.ts
/* @__NO_SIDE_EFFECTS__ */
function entries(requirement, message$1) {
	return {
		kind: "validation",
		type: "entries",
		reference: entries,
		async: false,
		expects: `${requirement}`,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (!dataset.typed) return dataset;
			const count = Object.keys(dataset.value).length;
			if (dataset.typed && count !== this.requirement) _addIssue(this, "entries", dataset, config$1, { received: `${count}` });
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/everyItem/everyItem.ts
/* @__NO_SIDE_EFFECTS__ */
function everyItem(requirement, message$1) {
	return {
		kind: "validation",
		type: "every_item",
		reference: everyItem,
		async: false,
		expects: null,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !dataset.value.every(this.requirement)) _addIssue(this, "item", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/examples/examples.ts
/**
* Creates an examples metadata action.
*
* @param examples_ The examples.
*
* @returns An examples action.
*
* @beta
*/
/* @__NO_SIDE_EFFECTS__ */
function examples(examples_) {
	return {
		kind: "metadata",
		type: "examples",
		reference: examples,
		examples: examples_
	};
}

//#endregion
//#region src/actions/excludes/excludes.ts
/* @__NO_SIDE_EFFECTS__ */
function excludes(requirement, message$1) {
	const received = /* @__PURE__ */ _stringify(requirement);
	return {
		kind: "validation",
		type: "excludes",
		reference: excludes,
		async: false,
		expects: `!${received}`,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && dataset.value.includes(this.requirement)) _addIssue(this, "content", dataset, config$1, { received });
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/filterItems/filterItems.ts
/* @__NO_SIDE_EFFECTS__ */
function filterItems(operation) {
	return {
		kind: "transformation",
		type: "filter_items",
		reference: filterItems,
		async: false,
		operation,
		"~run"(dataset) {
			dataset.value = dataset.value.filter(this.operation);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/findItem/findItem.ts
/* @__NO_SIDE_EFFECTS__ */
function findItem(operation) {
	return {
		kind: "transformation",
		type: "find_item",
		reference: findItem,
		async: false,
		operation,
		"~run"(dataset) {
			dataset.value = dataset.value.find(this.operation);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/finite/finite.ts
/* @__NO_SIDE_EFFECTS__ */
function finite$1(message$1) {
	return {
		kind: "validation",
		type: "finite",
		reference: finite$1,
		async: false,
		expects: null,
		requirement: Number.isFinite,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement(dataset.value)) _addIssue(this, "finite", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/flavor/flavor.ts
/**
* Creates a flavor transformation action.
*
* @param name The flavor name.
*
* @returns A flavor action.
*
* @beta
*/
/* @__NO_SIDE_EFFECTS__ */
function flavor(name) {
	return {
		kind: "transformation",
		type: "flavor",
		reference: flavor,
		async: false,
		name,
		"~run"(dataset) {
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/graphemes/graphemes.ts
/* @__NO_SIDE_EFFECTS__ */
function graphemes(requirement, message$1) {
	return {
		kind: "validation",
		type: "graphemes",
		reference: graphemes,
		async: false,
		expects: `${requirement}`,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed) {
				const count = /* @__PURE__ */ _getGraphemeCount(dataset.value);
				if (count !== this.requirement) _addIssue(this, "graphemes", dataset, config$1, { received: `${count}` });
			}
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/gtValue/gtValue.ts
/* @__NO_SIDE_EFFECTS__ */
function gtValue(requirement, message$1) {
	return {
		kind: "validation",
		type: "gt_value",
		reference: gtValue,
		async: false,
		expects: `>${requirement instanceof Date ? requirement.toJSON() : /* @__PURE__ */ _stringify(requirement)}`,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !(dataset.value > this.requirement)) _addIssue(this, "value", dataset, config$1, { received: dataset.value instanceof Date ? dataset.value.toJSON() : /* @__PURE__ */ _stringify(dataset.value) });
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/guard/guard.ts
/* @__NO_SIDE_EFFECTS__ */
function guard(requirement, message$1) {
	return {
		kind: "transformation",
		type: "guard",
		reference: guard,
		async: false,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement(dataset.value)) {
				_addIssue(this, "input", dataset, config$1);
				dataset.typed = false;
			}
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/hash/hash.ts
/**
* Hash lengths object.
*/
const HASH_LENGTHS = {
	md4: 32,
	md5: 32,
	sha1: 40,
	sha256: 64,
	sha384: 96,
	sha512: 128,
	ripemd128: 32,
	ripemd160: 40,
	tiger128: 32,
	tiger160: 40,
	tiger192: 48,
	crc32: 8,
	crc32b: 8,
	adler32: 8
};
/* @__NO_SIDE_EFFECTS__ */
function hash(types, message$1) {
	return {
		kind: "validation",
		type: "hash",
		reference: hash,
		expects: null,
		async: false,
		requirement: RegExp(types.map((type) => `^[a-fA-F0-9]{${HASH_LENGTHS[type]}}$`).join("|"), "u"),
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement.test(dataset.value)) _addIssue(this, "hash", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/hexadecimal/hexadecimal.ts
/* @__NO_SIDE_EFFECTS__ */
function hexadecimal(message$1) {
	return {
		kind: "validation",
		type: "hexadecimal",
		reference: hexadecimal,
		async: false,
		expects: null,
		requirement: HEXADECIMAL_REGEX,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement.test(dataset.value)) _addIssue(this, "hexadecimal", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/hexColor/hexColor.ts
/* @__NO_SIDE_EFFECTS__ */
function hexColor(message$1) {
	return {
		kind: "validation",
		type: "hex_color",
		reference: hexColor,
		async: false,
		expects: null,
		requirement: HEX_COLOR_REGEX,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement.test(dataset.value)) _addIssue(this, "hex color", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/imei/imei.ts
/* @__NO_SIDE_EFFECTS__ */
function imei(message$1) {
	return {
		kind: "validation",
		type: "imei",
		reference: imei,
		async: false,
		expects: null,
		requirement(input) {
			return IMEI_REGEX.test(input) && /* @__PURE__ */ _isLuhnAlgo(input);
		},
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement(dataset.value)) _addIssue(this, "IMEI", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/includes/includes.ts
/* @__NO_SIDE_EFFECTS__ */
function includes(requirement, message$1) {
	const expects = /* @__PURE__ */ _stringify(requirement);
	return {
		kind: "validation",
		type: "includes",
		reference: includes,
		async: false,
		expects,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !dataset.value.includes(this.requirement)) _addIssue(this, "content", dataset, config$1, { received: `!${expects}` });
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/integer/integer.ts
/* @__NO_SIDE_EFFECTS__ */
function integer(message$1) {
	return {
		kind: "validation",
		type: "integer",
		reference: integer,
		async: false,
		expects: null,
		requirement: Number.isInteger,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement(dataset.value)) _addIssue(this, "integer", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/ip/ip.ts
/* @__NO_SIDE_EFFECTS__ */
function ip(message$1) {
	return {
		kind: "validation",
		type: "ip",
		reference: ip,
		async: false,
		expects: null,
		requirement: IP_REGEX,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement.test(dataset.value)) _addIssue(this, "IP", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/ipv4/ipv4.ts
/* @__NO_SIDE_EFFECTS__ */
function ipv4(message$1) {
	return {
		kind: "validation",
		type: "ipv4",
		reference: ipv4,
		async: false,
		expects: null,
		requirement: IPV4_REGEX,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement.test(dataset.value)) _addIssue(this, "IPv4", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/ipv6/ipv6.ts
/* @__NO_SIDE_EFFECTS__ */
function ipv6(message$1) {
	return {
		kind: "validation",
		type: "ipv6",
		reference: ipv6,
		async: false,
		expects: null,
		requirement: IPV6_REGEX,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement.test(dataset.value)) _addIssue(this, "IPv6", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/isbn/utils/_isIsbn10.ts
/**
* [Validates an ISBN-10](https://en.wikipedia.org/wiki/ISBN#ISBN-10_check_digits).
*
* @param input The input value.
*
* @returns `true` if the input is a valid ISBN-10, `false` otherwise.
*
* @internal
*/
function _isIsbn10(input) {
	const digits$1 = input.split("").map((c) => c === "X" ? 10 : parseInt(c));
	let sum = 0;
	for (let i = 0; i < 10; i++) sum += digits$1[i] * (10 - i);
	return sum % 11 === 0;
}

//#endregion
//#region src/actions/isbn/utils/_isIsbn13.ts
/**
* [Validates an ISBN-13](https://en.wikipedia.org/wiki/ISBN#ISBN-13_check_digit_calculation).
*
* @param input The input value.
*
* @returns `true` if the input is a valid ISBN-13, `false` otherwise.
*
* @internal
*/
function _isIsbn13(input) {
	const digits$1 = input.split("").map((c) => parseInt(c));
	let sum = 0;
	for (let i = 0; i < 13; i++) sum += digits$1[i] * (i % 2 === 0 ? 1 : 3);
	return sum % 10 === 0;
}

//#endregion
//#region src/actions/isbn/isbn.ts
/**
* ISBN separator regex.
*/
const ISBN_SEPARATOR_REGEX = /[- ]/gu;
/**
* ISBN-10 detection regex.
*/
const ISBN_10_DETECTION_REGEX = /^\d{9}[\dX]$/u;
/**
* ISBN-13 detection regex.
*/
const ISBN_13_DETECTION_REGEX = /^\d{13}$/u;
/* @__NO_SIDE_EFFECTS__ */
function isbn(message$1) {
	return {
		kind: "validation",
		type: "isbn",
		reference: isbn,
		async: false,
		expects: null,
		requirement(input) {
			const replacedInput = input.replace(ISBN_SEPARATOR_REGEX, "");
			if (ISBN_10_DETECTION_REGEX.test(replacedInput)) return _isIsbn10(replacedInput);
			else if (ISBN_13_DETECTION_REGEX.test(replacedInput)) return _isIsbn13(replacedInput);
			return false;
		},
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement(dataset.value)) _addIssue(this, "ISBN", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/isrc/isrc.ts
/* @__NO_SIDE_EFFECTS__ */
function isrc(message$1) {
	return {
		kind: "validation",
		type: "isrc",
		reference: isrc,
		async: false,
		expects: null,
		requirement: ISRC_REGEX,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement.test(dataset.value)) _addIssue(this, "ISRC", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/isoDate/isoDate.ts
/* @__NO_SIDE_EFFECTS__ */
function isoDate(message$1) {
	return {
		kind: "validation",
		type: "iso_date",
		reference: isoDate,
		async: false,
		expects: null,
		requirement: ISO_DATE_REGEX,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement.test(dataset.value)) _addIssue(this, "date", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/isoDateTime/isoDateTime.ts
/* @__NO_SIDE_EFFECTS__ */
function isoDateTime(message$1) {
	return {
		kind: "validation",
		type: "iso_date_time",
		reference: isoDateTime,
		async: false,
		expects: null,
		requirement: ISO_DATE_TIME_REGEX,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement.test(dataset.value)) _addIssue(this, "date-time", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/isoTime/isoTime.ts
/* @__NO_SIDE_EFFECTS__ */
function isoTime(message$1) {
	return {
		kind: "validation",
		type: "iso_time",
		reference: isoTime,
		async: false,
		expects: null,
		requirement: ISO_TIME_REGEX,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement.test(dataset.value)) _addIssue(this, "time", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/isoTimeSecond/isoTimeSecond.ts
/* @__NO_SIDE_EFFECTS__ */
function isoTimeSecond(message$1) {
	return {
		kind: "validation",
		type: "iso_time_second",
		reference: isoTimeSecond,
		async: false,
		expects: null,
		requirement: ISO_TIME_SECOND_REGEX,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement.test(dataset.value)) _addIssue(this, "time-second", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/isoTimestamp/isoTimestamp.ts
/* @__NO_SIDE_EFFECTS__ */
function isoTimestamp(message$1) {
	return {
		kind: "validation",
		type: "iso_timestamp",
		reference: isoTimestamp,
		async: false,
		expects: null,
		requirement: ISO_TIMESTAMP_REGEX,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement.test(dataset.value)) _addIssue(this, "timestamp", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/isoWeek/isoWeek.ts
/* @__NO_SIDE_EFFECTS__ */
function isoWeek(message$1) {
	return {
		kind: "validation",
		type: "iso_week",
		reference: isoWeek,
		async: false,
		expects: null,
		requirement: ISO_WEEK_REGEX,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement.test(dataset.value)) _addIssue(this, "week", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/jwsCompact/jwsCompact.ts
/* @__NO_SIDE_EFFECTS__ */
function jwsCompact(message$1) {
	return {
		kind: "validation",
		type: "jws_compact",
		reference: jwsCompact,
		async: false,
		expects: null,
		requirement: JWS_COMPACT_REGEX,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement.test(dataset.value)) _addIssue(this, "JWS compact", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/length/length.ts
/* @__NO_SIDE_EFFECTS__ */
function length(requirement, message$1) {
	return {
		kind: "validation",
		type: "length",
		reference: length,
		async: false,
		expects: `${requirement}`,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && dataset.value.length !== this.requirement) _addIssue(this, "length", dataset, config$1, { received: `${dataset.value.length}` });
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/ltValue/ltValue.ts
/* @__NO_SIDE_EFFECTS__ */
function ltValue(requirement, message$1) {
	return {
		kind: "validation",
		type: "lt_value",
		reference: ltValue,
		async: false,
		expects: `<${requirement instanceof Date ? requirement.toJSON() : /* @__PURE__ */ _stringify(requirement)}`,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !(dataset.value < this.requirement)) _addIssue(this, "value", dataset, config$1, { received: dataset.value instanceof Date ? dataset.value.toJSON() : /* @__PURE__ */ _stringify(dataset.value) });
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/mac/mac.ts
/* @__NO_SIDE_EFFECTS__ */
function mac(message$1) {
	return {
		kind: "validation",
		type: "mac",
		reference: mac,
		async: false,
		expects: null,
		requirement: MAC_REGEX,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement.test(dataset.value)) _addIssue(this, "MAC", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/mac48/mac48.ts
/* @__NO_SIDE_EFFECTS__ */
function mac48(message$1) {
	return {
		kind: "validation",
		type: "mac48",
		reference: mac48,
		async: false,
		expects: null,
		requirement: MAC48_REGEX,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement.test(dataset.value)) _addIssue(this, "48-bit MAC", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/mac64/mac64.ts
/* @__NO_SIDE_EFFECTS__ */
function mac64(message$1) {
	return {
		kind: "validation",
		type: "mac64",
		reference: mac64,
		async: false,
		expects: null,
		requirement: MAC64_REGEX,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement.test(dataset.value)) _addIssue(this, "64-bit MAC", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/mapItems/mapItems.ts
/* @__NO_SIDE_EFFECTS__ */
function mapItems(operation) {
	return {
		kind: "transformation",
		type: "map_items",
		reference: mapItems,
		async: false,
		operation,
		"~run"(dataset) {
			dataset.value = dataset.value.map(this.operation);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/maxBytes/maxBytes.ts
/* @__NO_SIDE_EFFECTS__ */
function maxBytes(requirement, message$1) {
	return {
		kind: "validation",
		type: "max_bytes",
		reference: maxBytes,
		async: false,
		expects: `<=${requirement}`,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed) {
				const length$1 = /* @__PURE__ */ _getByteCount(dataset.value);
				if (length$1 > this.requirement) _addIssue(this, "bytes", dataset, config$1, { received: `${length$1}` });
			}
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/maxEntries/maxEntries.ts
/* @__NO_SIDE_EFFECTS__ */
function maxEntries(requirement, message$1) {
	return {
		kind: "validation",
		type: "max_entries",
		reference: maxEntries,
		async: false,
		expects: `<=${requirement}`,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (!dataset.typed) return dataset;
			const count = Object.keys(dataset.value).length;
			if (dataset.typed && count > this.requirement) _addIssue(this, "entries", dataset, config$1, { received: `${count}` });
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/maxGraphemes/maxGraphemes.ts
/* @__NO_SIDE_EFFECTS__ */
function maxGraphemes(requirement, message$1) {
	return {
		kind: "validation",
		type: "max_graphemes",
		reference: maxGraphemes,
		async: false,
		expects: `<=${requirement}`,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed) {
				const count = /* @__PURE__ */ _getGraphemeCount(dataset.value);
				if (count > this.requirement) _addIssue(this, "graphemes", dataset, config$1, { received: `${count}` });
			}
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/maxLength/maxLength.ts
/* @__NO_SIDE_EFFECTS__ */
function maxLength(requirement, message$1) {
	return {
		kind: "validation",
		type: "max_length",
		reference: maxLength,
		async: false,
		expects: `<=${requirement}`,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && dataset.value.length > this.requirement) _addIssue(this, "length", dataset, config$1, { received: `${dataset.value.length}` });
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/maxSize/maxSize.ts
/* @__NO_SIDE_EFFECTS__ */
function maxSize(requirement, message$1) {
	return {
		kind: "validation",
		type: "max_size",
		reference: maxSize,
		async: false,
		expects: `<=${requirement}`,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && dataset.value.size > this.requirement) _addIssue(this, "size", dataset, config$1, { received: `${dataset.value.size}` });
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/maxValue/maxValue.ts
/* @__NO_SIDE_EFFECTS__ */
function maxValue(requirement, message$1) {
	return {
		kind: "validation",
		type: "max_value",
		reference: maxValue,
		async: false,
		expects: `<=${requirement instanceof Date ? requirement.toJSON() : /* @__PURE__ */ _stringify(requirement)}`,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !(dataset.value <= this.requirement)) _addIssue(this, "value", dataset, config$1, { received: dataset.value instanceof Date ? dataset.value.toJSON() : /* @__PURE__ */ _stringify(dataset.value) });
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/maxWords/maxWords.ts
/* @__NO_SIDE_EFFECTS__ */
function maxWords(locales, requirement, message$1) {
	return {
		kind: "validation",
		type: "max_words",
		reference: maxWords,
		async: false,
		expects: `<=${requirement}`,
		locales,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed) {
				const count = /* @__PURE__ */ _getWordCount(this.locales, dataset.value);
				if (count > this.requirement) _addIssue(this, "words", dataset, config$1, { received: `${count}` });
			}
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/metadata/metadata.ts
/**
* Creates a custom metadata action.
*
* @param metadata_ The metadata object.
*
* @returns A metadata action.
*/
/* @__NO_SIDE_EFFECTS__ */
function metadata(metadata_) {
	return {
		kind: "metadata",
		type: "metadata",
		reference: metadata,
		metadata: metadata_
	};
}

//#endregion
//#region src/actions/mimeType/mimeType.ts
/* @__NO_SIDE_EFFECTS__ */
function mimeType(requirement, message$1) {
	return {
		kind: "validation",
		type: "mime_type",
		reference: mimeType,
		async: false,
		expects: /* @__PURE__ */ _joinExpects(requirement.map((option) => `"${option}"`), "|"),
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement.includes(dataset.value.type)) _addIssue(this, "MIME type", dataset, config$1, { received: `"${dataset.value.type}"` });
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/minBytes/minBytes.ts
/* @__NO_SIDE_EFFECTS__ */
function minBytes(requirement, message$1) {
	return {
		kind: "validation",
		type: "min_bytes",
		reference: minBytes,
		async: false,
		expects: `>=${requirement}`,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed) {
				const length$1 = /* @__PURE__ */ _getByteCount(dataset.value);
				if (length$1 < this.requirement) _addIssue(this, "bytes", dataset, config$1, { received: `${length$1}` });
			}
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/minEntries/minEntries.ts
/* @__NO_SIDE_EFFECTS__ */
function minEntries(requirement, message$1) {
	return {
		kind: "validation",
		type: "min_entries",
		reference: minEntries,
		async: false,
		expects: `>=${requirement}`,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (!dataset.typed) return dataset;
			const count = Object.keys(dataset.value).length;
			if (dataset.typed && count < this.requirement) _addIssue(this, "entries", dataset, config$1, { received: `${count}` });
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/minGraphemes/minGraphemes.ts
/* @__NO_SIDE_EFFECTS__ */
function minGraphemes(requirement, message$1) {
	return {
		kind: "validation",
		type: "min_graphemes",
		reference: minGraphemes,
		async: false,
		expects: `>=${requirement}`,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed) {
				const count = /* @__PURE__ */ _getGraphemeCount(dataset.value);
				if (count < this.requirement) _addIssue(this, "graphemes", dataset, config$1, { received: `${count}` });
			}
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/minLength/minLength.ts
/* @__NO_SIDE_EFFECTS__ */
function minLength(requirement, message$1) {
	return {
		kind: "validation",
		type: "min_length",
		reference: minLength,
		async: false,
		expects: `>=${requirement}`,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && dataset.value.length < this.requirement) _addIssue(this, "length", dataset, config$1, { received: `${dataset.value.length}` });
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/minSize/minSize.ts
/* @__NO_SIDE_EFFECTS__ */
function minSize(requirement, message$1) {
	return {
		kind: "validation",
		type: "min_size",
		reference: minSize,
		async: false,
		expects: `>=${requirement}`,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && dataset.value.size < this.requirement) _addIssue(this, "size", dataset, config$1, { received: `${dataset.value.size}` });
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/minValue/minValue.ts
/* @__NO_SIDE_EFFECTS__ */
function minValue(requirement, message$1) {
	return {
		kind: "validation",
		type: "min_value",
		reference: minValue,
		async: false,
		expects: `>=${requirement instanceof Date ? requirement.toJSON() : /* @__PURE__ */ _stringify(requirement)}`,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !(dataset.value >= this.requirement)) _addIssue(this, "value", dataset, config$1, { received: dataset.value instanceof Date ? dataset.value.toJSON() : /* @__PURE__ */ _stringify(dataset.value) });
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/minWords/minWords.ts
/* @__NO_SIDE_EFFECTS__ */
function minWords(locales, requirement, message$1) {
	return {
		kind: "validation",
		type: "min_words",
		reference: minWords,
		async: false,
		expects: `>=${requirement}`,
		locales,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed) {
				const count = /* @__PURE__ */ _getWordCount(this.locales, dataset.value);
				if (count < this.requirement) _addIssue(this, "words", dataset, config$1, { received: `${count}` });
			}
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/multipleOf/multipleOf.ts
/* @__NO_SIDE_EFFECTS__ */
function multipleOf(requirement, message$1) {
	return {
		kind: "validation",
		type: "multiple_of",
		reference: multipleOf,
		async: false,
		expects: `%${requirement}`,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && dataset.value % this.requirement != 0) _addIssue(this, "multiple", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/nanoid/nanoid.ts
/* @__NO_SIDE_EFFECTS__ */
function nanoid(message$1) {
	return {
		kind: "validation",
		type: "nanoid",
		reference: nanoid,
		async: false,
		expects: null,
		requirement: NANO_ID_REGEX,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement.test(dataset.value)) _addIssue(this, "Nano ID", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/nonEmpty/nonEmpty.ts
/* @__NO_SIDE_EFFECTS__ */
function nonEmpty(message$1) {
	return {
		kind: "validation",
		type: "non_empty",
		reference: nonEmpty,
		async: false,
		expects: "!0",
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && dataset.value.length === 0) _addIssue(this, "length", dataset, config$1, { received: "0" });
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/normalize/normalize.ts
/* @__NO_SIDE_EFFECTS__ */
function normalize(form) {
	return {
		kind: "transformation",
		type: "normalize",
		reference: normalize,
		async: false,
		form,
		"~run"(dataset) {
			dataset.value = dataset.value.normalize(this.form);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/notBytes/notBytes.ts
/* @__NO_SIDE_EFFECTS__ */
function notBytes(requirement, message$1) {
	return {
		kind: "validation",
		type: "not_bytes",
		reference: notBytes,
		async: false,
		expects: `!${requirement}`,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed) {
				const length$1 = /* @__PURE__ */ _getByteCount(dataset.value);
				if (length$1 === this.requirement) _addIssue(this, "bytes", dataset, config$1, { received: `${length$1}` });
			}
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/notEntries/notEntries.ts
/* @__NO_SIDE_EFFECTS__ */
function notEntries(requirement, message$1) {
	return {
		kind: "validation",
		type: "not_entries",
		reference: notEntries,
		async: false,
		expects: `!${requirement}`,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (!dataset.typed) return dataset;
			const count = Object.keys(dataset.value).length;
			if (dataset.typed && count === this.requirement) _addIssue(this, "entries", dataset, config$1, { received: `${count}` });
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/notGraphemes/notGraphemes.ts
/* @__NO_SIDE_EFFECTS__ */
function notGraphemes(requirement, message$1) {
	return {
		kind: "validation",
		type: "not_graphemes",
		reference: notGraphemes,
		async: false,
		expects: `!${requirement}`,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed) {
				const count = /* @__PURE__ */ _getGraphemeCount(dataset.value);
				if (count === this.requirement) _addIssue(this, "graphemes", dataset, config$1, { received: `${count}` });
			}
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/notLength/notLength.ts
/* @__NO_SIDE_EFFECTS__ */
function notLength(requirement, message$1) {
	return {
		kind: "validation",
		type: "not_length",
		reference: notLength,
		async: false,
		expects: `!${requirement}`,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && dataset.value.length === this.requirement) _addIssue(this, "length", dataset, config$1, { received: `${dataset.value.length}` });
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/notSize/notSize.ts
/* @__NO_SIDE_EFFECTS__ */
function notSize(requirement, message$1) {
	return {
		kind: "validation",
		type: "not_size",
		reference: notSize,
		async: false,
		expects: `!${requirement}`,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && dataset.value.size === this.requirement) _addIssue(this, "size", dataset, config$1, { received: `${dataset.value.size}` });
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/notValue/notValue.ts
/* @__NO_SIDE_EFFECTS__ */
function notValue(requirement, message$1) {
	return {
		kind: "validation",
		type: "not_value",
		reference: notValue,
		async: false,
		expects: requirement instanceof Date ? `!${requirement.toJSON()}` : `!${/* @__PURE__ */ _stringify(requirement)}`,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && this.requirement <= dataset.value && this.requirement >= dataset.value) _addIssue(this, "value", dataset, config$1, { received: dataset.value instanceof Date ? dataset.value.toJSON() : /* @__PURE__ */ _stringify(dataset.value) });
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/notValues/notValues.ts
/* @__NO_SIDE_EFFECTS__ */
function notValues(requirement, message$1) {
	return {
		kind: "validation",
		type: "not_values",
		reference: notValues,
		async: false,
		expects: `!${/* @__PURE__ */ _joinExpects(requirement.map((value$1) => value$1 instanceof Date ? value$1.toJSON() : /* @__PURE__ */ _stringify(value$1)), "|")}`,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && this.requirement.some((value$1) => value$1 <= dataset.value && value$1 >= dataset.value)) _addIssue(this, "value", dataset, config$1, { received: dataset.value instanceof Date ? dataset.value.toJSON() : /* @__PURE__ */ _stringify(dataset.value) });
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/notWords/notWords.ts
/* @__NO_SIDE_EFFECTS__ */
function notWords(locales, requirement, message$1) {
	return {
		kind: "validation",
		type: "not_words",
		reference: notWords,
		async: false,
		expects: `!${requirement}`,
		locales,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed) {
				const count = /* @__PURE__ */ _getWordCount(this.locales, dataset.value);
				if (count === this.requirement) _addIssue(this, "words", dataset, config$1, { received: `${count}` });
			}
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/octal/octal.ts
/* @__NO_SIDE_EFFECTS__ */
function octal(message$1) {
	return {
		kind: "validation",
		type: "octal",
		reference: octal,
		async: false,
		expects: null,
		requirement: OCTAL_REGEX,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement.test(dataset.value)) _addIssue(this, "octal", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/parseBoolean/parseBoolean.ts
const TRUTHY = [
	true,
	1,
	"true",
	"1",
	"yes",
	"y",
	"on",
	"enabled"
];
const FALSY = [
	false,
	0,
	"false",
	"0",
	"no",
	"n",
	"off",
	"disabled"
];
/* @__NO_SIDE_EFFECTS__ */
function parseBoolean(config$1, message$1) {
	const normalize$1 = (v) => typeof v === "string" ? v.toLowerCase() : v;
	const truthyRaw = config$1?.truthy ?? TRUTHY;
	const falsyRaw = config$1?.falsy ?? FALSY;
	const truthy = config$1?.truthy ? config$1.truthy.map(normalize$1) : TRUTHY;
	const falsy = config$1?.falsy ? config$1.falsy.map(normalize$1) : FALSY;
	return {
		kind: "transformation",
		type: "parse_boolean",
		reference: parseBoolean,
		expects: /* @__PURE__ */ _joinExpects([...truthyRaw, ...falsyRaw].map(_stringify), "|"),
		config: config$1,
		message: message$1,
		async: false,
		"~run"(dataset, config$2) {
			const input = normalize$1(dataset.value);
			if (truthy.includes(input)) dataset.value = true;
			else if (falsy.includes(input)) dataset.value = false;
			else {
				_addIssue(this, "boolean", dataset, config$2);
				dataset.typed = false;
			}
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/parseJson/parseJson.ts
/* @__NO_SIDE_EFFECTS__ */
function parseJson(config$1, message$1) {
	return {
		kind: "transformation",
		type: "parse_json",
		reference: parseJson,
		config: config$1,
		message: message$1,
		async: false,
		"~run"(dataset, config$2) {
			try {
				dataset.value = JSON.parse(dataset.value, this.config?.reviver);
			} catch (error) {
				if (error instanceof Error) {
					_addIssue(this, "JSON", dataset, config$2, { received: `"${error.message}"` });
					dataset.typed = false;
				} else throw error;
			}
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/partialCheck/utils/_isPartiallyTyped/_isPartiallyTyped.ts
/**
* Checks if a dataset is partially typed.
*
* @param dataset The dataset to check.
* @param paths The paths to check.
*
* @returns Whether it is partially typed.
*
* @internal
*/
/* @__NO_SIDE_EFFECTS__ */
function _isPartiallyTyped(dataset, paths) {
	if (dataset.issues) for (const path of paths) for (const issue of dataset.issues) {
		let typed = false;
		const bound = Math.min(path.length, issue.path?.length ?? 0);
		for (let index = 0; index < bound; index++) if (path[index] !== issue.path[index].key && (path[index] !== "$" || issue.path[index].type !== "array")) {
			typed = true;
			break;
		}
		if (!typed) return false;
	}
	return true;
}

//#endregion
//#region src/actions/partialCheck/partialCheck.ts
/* @__NO_SIDE_EFFECTS__ */
function partialCheck(paths, requirement, message$1) {
	return {
		kind: "validation",
		type: "partial_check",
		reference: partialCheck,
		async: false,
		expects: null,
		paths,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if ((dataset.typed || /* @__PURE__ */ _isPartiallyTyped(dataset, paths)) && !this.requirement(dataset.value)) _addIssue(this, "input", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/partialCheck/partialCheckAsync.ts
/* @__NO_SIDE_EFFECTS__ */
function partialCheckAsync(paths, requirement, message$1) {
	return {
		kind: "validation",
		type: "partial_check",
		reference: partialCheckAsync,
		async: true,
		expects: null,
		paths,
		requirement,
		message: message$1,
		async "~run"(dataset, config$1) {
			if ((dataset.typed || /* @__PURE__ */ _isPartiallyTyped(dataset, paths)) && !await this.requirement(dataset.value)) _addIssue(this, "input", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/rawCheck/rawCheck.ts
/**
* Creates a raw check validation action.
*
* @param action The validation action.
*
* @returns A raw check action.
*/
/* @__NO_SIDE_EFFECTS__ */
function rawCheck(action) {
	return {
		kind: "validation",
		type: "raw_check",
		reference: rawCheck,
		async: false,
		expects: null,
		"~run"(dataset, config$1) {
			action({
				dataset,
				config: config$1,
				addIssue: (info) => _addIssue(this, info?.label ?? "input", dataset, config$1, info)
			});
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/rawCheck/rawCheckAsync.ts
/**
* Creates a raw check validation action.
*
* @param action The validation action.
*
* @returns A raw check action.
*/
/* @__NO_SIDE_EFFECTS__ */
function rawCheckAsync(action) {
	return {
		kind: "validation",
		type: "raw_check",
		reference: rawCheckAsync,
		async: true,
		expects: null,
		async "~run"(dataset, config$1) {
			await action({
				dataset,
				config: config$1,
				addIssue: (info) => _addIssue(this, info?.label ?? "input", dataset, config$1, info)
			});
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/rawTransform/rawTransform.ts
/**
* Creates a raw transformation action.
*
* @param action The transformation action.
*
* @returns A raw transform action.
*/
/* @__NO_SIDE_EFFECTS__ */
function rawTransform(action) {
	return {
		kind: "transformation",
		type: "raw_transform",
		reference: rawTransform,
		async: false,
		"~run"(dataset, config$1) {
			const output = action({
				dataset,
				config: config$1,
				addIssue: (info) => _addIssue(this, info?.label ?? "input", dataset, config$1, info),
				NEVER: null
			});
			if (dataset.issues) dataset.typed = false;
			else dataset.value = output;
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/rawTransform/rawTransformAsync.ts
/**
* Creates a raw transformation action.
*
* @param action The transformation action.
*
* @returns A raw transform action.
*/
/* @__NO_SIDE_EFFECTS__ */
function rawTransformAsync(action) {
	return {
		kind: "transformation",
		type: "raw_transform",
		reference: rawTransformAsync,
		async: true,
		async "~run"(dataset, config$1) {
			const output = await action({
				dataset,
				config: config$1,
				addIssue: (info) => _addIssue(this, info?.label ?? "input", dataset, config$1, info),
				NEVER: null
			});
			if (dataset.issues) dataset.typed = false;
			else dataset.value = output;
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/readonly/readonly.ts
/* @__NO_SIDE_EFFECTS__ */
function readonly() {
	return {
		kind: "transformation",
		type: "readonly",
		reference: readonly,
		async: false,
		"~run"(dataset) {
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/reduceItems/reduceItems.ts
/* @__NO_SIDE_EFFECTS__ */
function reduceItems(operation, initial) {
	return {
		kind: "transformation",
		type: "reduce_items",
		reference: reduceItems,
		async: false,
		operation,
		initial,
		"~run"(dataset) {
			dataset.value = dataset.value.reduce(this.operation, this.initial);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/regex/regex.ts
/* @__NO_SIDE_EFFECTS__ */
function regex(requirement, message$1) {
	return {
		kind: "validation",
		type: "regex",
		reference: regex,
		async: false,
		expects: `${requirement}`,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement.test(dataset.value)) _addIssue(this, "format", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/returns/returns.ts
/* @__NO_SIDE_EFFECTS__ */
function returns(schema) {
	return {
		kind: "transformation",
		type: "returns",
		reference: returns,
		async: false,
		schema,
		"~run"(dataset, config$1) {
			const func = dataset.value;
			dataset.value = (...args_) => {
				const returnsDataset = this.schema["~run"]({ value: func(...args_) }, config$1);
				if (returnsDataset.issues) throw new ValiError(returnsDataset.issues);
				return returnsDataset.value;
			};
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/returns/returnsAsync.ts
/* @__NO_SIDE_EFFECTS__ */
function returnsAsync(schema) {
	return {
		kind: "transformation",
		type: "returns",
		reference: returnsAsync,
		async: false,
		schema,
		"~run"(dataset, config$1) {
			const func = dataset.value;
			dataset.value = async (...args_) => {
				const returnsDataset = await this.schema["~run"]({ value: await func(...args_) }, config$1);
				if (returnsDataset.issues) throw new ValiError(returnsDataset.issues);
				return returnsDataset.value;
			};
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/rfcEmail/rfcEmail.ts
/* @__NO_SIDE_EFFECTS__ */
function rfcEmail(message$1) {
	return {
		kind: "validation",
		type: "rfc_email",
		reference: rfcEmail,
		expects: null,
		async: false,
		requirement: RFC_EMAIL_REGEX,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement.test(dataset.value)) _addIssue(this, "email", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/safeInteger/safeInteger.ts
/* @__NO_SIDE_EFFECTS__ */
function safeInteger(message$1) {
	return {
		kind: "validation",
		type: "safe_integer",
		reference: safeInteger,
		async: false,
		expects: null,
		requirement: Number.isSafeInteger,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement(dataset.value)) _addIssue(this, "safe integer", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/size/size.ts
/* @__NO_SIDE_EFFECTS__ */
function size(requirement, message$1) {
	return {
		kind: "validation",
		type: "size",
		reference: size,
		async: false,
		expects: `${requirement}`,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && dataset.value.size !== this.requirement) _addIssue(this, "size", dataset, config$1, { received: `${dataset.value.size}` });
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/slug/slug.ts
/* @__NO_SIDE_EFFECTS__ */
function slug(message$1) {
	return {
		kind: "validation",
		type: "slug",
		reference: slug,
		async: false,
		expects: null,
		requirement: SLUG_REGEX,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement.test(dataset.value)) _addIssue(this, "slug", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/someItem/someItem.ts
/* @__NO_SIDE_EFFECTS__ */
function someItem(requirement, message$1) {
	return {
		kind: "validation",
		type: "some_item",
		reference: someItem,
		async: false,
		expects: null,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !dataset.value.some(this.requirement)) _addIssue(this, "item", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/sortItems/sortItems.ts
/* @__NO_SIDE_EFFECTS__ */
function sortItems(operation) {
	return {
		kind: "transformation",
		type: "sort_items",
		reference: sortItems,
		async: false,
		operation,
		"~run"(dataset) {
			dataset.value = dataset.value.sort(this.operation);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/startsWith/startsWith.ts
/* @__NO_SIDE_EFFECTS__ */
function startsWith(requirement, message$1) {
	return {
		kind: "validation",
		type: "starts_with",
		reference: startsWith,
		async: false,
		expects: `"${requirement}"`,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !dataset.value.startsWith(this.requirement)) _addIssue(this, "start", dataset, config$1, { received: `"${dataset.value.slice(0, this.requirement.length)}"` });
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/stringifyJson/stringifyJson.ts
/* @__NO_SIDE_EFFECTS__ */
function stringifyJson(config$1, message$1) {
	return {
		kind: "transformation",
		type: "stringify_json",
		reference: stringifyJson,
		message: message$1,
		config: config$1,
		async: false,
		"~run"(dataset, config$2) {
			try {
				const output = JSON.stringify(dataset.value, this.config?.replacer, this.config?.space);
				if (output === void 0) {
					_addIssue(this, "JSON", dataset, config$2);
					dataset.typed = false;
				}
				dataset.value = output;
			} catch (error) {
				if (error instanceof Error) {
					_addIssue(this, "JSON", dataset, config$2, { received: `"${error.message}"` });
					dataset.typed = false;
				} else throw error;
			}
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/title/title.ts
/**
* Creates a title metadata action.
*
* @param title_ The title text.
*
* @returns A title action.
*/
/* @__NO_SIDE_EFFECTS__ */
function title(title_) {
	return {
		kind: "metadata",
		type: "title",
		reference: title,
		title: title_
	};
}

//#endregion
//#region src/actions/toBigint/toBigint.ts
/* @__NO_SIDE_EFFECTS__ */
function toBigint(message$1) {
	return {
		kind: "transformation",
		type: "to_bigint",
		reference: toBigint,
		async: false,
		message: message$1,
		"~run"(dataset, config$1) {
			try {
				dataset.value = BigInt(dataset.value);
			} catch {
				_addIssue(this, "bigint", dataset, config$1);
				dataset.typed = false;
			}
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/toBoolean/toBoolean.ts
/**
* Creates a to boolean transformation action.
*
* @returns A to boolean action.
*
* @beta
*/
/* @__NO_SIDE_EFFECTS__ */
function toBoolean() {
	return {
		kind: "transformation",
		type: "to_boolean",
		reference: toBoolean,
		async: false,
		"~run"(dataset) {
			dataset.value = Boolean(dataset.value);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/toDate/toDate.ts
/* @__NO_SIDE_EFFECTS__ */
function toDate(message$1) {
	return {
		kind: "transformation",
		type: "to_date",
		reference: toDate,
		async: false,
		message: message$1,
		"~run"(dataset, config$1) {
			try {
				dataset.value = new Date(dataset.value);
				if (isNaN(dataset.value)) {
					_addIssue(this, "date", dataset, config$1, { received: "\"Invalid Date\"" });
					dataset.typed = false;
				}
			} catch {
				_addIssue(this, "date", dataset, config$1);
				dataset.typed = false;
			}
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/toLowerCase/toLowerCase.ts
/**
* Creates a to lower case transformation action.
*
* @returns A to lower case action.
*/
/* @__NO_SIDE_EFFECTS__ */
function toLowerCase() {
	return {
		kind: "transformation",
		type: "to_lower_case",
		reference: toLowerCase,
		async: false,
		"~run"(dataset) {
			dataset.value = dataset.value.toLowerCase();
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/toMaxValue/toMaxValue.ts
/**
* Creates a to max value transformation action.
*
* @param requirement The maximum value.
*
* @returns A to max value action.
*/
/* @__NO_SIDE_EFFECTS__ */
function toMaxValue(requirement) {
	return {
		kind: "transformation",
		type: "to_max_value",
		reference: toMaxValue,
		async: false,
		requirement,
		"~run"(dataset) {
			dataset.value = dataset.value > this.requirement ? this.requirement : dataset.value;
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/toMinValue/toMinValue.ts
/**
* Creates a to min value transformation action.
*
* @param requirement The minimum value.
*
* @returns A to min value action.
*/
/* @__NO_SIDE_EFFECTS__ */
function toMinValue(requirement) {
	return {
		kind: "transformation",
		type: "to_min_value",
		reference: toMinValue,
		async: false,
		requirement,
		"~run"(dataset) {
			dataset.value = dataset.value < this.requirement ? this.requirement : dataset.value;
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/toNumber/toNumber.ts
/* @__NO_SIDE_EFFECTS__ */
function toNumber(message$1) {
	return {
		kind: "transformation",
		type: "to_number",
		reference: toNumber,
		async: false,
		message: message$1,
		"~run"(dataset, config$1) {
			try {
				dataset.value = Number(dataset.value);
				if (isNaN(dataset.value)) {
					_addIssue(this, "number", dataset, config$1);
					dataset.typed = false;
				}
			} catch {
				_addIssue(this, "number", dataset, config$1);
				dataset.typed = false;
			}
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/toString/toString.ts
/* @__NO_SIDE_EFFECTS__ */
function toString(message$1) {
	return {
		kind: "transformation",
		type: "to_string",
		reference: toString,
		async: false,
		message: message$1,
		"~run"(dataset, config$1) {
			try {
				dataset.value = String(dataset.value);
			} catch {
				_addIssue(this, "string", dataset, config$1);
				dataset.typed = false;
			}
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/toUpperCase/toUpperCase.ts
/**
* Creates a to upper case transformation action.
*
* @returns A to upper case action.
*/
/* @__NO_SIDE_EFFECTS__ */
function toUpperCase() {
	return {
		kind: "transformation",
		type: "to_upper_case",
		reference: toUpperCase,
		async: false,
		"~run"(dataset) {
			dataset.value = dataset.value.toUpperCase();
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/transform/transform.ts
/**
* Creates a custom transformation action.
*
* @param operation The transformation operation.
*
* @returns A transform action.
*/
/* @__NO_SIDE_EFFECTS__ */
function transform(operation) {
	return {
		kind: "transformation",
		type: "transform",
		reference: transform,
		async: false,
		operation,
		"~run"(dataset) {
			dataset.value = this.operation(dataset.value);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/transform/transformAsync.ts
/**
* Creates a custom transformation action.
*
* @param operation The transformation operation.
*
* @returns A transform action.
*/
/* @__NO_SIDE_EFFECTS__ */
function transformAsync(operation) {
	return {
		kind: "transformation",
		type: "transform",
		reference: transformAsync,
		async: true,
		operation,
		async "~run"(dataset) {
			dataset.value = await this.operation(dataset.value);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/trim/trim.ts
/**
* Creates a trim transformation action.
*
* @returns A trim action.
*/
/* @__NO_SIDE_EFFECTS__ */
function trim() {
	return {
		kind: "transformation",
		type: "trim",
		reference: trim,
		async: false,
		"~run"(dataset) {
			dataset.value = dataset.value.trim();
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/trimEnd/trimEnd.ts
/**
* Creates a trim end transformation action.
*
* @returns A trim end action.
*/
/* @__NO_SIDE_EFFECTS__ */
function trimEnd() {
	return {
		kind: "transformation",
		type: "trim_end",
		reference: trimEnd,
		async: false,
		"~run"(dataset) {
			dataset.value = dataset.value.trimEnd();
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/trimStart/trimStart.ts
/**
* Creates a trim start transformation action.
*
* @returns A trim start action.
*/
/* @__NO_SIDE_EFFECTS__ */
function trimStart() {
	return {
		kind: "transformation",
		type: "trim_start",
		reference: trimStart,
		async: false,
		"~run"(dataset) {
			dataset.value = dataset.value.trimStart();
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/ulid/ulid.ts
/* @__NO_SIDE_EFFECTS__ */
function ulid(message$1) {
	return {
		kind: "validation",
		type: "ulid",
		reference: ulid,
		async: false,
		expects: null,
		requirement: ULID_REGEX,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement.test(dataset.value)) _addIssue(this, "ULID", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/url/url.ts
/* @__NO_SIDE_EFFECTS__ */
function url(message$1) {
	return {
		kind: "validation",
		type: "url",
		reference: url,
		async: false,
		expects: null,
		requirement(input) {
			try {
				new URL(input);
				return true;
			} catch {
				return false;
			}
		},
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement(dataset.value)) _addIssue(this, "URL", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/uuid/uuid.ts
/* @__NO_SIDE_EFFECTS__ */
function uuid(message$1) {
	return {
		kind: "validation",
		type: "uuid",
		reference: uuid,
		async: false,
		expects: null,
		requirement: UUID_REGEX,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement.test(dataset.value)) _addIssue(this, "UUID", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/value/value.ts
/* @__NO_SIDE_EFFECTS__ */
function value(requirement, message$1) {
	return {
		kind: "validation",
		type: "value",
		reference: value,
		async: false,
		expects: requirement instanceof Date ? requirement.toJSON() : /* @__PURE__ */ _stringify(requirement),
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !(this.requirement <= dataset.value && this.requirement >= dataset.value)) _addIssue(this, "value", dataset, config$1, { received: dataset.value instanceof Date ? dataset.value.toJSON() : /* @__PURE__ */ _stringify(dataset.value) });
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/values/values.ts
/* @__NO_SIDE_EFFECTS__ */
function values(requirement, message$1) {
	return {
		kind: "validation",
		type: "values",
		reference: values,
		async: false,
		expects: `${/* @__PURE__ */ _joinExpects(requirement.map((value$1) => value$1 instanceof Date ? value$1.toJSON() : /* @__PURE__ */ _stringify(value$1)), "|")}`,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed && !this.requirement.some((value$1) => value$1 <= dataset.value && value$1 >= dataset.value)) _addIssue(this, "value", dataset, config$1, { received: dataset.value instanceof Date ? dataset.value.toJSON() : /* @__PURE__ */ _stringify(dataset.value) });
			return dataset;
		}
	};
}

//#endregion
//#region src/actions/words/words.ts
/* @__NO_SIDE_EFFECTS__ */
function words(locales, requirement, message$1) {
	return {
		kind: "validation",
		type: "words",
		reference: words,
		async: false,
		expects: `${requirement}`,
		locales,
		requirement,
		message: message$1,
		"~run"(dataset, config$1) {
			if (dataset.typed) {
				const count = /* @__PURE__ */ _getWordCount(this.locales, dataset.value);
				if (count !== this.requirement) _addIssue(this, "words", dataset, config$1, { received: `${count}` });
			}
			return dataset;
		}
	};
}

//#endregion
//#region src/methods/assert/assert.ts
/**
* Checks if the input matches the schema. As this is an assertion function, it
* can be used as a type guard.
*
* @param schema The schema to be used.
* @param input The input to be tested.
*/
function assert(schema, input) {
	const issues = schema["~run"]({ value: input }, { abortEarly: true }).issues;
	if (issues) throw new ValiError(issues);
}

//#endregion
//#region src/methods/cache/_LruCache.ts
/**
* Efficient LRU cache using Map iteration order.
*/
var _LruCache = class {
	constructor(config$1) {
		this.refCount = 0;
		this.maxSize = config$1?.maxSize ?? 1e3;
		this.maxAge = config$1?.maxAge ?? Infinity;
		this.hasMaxAge = isFinite(this.maxAge);
	}
	/**
	* Stringifies an unknown input to a cache key component.
	*
	* @param input The unknown input.
	*
	* @returns A cache key component.
	*/
	#stringify(input) {
		const type = typeof input;
		if (type === "string") return `"${input}"`;
		if (type === "number" || type === "boolean") return `${input}`;
		if (type === "bigint") return `${input}n`;
		if (type === "object" || type === "function") {
			if (input) {
				this.refIds ??= /* @__PURE__ */ new WeakMap();
				let id = this.refIds.get(input);
				if (!id) {
					id = ++this.refCount;
					this.refIds.set(input, id);
				}
				return `#${id}`;
			}
			return "null";
		}
		return type;
	}
	/**
	* Creates a cache key from input and config.
	*
	* @param input The input value.
	* @param config The parse configuration.
	*
	* @returns The cache key.
	*/
	key(input, config$1 = {}) {
		return `${this.#stringify(input)}|${this.#stringify(config$1.lang)}|${this.#stringify(config$1.message)}|${this.#stringify(config$1.abortEarly)}|${this.#stringify(config$1.abortPipeEarly)}`;
	}
	/**
	* Gets a value from the cache by key.
	*
	* @param key The cache key.
	*
	* @returns The cached value.
	*/
	get(key) {
		if (!this.store) return void 0;
		const entry = this.store.get(key);
		if (!entry) return void 0;
		if (this.hasMaxAge && Date.now() - entry[1] > this.maxAge) {
			this.store.delete(key);
			return;
		}
		this.store.delete(key);
		this.store.set(key, entry);
		return entry[0];
	}
	/**
	* Sets a value in the cache by key.
	*
	* @param key The cache key.
	* @param value The cached value.
	*/
	set(key, value$1) {
		this.store ??= /* @__PURE__ */ new Map();
		this.store.delete(key);
		const timestamp = this.hasMaxAge ? Date.now() : 0;
		this.store.set(key, [value$1, timestamp]);
		if (this.store.size > this.maxSize) this.store.delete(this.store.keys().next().value);
	}
	/**
	* Clears all entries from the cache.
	*/
	clear() {
		this.store?.clear();
	}
};

//#endregion
//#region src/methods/cache/cache.ts
/* @__NO_SIDE_EFFECTS__ */
function cache(schema, config$1) {
	return {
		...schema,
		cacheConfig: config$1,
		cache: new _LruCache(config$1),
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, runConfig) {
			const key = this.cache.key(dataset.value, runConfig);
			let outputDataset = this.cache.get(key);
			if (!outputDataset) this.cache.set(key, outputDataset = schema["~run"](dataset, runConfig));
			return /* @__PURE__ */ _cloneDataset(outputDataset);
		}
	};
}

//#endregion
//#region src/methods/cache/cacheAsync.ts
/* @__NO_SIDE_EFFECTS__ */
function cacheAsync(schema, config$1) {
	let activeRuns;
	return {
		...schema,
		async: true,
		cacheConfig: config$1,
		cache: new _LruCache(config$1),
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		async "~run"(dataset, runConfig) {
			const key = this.cache.key(dataset.value, runConfig);
			const cached = this.cache.get(key);
			if (cached) return /* @__PURE__ */ _cloneDataset(cached);
			let promise$1 = activeRuns?.get(key);
			if (!promise$1) {
				activeRuns ??= /* @__PURE__ */ new Map();
				promise$1 = Promise.resolve(schema["~run"](dataset, runConfig));
				activeRuns.set(key, promise$1);
			}
			try {
				const outputDataset = await promise$1;
				this.cache.set(key, outputDataset);
				return /* @__PURE__ */ _cloneDataset(outputDataset);
			} finally {
				activeRuns?.delete(key);
			}
		}
	};
}

//#endregion
//#region src/methods/config/config.ts
/**
* Changes the local configuration of a schema.
*
* @param schema The schema to configure.
* @param config The parse configuration.
*
* @returns The configured schema.
*/
/* @__NO_SIDE_EFFECTS__ */
function config(schema, config$1) {
	return {
		...schema,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config_) {
			return schema["~run"](dataset, {
				...config_,
				...config$1
			});
		}
	};
}

//#endregion
//#region src/methods/getFallback/getFallback.ts
/**
* Returns the fallback value of the schema.
*
* @param schema The schema to get it from.
* @param dataset The output dataset if available.
* @param config The config if available.
*
* @returns The fallback value.
*/
/* @__NO_SIDE_EFFECTS__ */
function getFallback(schema, dataset, config$1) {
	return typeof schema.fallback === "function" ? schema.fallback(dataset, config$1) : schema.fallback;
}

//#endregion
//#region src/methods/fallback/fallback.ts
/**
* Returns a fallback value as output if the input does not match the schema.
*
* @param schema The schema to catch.
* @param fallback The fallback value.
*
* @returns The passed schema.
*/
/* @__NO_SIDE_EFFECTS__ */
function fallback(schema, fallback$1) {
	return {
		...schema,
		fallback: fallback$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			const outputDataset = schema["~run"](dataset, config$1);
			return outputDataset.issues ? {
				typed: true,
				value: /* @__PURE__ */ getFallback(this, outputDataset, config$1)
			} : outputDataset;
		}
	};
}

//#endregion
//#region src/methods/fallback/fallbackAsync.ts
/**
* Returns a fallback value as output if the input does not match the schema.
*
* @param schema The schema to catch.
* @param fallback The fallback value.
*
* @returns The passed schema.
*/
/* @__NO_SIDE_EFFECTS__ */
function fallbackAsync(schema, fallback$1) {
	return {
		...schema,
		fallback: fallback$1,
		async: true,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		async "~run"(dataset, config$1) {
			const outputDataset = await schema["~run"](dataset, config$1);
			return outputDataset.issues ? {
				typed: true,
				value: await /* @__PURE__ */ getFallback(this, outputDataset, config$1)
			} : outputDataset;
		}
	};
}

//#endregion
//#region src/methods/flatten/flatten.ts
/* @__NO_SIDE_EFFECTS__ */
function flatten(issues) {
	const flatErrors = {};
	for (const issue of issues) if (issue.path) {
		const dotPath = /* @__PURE__ */ getDotPath(issue);
		if (dotPath) {
			if (!flatErrors.nested) flatErrors.nested = {};
			if (flatErrors.nested[dotPath]) flatErrors.nested[dotPath].push(issue.message);
			else flatErrors.nested[dotPath] = [issue.message];
		} else if (flatErrors.other) flatErrors.other.push(issue.message);
		else flatErrors.other = [issue.message];
	} else if (flatErrors.root) flatErrors.root.push(issue.message);
	else flatErrors.root = [issue.message];
	return flatErrors;
}

//#endregion
//#region src/methods/forward/forward.ts
/**
* Forwards the issues of the passed validation action.
*
* @param action The validation action.
* @param path The path to forward the issues to.
*
* @returns The modified action.
*/
/* @__NO_SIDE_EFFECTS__ */
function forward(action, path) {
	return {
		...action,
		"~run"(dataset, config$1) {
			const prevIssues = dataset.issues && [...dataset.issues];
			dataset = action["~run"](dataset, config$1);
			if (dataset.issues) {
				for (const issue of dataset.issues) if (!prevIssues?.includes(issue)) {
					let pathInput = dataset.value;
					for (const key of path) {
						const pathValue = pathInput[key];
						const pathItem = {
							type: "unknown",
							origin: "value",
							input: pathInput,
							key,
							value: pathValue
						};
						if (issue.path) issue.path.push(pathItem);
						else issue.path = [pathItem];
						if (!pathValue) break;
						pathInput = pathValue;
					}
				}
			}
			return dataset;
		}
	};
}

//#endregion
//#region src/methods/forward/forwardAsync.ts
/**
* Forwards the issues of the passed validation action.
*
* @param action The validation action.
* @param path The path to forward the issues to.
*
* @returns The modified action.
*/
/* @__NO_SIDE_EFFECTS__ */
function forwardAsync(action, path) {
	return {
		...action,
		async: true,
		async "~run"(dataset, config$1) {
			const prevIssues = dataset.issues && [...dataset.issues];
			dataset = await action["~run"](dataset, config$1);
			if (dataset.issues) {
				for (const issue of dataset.issues) if (!prevIssues?.includes(issue)) {
					let pathInput = dataset.value;
					for (const key of path) {
						const pathValue = pathInput[key];
						const pathItem = {
							type: "unknown",
							origin: "value",
							input: pathInput,
							key,
							value: pathValue
						};
						if (issue.path) issue.path.push(pathItem);
						else issue.path = [pathItem];
						if (!pathValue) break;
						pathInput = pathValue;
					}
				}
			}
			return dataset;
		}
	};
}

//#endregion
//#region src/methods/getDefault/getDefault.ts
/**
* Returns the default value of the schema.
*
* @param schema The schema to get it from.
* @param dataset The input dataset if available.
* @param config The config if available.
*
* @returns The default value.
*/
/* @__NO_SIDE_EFFECTS__ */
function getDefault(schema, dataset, config$1) {
	return typeof schema.default === "function" ? schema.default(dataset, config$1) : schema.default;
}

//#endregion
//#region src/methods/getDefaults/getDefaults.ts
/**
* Returns the default values of the schema.
*
* Hint: The difference to `getDefault` is that for object and tuple schemas
* this function recursively returns the default values of the subschemas
* instead of `undefined`.
*
* @param schema The schema to get them from.
*
* @returns The default values.
*/
/* @__NO_SIDE_EFFECTS__ */
function getDefaults(schema) {
	if ("entries" in schema) {
		const object$1 = {};
		for (const key in schema.entries) object$1[key] = /* @__PURE__ */ getDefaults(schema.entries[key]);
		return object$1;
	}
	if ("items" in schema) return schema.items.map(getDefaults);
	return /* @__PURE__ */ getDefault(schema);
}

//#endregion
//#region src/methods/getDefaults/getDefaultsAsync.ts
/**
* Returns the default values of the schema.
*
* Hint: The difference to `getDefault` is that for object and tuple schemas
* this function recursively returns the default values of the subschemas
* instead of `undefined`.
*
* @param schema The schema to get them from.
*
* @returns The default values.
*/
/* @__NO_SIDE_EFFECTS__ */
async function getDefaultsAsync(schema) {
	if ("entries" in schema) return Object.fromEntries(await Promise.all(Object.entries(schema.entries).map(async ([key, value$1]) => [key, await /* @__PURE__ */ getDefaultsAsync(value$1)])));
	if ("items" in schema) return Promise.all(schema.items.map(getDefaultsAsync));
	return /* @__PURE__ */ getDefault(schema);
}

//#endregion
//#region src/methods/getDescription/getDescription.ts
/**
* Returns the description of the schema.
*
* If multiple descriptions are defined, the last one of the highest level is
* returned. If no description is defined, `undefined` is returned.
*
* @param schema The schema to get the description from.
*
* @returns The description, if any.
*
* @beta
*/
/* @__NO_SIDE_EFFECTS__ */
function getDescription(schema) {
	return /* @__PURE__ */ _getLastMetadata(schema, "description");
}

//#endregion
//#region src/methods/getExamples/getExamples.ts
/**
* Returns the examples of a schema.
*
* If multiple examples are defined, it concatenates them using depth-first
* search. If no examples are defined, an empty array is returned.
*
* @param schema The schema to get the examples from.
*
* @returns The examples, if any.
*
* @beta
*/
/* @__NO_SIDE_EFFECTS__ */
function getExamples(schema) {
	const examples$1 = [];
	function depthFirstCollect(schema$1) {
		if ("pipe" in schema$1) {
			for (const item of schema$1.pipe) if (item.kind === "schema" && "pipe" in item) depthFirstCollect(item);
			else if (item.kind === "metadata" && item.type === "examples") examples$1.push(...item.examples);
		}
	}
	depthFirstCollect(schema);
	return examples$1;
}

//#endregion
//#region src/methods/getFallbacks/getFallbacks.ts
/**
* Returns the fallback values of the schema.
*
* Hint: The difference to `getFallback` is that for object and tuple schemas
* this function recursively returns the fallback values of the subschemas
* instead of `undefined`.
*
* @param schema The schema to get them from.
*
* @returns The fallback values.
*/
/* @__NO_SIDE_EFFECTS__ */
function getFallbacks(schema) {
	if ("entries" in schema) {
		const object$1 = {};
		for (const key in schema.entries) object$1[key] = /* @__PURE__ */ getFallbacks(schema.entries[key]);
		return object$1;
	}
	if ("items" in schema) return schema.items.map(getFallbacks);
	return /* @__PURE__ */ getFallback(schema);
}

//#endregion
//#region src/methods/getFallbacks/getFallbacksAsync.ts
/**
* Returns the fallback values of the schema.
*
* Hint: The difference to `getFallback` is that for object and tuple schemas
* this function recursively returns the fallback values of the subschemas
* instead of `undefined`.
*
* @param schema The schema to get them from.
*
* @returns The fallback values.
*/
/* @__NO_SIDE_EFFECTS__ */
async function getFallbacksAsync(schema) {
	if ("entries" in schema) return Object.fromEntries(await Promise.all(Object.entries(schema.entries).map(async ([key, value$1]) => [key, await /* @__PURE__ */ getFallbacksAsync(value$1)])));
	if ("items" in schema) return Promise.all(schema.items.map(getFallbacksAsync));
	return /* @__PURE__ */ getFallback(schema);
}

//#endregion
//#region src/methods/getMetadata/getMetadata.ts
/**
* Returns the metadata of a schema.
*
* If multiple metadata are defined, it shallowly merges them using depth-first
* search. If no metadata is defined, an empty object is returned.
*
* @param schema Schema to get the metadata from.
*
* @returns The metadata, if any.
*
* @beta
*/
/* @__NO_SIDE_EFFECTS__ */
function getMetadata(schema) {
	const result = {};
	function depthFirstMerge(schema$1) {
		if ("pipe" in schema$1) {
			for (const item of schema$1.pipe) if (item.kind === "schema" && "pipe" in item) depthFirstMerge(item);
			else if (item.kind === "metadata" && item.type === "metadata") Object.assign(result, item.metadata);
		}
	}
	depthFirstMerge(schema);
	return result;
}

//#endregion
//#region src/methods/getTitle/getTitle.ts
/**
* Returns the title of the schema.
*
* If multiple titles are defined, the last one of the highest level is
* returned. If no title is defined, `undefined` is returned.
*
* @param schema The schema to get the title from.
*
* @returns The title, if any.
*
* @beta
*/
/* @__NO_SIDE_EFFECTS__ */
function getTitle(schema) {
	return /* @__PURE__ */ _getLastMetadata(schema, "title");
}

//#endregion
//#region src/methods/is/is.ts
/**
* Checks if the input matches the schema. By using a type predicate, this
* function can be used as a type guard.
*
* @param schema The schema to be used.
* @param input The input to be tested.
*
* @returns Whether the input matches the schema.
*/
/* @__NO_SIDE_EFFECTS__ */
function is$1(schema, input) {
	return !schema["~run"]({ value: input }, { abortEarly: true }).issues;
}

//#endregion
//#region src/schemas/any/any.ts
/**
* Creates an any schema.
*
* Hint: This schema function exists only for completeness and is not
* recommended in practice. Instead, `unknown` should be used to accept
* unknown data.
*
* @returns An any schema.
*/
/* @__NO_SIDE_EFFECTS__ */
function any() {
	return {
		kind: "schema",
		type: "any",
		reference: any,
		expects: "any",
		async: false,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset) {
			dataset.typed = true;
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/array/array.ts
/* @__NO_SIDE_EFFECTS__ */
function array(item, message$1) {
	return {
		kind: "schema",
		type: "array",
		reference: array,
		expects: "Array",
		async: false,
		item,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			const input = dataset.value;
			if (Array.isArray(input)) {
				dataset.typed = true;
				dataset.value = [];
				for (let key = 0; key < input.length; key++) {
					const value$1 = input[key];
					const itemDataset = this.item["~run"]({ value: value$1 }, config$1);
					if (itemDataset.issues) {
						const pathItem = {
							type: "array",
							origin: "value",
							input,
							key,
							value: value$1
						};
						for (const issue of itemDataset.issues) {
							if (issue.path) issue.path.unshift(pathItem);
							else issue.path = [pathItem];
							dataset.issues?.push(issue);
						}
						if (!dataset.issues) dataset.issues = itemDataset.issues;
						if (config$1.abortEarly) {
							dataset.typed = false;
							break;
						}
					}
					if (!itemDataset.typed) dataset.typed = false;
					dataset.value.push(itemDataset.value);
				}
			} else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/array/arrayAsync.ts
/* @__NO_SIDE_EFFECTS__ */
function arrayAsync(item, message$1) {
	return {
		kind: "schema",
		type: "array",
		reference: arrayAsync,
		expects: "Array",
		async: true,
		item,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		async "~run"(dataset, config$1) {
			const input = dataset.value;
			if (Array.isArray(input)) {
				dataset.typed = true;
				dataset.value = [];
				const itemDatasets = await Promise.all(input.map((value$1) => this.item["~run"]({ value: value$1 }, config$1)));
				for (let key = 0; key < itemDatasets.length; key++) {
					const itemDataset = itemDatasets[key];
					if (itemDataset.issues) {
						const pathItem = {
							type: "array",
							origin: "value",
							input,
							key,
							value: input[key]
						};
						for (const issue of itemDataset.issues) {
							if (issue.path) issue.path.unshift(pathItem);
							else issue.path = [pathItem];
							dataset.issues?.push(issue);
						}
						if (!dataset.issues) dataset.issues = itemDataset.issues;
						if (config$1.abortEarly) {
							dataset.typed = false;
							break;
						}
					}
					if (!itemDataset.typed) dataset.typed = false;
					dataset.value.push(itemDataset.value);
				}
			} else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/bigint/bigint.ts
/* @__NO_SIDE_EFFECTS__ */
function bigint(message$1) {
	return {
		kind: "schema",
		type: "bigint",
		reference: bigint,
		expects: "bigint",
		async: false,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			if (typeof dataset.value === "bigint") dataset.typed = true;
			else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/blob/blob.ts
/* @__NO_SIDE_EFFECTS__ */
function blob(message$1) {
	return {
		kind: "schema",
		type: "blob",
		reference: blob,
		expects: "Blob",
		async: false,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			if (dataset.value instanceof Blob) dataset.typed = true;
			else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/boolean/boolean.ts
/* @__NO_SIDE_EFFECTS__ */
function boolean(message$1) {
	return {
		kind: "schema",
		type: "boolean",
		reference: boolean,
		expects: "boolean",
		async: false,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			if (typeof dataset.value === "boolean") dataset.typed = true;
			else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/custom/custom.ts
/* @__NO_SIDE_EFFECTS__ */
function custom(check$1, message$1) {
	return {
		kind: "schema",
		type: "custom",
		reference: custom,
		expects: "unknown",
		async: false,
		check: check$1,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			if (this.check(dataset.value)) dataset.typed = true;
			else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/custom/customAsync.ts
/* @__NO_SIDE_EFFECTS__ */
function customAsync(check$1, message$1) {
	return {
		kind: "schema",
		type: "custom",
		reference: customAsync,
		expects: "unknown",
		async: true,
		check: check$1,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		async "~run"(dataset, config$1) {
			if (await this.check(dataset.value)) dataset.typed = true;
			else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/date/date.ts
/* @__NO_SIDE_EFFECTS__ */
function date(message$1) {
	return {
		kind: "schema",
		type: "date",
		reference: date,
		expects: "Date",
		async: false,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			if (dataset.value instanceof Date) if (!isNaN(dataset.value)) dataset.typed = true;
			else _addIssue(this, "type", dataset, config$1, { received: "\"Invalid Date\"" });
			else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/enum/enum.ts
/* @__NO_SIDE_EFFECTS__ */
function enum_(enum__, message$1) {
	const options = [];
	for (const key in enum__) if (`${+key}` !== key || typeof enum__[key] !== "string" || !Object.is(enum__[enum__[key]], +key)) options.push(enum__[key]);
	return {
		kind: "schema",
		type: "enum",
		reference: enum_,
		expects: /* @__PURE__ */ _joinExpects(options.map(_stringify), "|"),
		async: false,
		enum: enum__,
		options,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			if (this.options.includes(dataset.value)) dataset.typed = true;
			else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/exactOptional/exactOptional.ts
/* @__NO_SIDE_EFFECTS__ */
function exactOptional(wrapped, default_) {
	return {
		kind: "schema",
		type: "exact_optional",
		reference: exactOptional,
		expects: wrapped.expects,
		async: false,
		wrapped,
		default: default_,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			return this.wrapped["~run"](dataset, config$1);
		}
	};
}

//#endregion
//#region src/schemas/exactOptional/exactOptionalAsync.ts
/* @__NO_SIDE_EFFECTS__ */
function exactOptionalAsync(wrapped, default_) {
	return {
		kind: "schema",
		type: "exact_optional",
		reference: exactOptionalAsync,
		expects: wrapped.expects,
		async: true,
		wrapped,
		default: default_,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		async "~run"(dataset, config$1) {
			return this.wrapped["~run"](dataset, config$1);
		}
	};
}

//#endregion
//#region src/schemas/file/file.ts
/* @__NO_SIDE_EFFECTS__ */
function file(message$1) {
	return {
		kind: "schema",
		type: "file",
		reference: file,
		expects: "File",
		async: false,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			if (dataset.value instanceof File) dataset.typed = true;
			else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/function/function.ts
/* @__NO_SIDE_EFFECTS__ */
function function_(message$1) {
	return {
		kind: "schema",
		type: "function",
		reference: function_,
		expects: "Function",
		async: false,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			if (typeof dataset.value === "function") dataset.typed = true;
			else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/instance/instance.ts
/* @__NO_SIDE_EFFECTS__ */
function instance(class_, message$1) {
	return {
		kind: "schema",
		type: "instance",
		reference: instance,
		expects: class_.name,
		async: false,
		class: class_,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			if (dataset.value instanceof this.class) dataset.typed = true;
			else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/intersect/utils/_merge/_merge.ts
/**
* Merges two values into one single output.
*
* @param value1 First value.
* @param value2 Second value.
*
* @returns The merge dataset.
*
* @internal
*/
/* @__NO_SIDE_EFFECTS__ */
function _merge(value1, value2) {
	if (typeof value1 === typeof value2) {
		if (value1 === value2 || value1 instanceof Date && value2 instanceof Date && +value1 === +value2) return { value: value1 };
		if (value1 && value2 && value1.constructor === Object && value2.constructor === Object) {
			for (const key in value2) if (key in value1) {
				const dataset = /* @__PURE__ */ _merge(value1[key], value2[key]);
				if (dataset.issue) return dataset;
				value1[key] = dataset.value;
			} else value1[key] = value2[key];
			return { value: value1 };
		}
		if (Array.isArray(value1) && Array.isArray(value2)) {
			if (value1.length === value2.length) {
				for (let index = 0; index < value1.length; index++) {
					const dataset = /* @__PURE__ */ _merge(value1[index], value2[index]);
					if (dataset.issue) return dataset;
					value1[index] = dataset.value;
				}
				return { value: value1 };
			}
		}
	}
	return { issue: true };
}

//#endregion
//#region src/schemas/intersect/intersect.ts
/* @__NO_SIDE_EFFECTS__ */
function intersect(options, message$1) {
	return {
		kind: "schema",
		type: "intersect",
		reference: intersect,
		expects: /* @__PURE__ */ _joinExpects(options.map((option) => option.expects), "&"),
		async: false,
		options,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			if (this.options.length) {
				const input = dataset.value;
				let outputs;
				dataset.typed = true;
				for (const schema of this.options) {
					const optionDataset = schema["~run"]({ value: input }, config$1);
					if (optionDataset.issues) {
						if (dataset.issues) dataset.issues.push(...optionDataset.issues);
						else dataset.issues = optionDataset.issues;
						if (config$1.abortEarly) {
							dataset.typed = false;
							break;
						}
					}
					if (!optionDataset.typed) dataset.typed = false;
					if (dataset.typed) if (outputs) outputs.push(optionDataset.value);
					else outputs = [optionDataset.value];
				}
				if (dataset.typed) {
					dataset.value = outputs[0];
					for (let index = 1; index < outputs.length; index++) {
						const mergeDataset = /* @__PURE__ */ _merge(dataset.value, outputs[index]);
						if (mergeDataset.issue) {
							_addIssue(this, "type", dataset, config$1, { received: "unknown" });
							break;
						}
						dataset.value = mergeDataset.value;
					}
				}
			} else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/intersect/intersectAsync.ts
/* @__NO_SIDE_EFFECTS__ */
function intersectAsync(options, message$1) {
	return {
		kind: "schema",
		type: "intersect",
		reference: intersectAsync,
		expects: /* @__PURE__ */ _joinExpects(options.map((option) => option.expects), "&"),
		async: true,
		options,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		async "~run"(dataset, config$1) {
			if (this.options.length) {
				const input = dataset.value;
				let outputs;
				dataset.typed = true;
				const optionDatasets = await Promise.all(this.options.map((schema) => schema["~run"]({ value: input }, config$1)));
				for (const optionDataset of optionDatasets) {
					if (optionDataset.issues) {
						if (dataset.issues) dataset.issues.push(...optionDataset.issues);
						else dataset.issues = optionDataset.issues;
						if (config$1.abortEarly) {
							dataset.typed = false;
							break;
						}
					}
					if (!optionDataset.typed) dataset.typed = false;
					if (dataset.typed) if (outputs) outputs.push(optionDataset.value);
					else outputs = [optionDataset.value];
				}
				if (dataset.typed) {
					dataset.value = outputs[0];
					for (let index = 1; index < outputs.length; index++) {
						const mergeDataset = /* @__PURE__ */ _merge(dataset.value, outputs[index]);
						if (mergeDataset.issue) {
							_addIssue(this, "type", dataset, config$1, { received: "unknown" });
							break;
						}
						dataset.value = mergeDataset.value;
					}
				}
			} else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/lazy/lazy.ts
/**
* Creates a lazy schema.
*
* @param getter The schema getter.
*
* @returns A lazy schema.
*/
/* @__NO_SIDE_EFFECTS__ */
function lazy(getter) {
	return {
		kind: "schema",
		type: "lazy",
		reference: lazy,
		expects: "unknown",
		async: false,
		getter,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			return this.getter(dataset.value)["~run"](dataset, config$1);
		}
	};
}

//#endregion
//#region src/schemas/lazy/lazyAsync.ts
/**
* Creates a lazy schema.
*
* @param getter The schema getter.
*
* @returns A lazy schema.
*/
/* @__NO_SIDE_EFFECTS__ */
function lazyAsync(getter) {
	return {
		kind: "schema",
		type: "lazy",
		reference: lazyAsync,
		expects: "unknown",
		async: true,
		getter,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		async "~run"(dataset, config$1) {
			return (await this.getter(dataset.value))["~run"](dataset, config$1);
		}
	};
}

//#endregion
//#region src/schemas/literal/literal.ts
/* @__NO_SIDE_EFFECTS__ */
function literal(literal_, message$1) {
	return {
		kind: "schema",
		type: "literal",
		reference: literal,
		expects: /* @__PURE__ */ _stringify(literal_),
		async: false,
		literal: literal_,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			if (dataset.value === this.literal) dataset.typed = true;
			else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/looseObject/looseObject.ts
/* @__NO_SIDE_EFFECTS__ */
function looseObject(entries$1, message$1) {
	return {
		kind: "schema",
		type: "loose_object",
		reference: looseObject,
		expects: "Object",
		async: false,
		entries: entries$1,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			const input = dataset.value;
			if (input && typeof input === "object") {
				dataset.typed = true;
				dataset.value = {};
				for (const key in this.entries) {
					const valueSchema = this.entries[key];
					if (key in input || (valueSchema.type === "exact_optional" || valueSchema.type === "optional" || valueSchema.type === "nullish") && valueSchema.default !== void 0) {
						const value$1 = key in input ? input[key] : /* @__PURE__ */ getDefault(valueSchema);
						const valueDataset = valueSchema["~run"]({ value: value$1 }, config$1);
						if (valueDataset.issues) {
							const pathItem = {
								type: "object",
								origin: "value",
								input,
								key,
								value: value$1
							};
							for (const issue of valueDataset.issues) {
								if (issue.path) issue.path.unshift(pathItem);
								else issue.path = [pathItem];
								dataset.issues?.push(issue);
							}
							if (!dataset.issues) dataset.issues = valueDataset.issues;
							if (config$1.abortEarly) {
								dataset.typed = false;
								break;
							}
						}
						if (!valueDataset.typed) dataset.typed = false;
						dataset.value[key] = valueDataset.value;
					} else if (valueSchema.fallback !== void 0) dataset.value[key] = /* @__PURE__ */ getFallback(valueSchema);
					else if (valueSchema.type !== "exact_optional" && valueSchema.type !== "optional" && valueSchema.type !== "nullish") {
						_addIssue(this, "key", dataset, config$1, {
							input: void 0,
							expected: `"${key}"`,
							path: [{
								type: "object",
								origin: "key",
								input,
								key,
								value: input[key]
							}]
						});
						if (config$1.abortEarly) break;
					}
				}
				if (!dataset.issues || !config$1.abortEarly) {
					for (const key in input) if (/* @__PURE__ */ _isValidObjectKey(input, key) && !(key in this.entries)) dataset.value[key] = input[key];
				}
			} else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/looseObject/looseObjectAsync.ts
/* @__NO_SIDE_EFFECTS__ */
function looseObjectAsync(entries$1, message$1) {
	return {
		kind: "schema",
		type: "loose_object",
		reference: looseObjectAsync,
		expects: "Object",
		async: true,
		entries: entries$1,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		async "~run"(dataset, config$1) {
			const input = dataset.value;
			if (input && typeof input === "object") {
				dataset.typed = true;
				dataset.value = {};
				const valueDatasets = await Promise.all(Object.entries(this.entries).map(async ([key, valueSchema]) => {
					if (key in input || (valueSchema.type === "exact_optional" || valueSchema.type === "optional" || valueSchema.type === "nullish") && valueSchema.default !== void 0) {
						const value$1 = key in input ? input[key] : await /* @__PURE__ */ getDefault(valueSchema);
						return [
							key,
							value$1,
							valueSchema,
							await valueSchema["~run"]({ value: value$1 }, config$1)
						];
					}
					return [
						key,
						input[key],
						valueSchema,
						null
					];
				}));
				for (const [key, value$1, valueSchema, valueDataset] of valueDatasets) if (valueDataset) {
					if (valueDataset.issues) {
						const pathItem = {
							type: "object",
							origin: "value",
							input,
							key,
							value: value$1
						};
						for (const issue of valueDataset.issues) {
							if (issue.path) issue.path.unshift(pathItem);
							else issue.path = [pathItem];
							dataset.issues?.push(issue);
						}
						if (!dataset.issues) dataset.issues = valueDataset.issues;
						if (config$1.abortEarly) {
							dataset.typed = false;
							break;
						}
					}
					if (!valueDataset.typed) dataset.typed = false;
					dataset.value[key] = valueDataset.value;
				} else if (valueSchema.fallback !== void 0) dataset.value[key] = await /* @__PURE__ */ getFallback(valueSchema);
				else if (valueSchema.type !== "exact_optional" && valueSchema.type !== "optional" && valueSchema.type !== "nullish") {
					_addIssue(this, "key", dataset, config$1, {
						input: void 0,
						expected: `"${key}"`,
						path: [{
							type: "object",
							origin: "key",
							input,
							key,
							value: value$1
						}]
					});
					if (config$1.abortEarly) break;
				}
				if (!dataset.issues || !config$1.abortEarly) {
					for (const key in input) if (/* @__PURE__ */ _isValidObjectKey(input, key) && !(key in this.entries)) dataset.value[key] = input[key];
				}
			} else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/looseTuple/looseTuple.ts
/* @__NO_SIDE_EFFECTS__ */
function looseTuple(items, message$1) {
	return {
		kind: "schema",
		type: "loose_tuple",
		reference: looseTuple,
		expects: "Array",
		async: false,
		items,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			const input = dataset.value;
			if (Array.isArray(input)) {
				dataset.typed = true;
				dataset.value = [];
				for (let key = 0; key < this.items.length; key++) {
					const value$1 = input[key];
					const itemDataset = this.items[key]["~run"]({ value: value$1 }, config$1);
					if (itemDataset.issues) {
						const pathItem = {
							type: "array",
							origin: "value",
							input,
							key,
							value: value$1
						};
						for (const issue of itemDataset.issues) {
							if (issue.path) issue.path.unshift(pathItem);
							else issue.path = [pathItem];
							dataset.issues?.push(issue);
						}
						if (!dataset.issues) dataset.issues = itemDataset.issues;
						if (config$1.abortEarly) {
							dataset.typed = false;
							break;
						}
					}
					if (!itemDataset.typed) dataset.typed = false;
					dataset.value.push(itemDataset.value);
				}
				if (!dataset.issues || !config$1.abortEarly) for (let key = this.items.length; key < input.length; key++) dataset.value.push(input[key]);
			} else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/looseTuple/looseTupleAsync.ts
/* @__NO_SIDE_EFFECTS__ */
function looseTupleAsync(items, message$1) {
	return {
		kind: "schema",
		type: "loose_tuple",
		reference: looseTupleAsync,
		expects: "Array",
		async: true,
		items,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		async "~run"(dataset, config$1) {
			const input = dataset.value;
			if (Array.isArray(input)) {
				dataset.typed = true;
				dataset.value = [];
				const itemDatasets = await Promise.all(this.items.map(async (item, key) => {
					const value$1 = input[key];
					return [
						key,
						value$1,
						await item["~run"]({ value: value$1 }, config$1)
					];
				}));
				for (const [key, value$1, itemDataset] of itemDatasets) {
					if (itemDataset.issues) {
						const pathItem = {
							type: "array",
							origin: "value",
							input,
							key,
							value: value$1
						};
						for (const issue of itemDataset.issues) {
							if (issue.path) issue.path.unshift(pathItem);
							else issue.path = [pathItem];
							dataset.issues?.push(issue);
						}
						if (!dataset.issues) dataset.issues = itemDataset.issues;
						if (config$1.abortEarly) {
							dataset.typed = false;
							break;
						}
					}
					if (!itemDataset.typed) dataset.typed = false;
					dataset.value.push(itemDataset.value);
				}
				if (!dataset.issues || !config$1.abortEarly) for (let key = this.items.length; key < input.length; key++) dataset.value.push(input[key]);
			} else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/map/map.ts
/* @__NO_SIDE_EFFECTS__ */
function map(key, value$1, message$1) {
	return {
		kind: "schema",
		type: "map",
		reference: map,
		expects: "Map",
		async: false,
		key,
		value: value$1,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			const input = dataset.value;
			if (input instanceof Map) {
				dataset.typed = true;
				dataset.value = /* @__PURE__ */ new Map();
				for (const [inputKey, inputValue] of input) {
					const keyDataset = this.key["~run"]({ value: inputKey }, config$1);
					if (keyDataset.issues) {
						const pathItem = {
							type: "map",
							origin: "key",
							input,
							key: inputKey,
							value: inputValue
						};
						for (const issue of keyDataset.issues) {
							if (issue.path) issue.path.unshift(pathItem);
							else issue.path = [pathItem];
							dataset.issues?.push(issue);
						}
						if (!dataset.issues) dataset.issues = keyDataset.issues;
						if (config$1.abortEarly) {
							dataset.typed = false;
							break;
						}
					}
					const valueDataset = this.value["~run"]({ value: inputValue }, config$1);
					if (valueDataset.issues) {
						const pathItem = {
							type: "map",
							origin: "value",
							input,
							key: inputKey,
							value: inputValue
						};
						for (const issue of valueDataset.issues) {
							if (issue.path) issue.path.unshift(pathItem);
							else issue.path = [pathItem];
							dataset.issues?.push(issue);
						}
						if (!dataset.issues) dataset.issues = valueDataset.issues;
						if (config$1.abortEarly) {
							dataset.typed = false;
							break;
						}
					}
					if (!keyDataset.typed || !valueDataset.typed) dataset.typed = false;
					dataset.value.set(keyDataset.value, valueDataset.value);
				}
			} else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/map/mapAsync.ts
/* @__NO_SIDE_EFFECTS__ */
function mapAsync(key, value$1, message$1) {
	return {
		kind: "schema",
		type: "map",
		reference: mapAsync,
		expects: "Map",
		async: true,
		key,
		value: value$1,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		async "~run"(dataset, config$1) {
			const input = dataset.value;
			if (input instanceof Map) {
				dataset.typed = true;
				dataset.value = /* @__PURE__ */ new Map();
				const datasets = await Promise.all([...input].map(([inputKey, inputValue]) => Promise.all([
					inputKey,
					inputValue,
					this.key["~run"]({ value: inputKey }, config$1),
					this.value["~run"]({ value: inputValue }, config$1)
				])));
				for (const [inputKey, inputValue, keyDataset, valueDataset] of datasets) {
					if (keyDataset.issues) {
						const pathItem = {
							type: "map",
							origin: "key",
							input,
							key: inputKey,
							value: inputValue
						};
						for (const issue of keyDataset.issues) {
							if (issue.path) issue.path.unshift(pathItem);
							else issue.path = [pathItem];
							dataset.issues?.push(issue);
						}
						if (!dataset.issues) dataset.issues = keyDataset.issues;
						if (config$1.abortEarly) {
							dataset.typed = false;
							break;
						}
					}
					if (valueDataset.issues) {
						const pathItem = {
							type: "map",
							origin: "value",
							input,
							key: inputKey,
							value: inputValue
						};
						for (const issue of valueDataset.issues) {
							if (issue.path) issue.path.unshift(pathItem);
							else issue.path = [pathItem];
							dataset.issues?.push(issue);
						}
						if (!dataset.issues) dataset.issues = valueDataset.issues;
						if (config$1.abortEarly) {
							dataset.typed = false;
							break;
						}
					}
					if (!keyDataset.typed || !valueDataset.typed) dataset.typed = false;
					dataset.value.set(keyDataset.value, valueDataset.value);
				}
			} else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/nan/nan.ts
/* @__NO_SIDE_EFFECTS__ */
function nan(message$1) {
	return {
		kind: "schema",
		type: "nan",
		reference: nan,
		expects: "NaN",
		async: false,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			if (Number.isNaN(dataset.value)) dataset.typed = true;
			else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/never/never.ts
/* @__NO_SIDE_EFFECTS__ */
function never(message$1) {
	return {
		kind: "schema",
		type: "never",
		reference: never,
		expects: "never",
		async: false,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			_addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/nonNullable/nonNullable.ts
/* @__NO_SIDE_EFFECTS__ */
function nonNullable(wrapped, message$1) {
	return {
		kind: "schema",
		type: "non_nullable",
		reference: nonNullable,
		expects: "!null",
		async: false,
		wrapped,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			if (dataset.value !== null) dataset = this.wrapped["~run"](dataset, config$1);
			if (dataset.value === null) _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/nonNullable/nonNullableAsync.ts
/* @__NO_SIDE_EFFECTS__ */
function nonNullableAsync(wrapped, message$1) {
	return {
		kind: "schema",
		type: "non_nullable",
		reference: nonNullableAsync,
		expects: "!null",
		async: true,
		wrapped,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		async "~run"(dataset, config$1) {
			if (dataset.value !== null) dataset = await this.wrapped["~run"](dataset, config$1);
			if (dataset.value === null) _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/nonNullish/nonNullish.ts
/* @__NO_SIDE_EFFECTS__ */
function nonNullish(wrapped, message$1) {
	return {
		kind: "schema",
		type: "non_nullish",
		reference: nonNullish,
		expects: "(!null & !undefined)",
		async: false,
		wrapped,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			if (!(dataset.value === null || dataset.value === void 0)) dataset = this.wrapped["~run"](dataset, config$1);
			if (dataset.value === null || dataset.value === void 0) _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/nonNullish/nonNullishAsync.ts
/* @__NO_SIDE_EFFECTS__ */
function nonNullishAsync(wrapped, message$1) {
	return {
		kind: "schema",
		type: "non_nullish",
		reference: nonNullishAsync,
		expects: "(!null & !undefined)",
		async: true,
		wrapped,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		async "~run"(dataset, config$1) {
			if (!(dataset.value === null || dataset.value === void 0)) dataset = await this.wrapped["~run"](dataset, config$1);
			if (dataset.value === null || dataset.value === void 0) _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/nonOptional/nonOptional.ts
/* @__NO_SIDE_EFFECTS__ */
function nonOptional(wrapped, message$1) {
	return {
		kind: "schema",
		type: "non_optional",
		reference: nonOptional,
		expects: "!undefined",
		async: false,
		wrapped,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			if (dataset.value !== void 0) dataset = this.wrapped["~run"](dataset, config$1);
			if (dataset.value === void 0) _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/nonOptional/nonOptionalAsync.ts
/* @__NO_SIDE_EFFECTS__ */
function nonOptionalAsync(wrapped, message$1) {
	return {
		kind: "schema",
		type: "non_optional",
		reference: nonOptionalAsync,
		expects: "!undefined",
		async: true,
		wrapped,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		async "~run"(dataset, config$1) {
			if (dataset.value !== void 0) dataset = await this.wrapped["~run"](dataset, config$1);
			if (dataset.value === void 0) _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/null/null.ts
/* @__NO_SIDE_EFFECTS__ */
function null_(message$1) {
	return {
		kind: "schema",
		type: "null",
		reference: null_,
		expects: "null",
		async: false,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			if (dataset.value === null) dataset.typed = true;
			else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/nullable/nullable.ts
/* @__NO_SIDE_EFFECTS__ */
function nullable(wrapped, default_) {
	return {
		kind: "schema",
		type: "nullable",
		reference: nullable,
		expects: `(${wrapped.expects} | null)`,
		async: false,
		wrapped,
		default: default_,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			if (dataset.value === null) {
				if (this.default !== void 0) dataset.value = /* @__PURE__ */ getDefault(this, dataset, config$1);
				if (dataset.value === null) {
					dataset.typed = true;
					return dataset;
				}
			}
			return this.wrapped["~run"](dataset, config$1);
		}
	};
}

//#endregion
//#region src/schemas/nullable/nullableAsync.ts
/* @__NO_SIDE_EFFECTS__ */
function nullableAsync(wrapped, default_) {
	return {
		kind: "schema",
		type: "nullable",
		reference: nullableAsync,
		expects: `(${wrapped.expects} | null)`,
		async: true,
		wrapped,
		default: default_,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		async "~run"(dataset, config$1) {
			if (dataset.value === null) {
				if (this.default !== void 0) dataset.value = await /* @__PURE__ */ getDefault(this, dataset, config$1);
				if (dataset.value === null) {
					dataset.typed = true;
					return dataset;
				}
			}
			return this.wrapped["~run"](dataset, config$1);
		}
	};
}

//#endregion
//#region src/schemas/nullish/nullish.ts
/* @__NO_SIDE_EFFECTS__ */
function nullish(wrapped, default_) {
	return {
		kind: "schema",
		type: "nullish",
		reference: nullish,
		expects: `(${wrapped.expects} | null | undefined)`,
		async: false,
		wrapped,
		default: default_,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			if (dataset.value === null || dataset.value === void 0) {
				if (this.default !== void 0) dataset.value = /* @__PURE__ */ getDefault(this, dataset, config$1);
				if (dataset.value === null || dataset.value === void 0) {
					dataset.typed = true;
					return dataset;
				}
			}
			return this.wrapped["~run"](dataset, config$1);
		}
	};
}

//#endregion
//#region src/schemas/nullish/nullishAsync.ts
/* @__NO_SIDE_EFFECTS__ */
function nullishAsync(wrapped, default_) {
	return {
		kind: "schema",
		type: "nullish",
		reference: nullishAsync,
		expects: `(${wrapped.expects} | null | undefined)`,
		async: true,
		wrapped,
		default: default_,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		async "~run"(dataset, config$1) {
			if (dataset.value === null || dataset.value === void 0) {
				if (this.default !== void 0) dataset.value = await /* @__PURE__ */ getDefault(this, dataset, config$1);
				if (dataset.value === null || dataset.value === void 0) {
					dataset.typed = true;
					return dataset;
				}
			}
			return this.wrapped["~run"](dataset, config$1);
		}
	};
}

//#endregion
//#region src/schemas/number/number.ts
/* @__NO_SIDE_EFFECTS__ */
function number(message$1) {
	return {
		kind: "schema",
		type: "number",
		reference: number,
		expects: "number",
		async: false,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			if (typeof dataset.value === "number" && !isNaN(dataset.value)) dataset.typed = true;
			else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/object/object.ts
/* @__NO_SIDE_EFFECTS__ */
function object(entries$1, message$1) {
	return {
		kind: "schema",
		type: "object",
		reference: object,
		expects: "Object",
		async: false,
		entries: entries$1,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			const input = dataset.value;
			if (input && typeof input === "object") {
				dataset.typed = true;
				dataset.value = {};
				for (const key in this.entries) {
					const valueSchema = this.entries[key];
					if (key in input || (valueSchema.type === "exact_optional" || valueSchema.type === "optional" || valueSchema.type === "nullish") && valueSchema.default !== void 0) {
						const value$1 = key in input ? input[key] : /* @__PURE__ */ getDefault(valueSchema);
						const valueDataset = valueSchema["~run"]({ value: value$1 }, config$1);
						if (valueDataset.issues) {
							const pathItem = {
								type: "object",
								origin: "value",
								input,
								key,
								value: value$1
							};
							for (const issue of valueDataset.issues) {
								if (issue.path) issue.path.unshift(pathItem);
								else issue.path = [pathItem];
								dataset.issues?.push(issue);
							}
							if (!dataset.issues) dataset.issues = valueDataset.issues;
							if (config$1.abortEarly) {
								dataset.typed = false;
								break;
							}
						}
						if (!valueDataset.typed) dataset.typed = false;
						dataset.value[key] = valueDataset.value;
					} else if (valueSchema.fallback !== void 0) dataset.value[key] = /* @__PURE__ */ getFallback(valueSchema);
					else if (valueSchema.type !== "exact_optional" && valueSchema.type !== "optional" && valueSchema.type !== "nullish") {
						_addIssue(this, "key", dataset, config$1, {
							input: void 0,
							expected: `"${key}"`,
							path: [{
								type: "object",
								origin: "key",
								input,
								key,
								value: input[key]
							}]
						});
						if (config$1.abortEarly) break;
					}
				}
			} else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/object/objectAsync.ts
/* @__NO_SIDE_EFFECTS__ */
function objectAsync(entries$1, message$1) {
	return {
		kind: "schema",
		type: "object",
		reference: objectAsync,
		expects: "Object",
		async: true,
		entries: entries$1,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		async "~run"(dataset, config$1) {
			const input = dataset.value;
			if (input && typeof input === "object") {
				dataset.typed = true;
				dataset.value = {};
				const valueDatasets = await Promise.all(Object.entries(this.entries).map(async ([key, valueSchema]) => {
					if (key in input || (valueSchema.type === "exact_optional" || valueSchema.type === "optional" || valueSchema.type === "nullish") && valueSchema.default !== void 0) {
						const value$1 = key in input ? input[key] : await /* @__PURE__ */ getDefault(valueSchema);
						return [
							key,
							value$1,
							valueSchema,
							await valueSchema["~run"]({ value: value$1 }, config$1)
						];
					}
					return [
						key,
						input[key],
						valueSchema,
						null
					];
				}));
				for (const [key, value$1, valueSchema, valueDataset] of valueDatasets) if (valueDataset) {
					if (valueDataset.issues) {
						const pathItem = {
							type: "object",
							origin: "value",
							input,
							key,
							value: value$1
						};
						for (const issue of valueDataset.issues) {
							if (issue.path) issue.path.unshift(pathItem);
							else issue.path = [pathItem];
							dataset.issues?.push(issue);
						}
						if (!dataset.issues) dataset.issues = valueDataset.issues;
						if (config$1.abortEarly) {
							dataset.typed = false;
							break;
						}
					}
					if (!valueDataset.typed) dataset.typed = false;
					dataset.value[key] = valueDataset.value;
				} else if (valueSchema.fallback !== void 0) dataset.value[key] = await /* @__PURE__ */ getFallback(valueSchema);
				else if (valueSchema.type !== "exact_optional" && valueSchema.type !== "optional" && valueSchema.type !== "nullish") {
					_addIssue(this, "key", dataset, config$1, {
						input: void 0,
						expected: `"${key}"`,
						path: [{
							type: "object",
							origin: "key",
							input,
							key,
							value: value$1
						}]
					});
					if (config$1.abortEarly) break;
				}
			} else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/objectWithRest/objectWithRest.ts
/* @__NO_SIDE_EFFECTS__ */
function objectWithRest(entries$1, rest, message$1) {
	return {
		kind: "schema",
		type: "object_with_rest",
		reference: objectWithRest,
		expects: "Object",
		async: false,
		entries: entries$1,
		rest,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			const input = dataset.value;
			if (input && typeof input === "object") {
				dataset.typed = true;
				dataset.value = {};
				for (const key in this.entries) {
					const valueSchema = this.entries[key];
					if (key in input || (valueSchema.type === "exact_optional" || valueSchema.type === "optional" || valueSchema.type === "nullish") && valueSchema.default !== void 0) {
						const value$1 = key in input ? input[key] : /* @__PURE__ */ getDefault(valueSchema);
						const valueDataset = valueSchema["~run"]({ value: value$1 }, config$1);
						if (valueDataset.issues) {
							const pathItem = {
								type: "object",
								origin: "value",
								input,
								key,
								value: value$1
							};
							for (const issue of valueDataset.issues) {
								if (issue.path) issue.path.unshift(pathItem);
								else issue.path = [pathItem];
								dataset.issues?.push(issue);
							}
							if (!dataset.issues) dataset.issues = valueDataset.issues;
							if (config$1.abortEarly) {
								dataset.typed = false;
								break;
							}
						}
						if (!valueDataset.typed) dataset.typed = false;
						dataset.value[key] = valueDataset.value;
					} else if (valueSchema.fallback !== void 0) dataset.value[key] = /* @__PURE__ */ getFallback(valueSchema);
					else if (valueSchema.type !== "exact_optional" && valueSchema.type !== "optional" && valueSchema.type !== "nullish") {
						_addIssue(this, "key", dataset, config$1, {
							input: void 0,
							expected: `"${key}"`,
							path: [{
								type: "object",
								origin: "key",
								input,
								key,
								value: input[key]
							}]
						});
						if (config$1.abortEarly) break;
					}
				}
				if (!dataset.issues || !config$1.abortEarly) {
					for (const key in input) if (/* @__PURE__ */ _isValidObjectKey(input, key) && !(key in this.entries)) {
						const valueDataset = this.rest["~run"]({ value: input[key] }, config$1);
						if (valueDataset.issues) {
							const pathItem = {
								type: "object",
								origin: "value",
								input,
								key,
								value: input[key]
							};
							for (const issue of valueDataset.issues) {
								if (issue.path) issue.path.unshift(pathItem);
								else issue.path = [pathItem];
								dataset.issues?.push(issue);
							}
							if (!dataset.issues) dataset.issues = valueDataset.issues;
							if (config$1.abortEarly) {
								dataset.typed = false;
								break;
							}
						}
						if (!valueDataset.typed) dataset.typed = false;
						dataset.value[key] = valueDataset.value;
					}
				}
			} else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/objectWithRest/objectWithRestAsync.ts
/* @__NO_SIDE_EFFECTS__ */
function objectWithRestAsync(entries$1, rest, message$1) {
	return {
		kind: "schema",
		type: "object_with_rest",
		reference: objectWithRestAsync,
		expects: "Object",
		async: true,
		entries: entries$1,
		rest,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		async "~run"(dataset, config$1) {
			const input = dataset.value;
			if (input && typeof input === "object") {
				dataset.typed = true;
				dataset.value = {};
				const [normalDatasets, restDatasets] = await Promise.all([Promise.all(Object.entries(this.entries).map(async ([key, valueSchema]) => {
					if (key in input || (valueSchema.type === "exact_optional" || valueSchema.type === "optional" || valueSchema.type === "nullish") && valueSchema.default !== void 0) {
						const value$1 = key in input ? input[key] : await /* @__PURE__ */ getDefault(valueSchema);
						return [
							key,
							value$1,
							valueSchema,
							await valueSchema["~run"]({ value: value$1 }, config$1)
						];
					}
					return [
						key,
						input[key],
						valueSchema,
						null
					];
				})), Promise.all(Object.entries(input).filter(([key]) => /* @__PURE__ */ _isValidObjectKey(input, key) && !(key in this.entries)).map(async ([key, value$1]) => [
					key,
					value$1,
					await this.rest["~run"]({ value: value$1 }, config$1)
				]))]);
				for (const [key, value$1, valueSchema, valueDataset] of normalDatasets) if (valueDataset) {
					if (valueDataset.issues) {
						const pathItem = {
							type: "object",
							origin: "value",
							input,
							key,
							value: value$1
						};
						for (const issue of valueDataset.issues) {
							if (issue.path) issue.path.unshift(pathItem);
							else issue.path = [pathItem];
							dataset.issues?.push(issue);
						}
						if (!dataset.issues) dataset.issues = valueDataset.issues;
						if (config$1.abortEarly) {
							dataset.typed = false;
							break;
						}
					}
					if (!valueDataset.typed) dataset.typed = false;
					dataset.value[key] = valueDataset.value;
				} else if (valueSchema.fallback !== void 0) dataset.value[key] = await /* @__PURE__ */ getFallback(valueSchema);
				else if (valueSchema.type !== "exact_optional" && valueSchema.type !== "optional" && valueSchema.type !== "nullish") {
					_addIssue(this, "key", dataset, config$1, {
						input: void 0,
						expected: `"${key}"`,
						path: [{
							type: "object",
							origin: "key",
							input,
							key,
							value: value$1
						}]
					});
					if (config$1.abortEarly) break;
				}
				if (!dataset.issues || !config$1.abortEarly) for (const [key, value$1, valueDataset] of restDatasets) {
					if (valueDataset.issues) {
						const pathItem = {
							type: "object",
							origin: "value",
							input,
							key,
							value: value$1
						};
						for (const issue of valueDataset.issues) {
							if (issue.path) issue.path.unshift(pathItem);
							else issue.path = [pathItem];
							dataset.issues?.push(issue);
						}
						if (!dataset.issues) dataset.issues = valueDataset.issues;
						if (config$1.abortEarly) {
							dataset.typed = false;
							break;
						}
					}
					if (!valueDataset.typed) dataset.typed = false;
					dataset.value[key] = valueDataset.value;
				}
			} else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/optional/optional.ts
/* @__NO_SIDE_EFFECTS__ */
function optional(wrapped, default_) {
	return {
		kind: "schema",
		type: "optional",
		reference: optional,
		expects: `(${wrapped.expects} | undefined)`,
		async: false,
		wrapped,
		default: default_,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			if (dataset.value === void 0) {
				if (this.default !== void 0) dataset.value = /* @__PURE__ */ getDefault(this, dataset, config$1);
				if (dataset.value === void 0) {
					dataset.typed = true;
					return dataset;
				}
			}
			return this.wrapped["~run"](dataset, config$1);
		}
	};
}

//#endregion
//#region src/schemas/optional/optionalAsync.ts
/* @__NO_SIDE_EFFECTS__ */
function optionalAsync(wrapped, default_) {
	return {
		kind: "schema",
		type: "optional",
		reference: optionalAsync,
		expects: `(${wrapped.expects} | undefined)`,
		async: true,
		wrapped,
		default: default_,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		async "~run"(dataset, config$1) {
			if (dataset.value === void 0) {
				if (this.default !== void 0) dataset.value = await /* @__PURE__ */ getDefault(this, dataset, config$1);
				if (dataset.value === void 0) {
					dataset.typed = true;
					return dataset;
				}
			}
			return this.wrapped["~run"](dataset, config$1);
		}
	};
}

//#endregion
//#region src/schemas/picklist/picklist.ts
/* @__NO_SIDE_EFFECTS__ */
function picklist(options, message$1) {
	return {
		kind: "schema",
		type: "picklist",
		reference: picklist,
		expects: /* @__PURE__ */ _joinExpects(options.map(_stringify), "|"),
		async: false,
		options,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			if (this.options.includes(dataset.value)) dataset.typed = true;
			else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/promise/promise.ts
/* @__NO_SIDE_EFFECTS__ */
function promise(message$1) {
	return {
		kind: "schema",
		type: "promise",
		reference: promise,
		expects: "Promise",
		async: false,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			if (dataset.value instanceof Promise) dataset.typed = true;
			else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/record/record.ts
/* @__NO_SIDE_EFFECTS__ */
function record(key, value$1, message$1) {
	return {
		kind: "schema",
		type: "record",
		reference: record,
		expects: "Object",
		async: false,
		key,
		value: value$1,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			const input = dataset.value;
			if (input && typeof input === "object") {
				dataset.typed = true;
				dataset.value = {};
				for (const entryKey in input) if (/* @__PURE__ */ _isValidObjectKey(input, entryKey)) {
					const entryValue = input[entryKey];
					const keyDataset = this.key["~run"]({ value: entryKey }, config$1);
					if (keyDataset.issues) {
						const pathItem = {
							type: "object",
							origin: "key",
							input,
							key: entryKey,
							value: entryValue
						};
						for (const issue of keyDataset.issues) {
							issue.path = [pathItem];
							dataset.issues?.push(issue);
						}
						if (!dataset.issues) dataset.issues = keyDataset.issues;
						if (config$1.abortEarly) {
							dataset.typed = false;
							break;
						}
					}
					const valueDataset = this.value["~run"]({ value: entryValue }, config$1);
					if (valueDataset.issues) {
						const pathItem = {
							type: "object",
							origin: "value",
							input,
							key: entryKey,
							value: entryValue
						};
						for (const issue of valueDataset.issues) {
							if (issue.path) issue.path.unshift(pathItem);
							else issue.path = [pathItem];
							dataset.issues?.push(issue);
						}
						if (!dataset.issues) dataset.issues = valueDataset.issues;
						if (config$1.abortEarly) {
							dataset.typed = false;
							break;
						}
					}
					if (!keyDataset.typed || !valueDataset.typed) dataset.typed = false;
					if (keyDataset.typed) dataset.value[keyDataset.value] = valueDataset.value;
				}
			} else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/record/recordAsync.ts
/* @__NO_SIDE_EFFECTS__ */
function recordAsync(key, value$1, message$1) {
	return {
		kind: "schema",
		type: "record",
		reference: recordAsync,
		expects: "Object",
		async: true,
		key,
		value: value$1,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		async "~run"(dataset, config$1) {
			const input = dataset.value;
			if (input && typeof input === "object") {
				dataset.typed = true;
				dataset.value = {};
				const datasets = await Promise.all(Object.entries(input).filter(([key$1]) => /* @__PURE__ */ _isValidObjectKey(input, key$1)).map(([entryKey, entryValue]) => Promise.all([
					entryKey,
					entryValue,
					this.key["~run"]({ value: entryKey }, config$1),
					this.value["~run"]({ value: entryValue }, config$1)
				])));
				for (const [entryKey, entryValue, keyDataset, valueDataset] of datasets) {
					if (keyDataset.issues) {
						const pathItem = {
							type: "object",
							origin: "key",
							input,
							key: entryKey,
							value: entryValue
						};
						for (const issue of keyDataset.issues) {
							issue.path = [pathItem];
							dataset.issues?.push(issue);
						}
						if (!dataset.issues) dataset.issues = keyDataset.issues;
						if (config$1.abortEarly) {
							dataset.typed = false;
							break;
						}
					}
					if (valueDataset.issues) {
						const pathItem = {
							type: "object",
							origin: "value",
							input,
							key: entryKey,
							value: entryValue
						};
						for (const issue of valueDataset.issues) {
							if (issue.path) issue.path.unshift(pathItem);
							else issue.path = [pathItem];
							dataset.issues?.push(issue);
						}
						if (!dataset.issues) dataset.issues = valueDataset.issues;
						if (config$1.abortEarly) {
							dataset.typed = false;
							break;
						}
					}
					if (!keyDataset.typed || !valueDataset.typed) dataset.typed = false;
					if (keyDataset.typed) dataset.value[keyDataset.value] = valueDataset.value;
				}
			} else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/set/set.ts
/* @__NO_SIDE_EFFECTS__ */
function set$1(value$1, message$1) {
	return {
		kind: "schema",
		type: "set",
		reference: set$1,
		expects: "Set",
		async: false,
		value: value$1,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			const input = dataset.value;
			if (input instanceof Set) {
				dataset.typed = true;
				dataset.value = /* @__PURE__ */ new Set();
				for (const inputValue of input) {
					const valueDataset = this.value["~run"]({ value: inputValue }, config$1);
					if (valueDataset.issues) {
						const pathItem = {
							type: "set",
							origin: "value",
							input,
							key: null,
							value: inputValue
						};
						for (const issue of valueDataset.issues) {
							if (issue.path) issue.path.unshift(pathItem);
							else issue.path = [pathItem];
							dataset.issues?.push(issue);
						}
						if (!dataset.issues) dataset.issues = valueDataset.issues;
						if (config$1.abortEarly) {
							dataset.typed = false;
							break;
						}
					}
					if (!valueDataset.typed) dataset.typed = false;
					dataset.value.add(valueDataset.value);
				}
			} else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/set/setAsync.ts
/* @__NO_SIDE_EFFECTS__ */
function setAsync(value$1, message$1) {
	return {
		kind: "schema",
		type: "set",
		reference: setAsync,
		expects: "Set",
		async: true,
		value: value$1,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		async "~run"(dataset, config$1) {
			const input = dataset.value;
			if (input instanceof Set) {
				dataset.typed = true;
				dataset.value = /* @__PURE__ */ new Set();
				const valueDatasets = await Promise.all([...input].map(async (inputValue) => [inputValue, await this.value["~run"]({ value: inputValue }, config$1)]));
				for (const [inputValue, valueDataset] of valueDatasets) {
					if (valueDataset.issues) {
						const pathItem = {
							type: "set",
							origin: "value",
							input,
							key: null,
							value: inputValue
						};
						for (const issue of valueDataset.issues) {
							if (issue.path) issue.path.unshift(pathItem);
							else issue.path = [pathItem];
							dataset.issues?.push(issue);
						}
						if (!dataset.issues) dataset.issues = valueDataset.issues;
						if (config$1.abortEarly) {
							dataset.typed = false;
							break;
						}
					}
					if (!valueDataset.typed) dataset.typed = false;
					dataset.value.add(valueDataset.value);
				}
			} else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/strictObject/strictObject.ts
/* @__NO_SIDE_EFFECTS__ */
function strictObject(entries$1, message$1) {
	return {
		kind: "schema",
		type: "strict_object",
		reference: strictObject,
		expects: "Object",
		async: false,
		entries: entries$1,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			const input = dataset.value;
			if (input && typeof input === "object") {
				dataset.typed = true;
				dataset.value = {};
				for (const key in this.entries) {
					const valueSchema = this.entries[key];
					if (key in input || (valueSchema.type === "exact_optional" || valueSchema.type === "optional" || valueSchema.type === "nullish") && valueSchema.default !== void 0) {
						const value$1 = key in input ? input[key] : /* @__PURE__ */ getDefault(valueSchema);
						const valueDataset = valueSchema["~run"]({ value: value$1 }, config$1);
						if (valueDataset.issues) {
							const pathItem = {
								type: "object",
								origin: "value",
								input,
								key,
								value: value$1
							};
							for (const issue of valueDataset.issues) {
								if (issue.path) issue.path.unshift(pathItem);
								else issue.path = [pathItem];
								dataset.issues?.push(issue);
							}
							if (!dataset.issues) dataset.issues = valueDataset.issues;
							if (config$1.abortEarly) {
								dataset.typed = false;
								break;
							}
						}
						if (!valueDataset.typed) dataset.typed = false;
						dataset.value[key] = valueDataset.value;
					} else if (valueSchema.fallback !== void 0) dataset.value[key] = /* @__PURE__ */ getFallback(valueSchema);
					else if (valueSchema.type !== "exact_optional" && valueSchema.type !== "optional" && valueSchema.type !== "nullish") {
						_addIssue(this, "key", dataset, config$1, {
							input: void 0,
							expected: `"${key}"`,
							path: [{
								type: "object",
								origin: "key",
								input,
								key,
								value: input[key]
							}]
						});
						if (config$1.abortEarly) break;
					}
				}
				if (!dataset.issues || !config$1.abortEarly) {
					for (const key in input) if (!(key in this.entries)) {
						_addIssue(this, "key", dataset, config$1, {
							input: key,
							expected: "never",
							path: [{
								type: "object",
								origin: "key",
								input,
								key,
								value: input[key]
							}]
						});
						break;
					}
				}
			} else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/strictObject/strictObjectAsync.ts
/* @__NO_SIDE_EFFECTS__ */
function strictObjectAsync(entries$1, message$1) {
	return {
		kind: "schema",
		type: "strict_object",
		reference: strictObjectAsync,
		expects: "Object",
		async: true,
		entries: entries$1,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		async "~run"(dataset, config$1) {
			const input = dataset.value;
			if (input && typeof input === "object") {
				dataset.typed = true;
				dataset.value = {};
				const valueDatasets = await Promise.all(Object.entries(this.entries).map(async ([key, valueSchema]) => {
					if (key in input || (valueSchema.type === "exact_optional" || valueSchema.type === "optional" || valueSchema.type === "nullish") && valueSchema.default !== void 0) {
						const value$1 = key in input ? input[key] : await /* @__PURE__ */ getDefault(valueSchema);
						return [
							key,
							value$1,
							valueSchema,
							await valueSchema["~run"]({ value: value$1 }, config$1)
						];
					}
					return [
						key,
						input[key],
						valueSchema,
						null
					];
				}));
				for (const [key, value$1, valueSchema, valueDataset] of valueDatasets) if (valueDataset) {
					if (valueDataset.issues) {
						const pathItem = {
							type: "object",
							origin: "value",
							input,
							key,
							value: value$1
						};
						for (const issue of valueDataset.issues) {
							if (issue.path) issue.path.unshift(pathItem);
							else issue.path = [pathItem];
							dataset.issues?.push(issue);
						}
						if (!dataset.issues) dataset.issues = valueDataset.issues;
						if (config$1.abortEarly) {
							dataset.typed = false;
							break;
						}
					}
					if (!valueDataset.typed) dataset.typed = false;
					dataset.value[key] = valueDataset.value;
				} else if (valueSchema.fallback !== void 0) dataset.value[key] = await /* @__PURE__ */ getFallback(valueSchema);
				else if (valueSchema.type !== "exact_optional" && valueSchema.type !== "optional" && valueSchema.type !== "nullish") {
					_addIssue(this, "key", dataset, config$1, {
						input: void 0,
						expected: `"${key}"`,
						path: [{
							type: "object",
							origin: "key",
							input,
							key,
							value: value$1
						}]
					});
					if (config$1.abortEarly) break;
				}
				if (!dataset.issues || !config$1.abortEarly) {
					for (const key in input) if (!(key in this.entries)) {
						_addIssue(this, "key", dataset, config$1, {
							input: key,
							expected: "never",
							path: [{
								type: "object",
								origin: "key",
								input,
								key,
								value: input[key]
							}]
						});
						break;
					}
				}
			} else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/strictTuple/strictTuple.ts
/* @__NO_SIDE_EFFECTS__ */
function strictTuple(items, message$1) {
	return {
		kind: "schema",
		type: "strict_tuple",
		reference: strictTuple,
		expects: "Array",
		async: false,
		items,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			const input = dataset.value;
			if (Array.isArray(input)) {
				dataset.typed = true;
				dataset.value = [];
				for (let key = 0; key < this.items.length; key++) {
					const value$1 = input[key];
					const itemDataset = this.items[key]["~run"]({ value: value$1 }, config$1);
					if (itemDataset.issues) {
						const pathItem = {
							type: "array",
							origin: "value",
							input,
							key,
							value: value$1
						};
						for (const issue of itemDataset.issues) {
							if (issue.path) issue.path.unshift(pathItem);
							else issue.path = [pathItem];
							dataset.issues?.push(issue);
						}
						if (!dataset.issues) dataset.issues = itemDataset.issues;
						if (config$1.abortEarly) {
							dataset.typed = false;
							break;
						}
					}
					if (!itemDataset.typed) dataset.typed = false;
					dataset.value.push(itemDataset.value);
				}
				if (!(dataset.issues && config$1.abortEarly) && this.items.length < input.length) _addIssue(this, "type", dataset, config$1, {
					input: input[this.items.length],
					expected: "never",
					path: [{
						type: "array",
						origin: "value",
						input,
						key: this.items.length,
						value: input[this.items.length]
					}]
				});
			} else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/strictTuple/strictTupleAsync.ts
/* @__NO_SIDE_EFFECTS__ */
function strictTupleAsync(items, message$1) {
	return {
		kind: "schema",
		type: "strict_tuple",
		reference: strictTupleAsync,
		expects: "Array",
		async: true,
		items,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		async "~run"(dataset, config$1) {
			const input = dataset.value;
			if (Array.isArray(input)) {
				dataset.typed = true;
				dataset.value = [];
				const itemDatasets = await Promise.all(this.items.map(async (item, key) => {
					const value$1 = input[key];
					return [
						key,
						value$1,
						await item["~run"]({ value: value$1 }, config$1)
					];
				}));
				for (const [key, value$1, itemDataset] of itemDatasets) {
					if (itemDataset.issues) {
						const pathItem = {
							type: "array",
							origin: "value",
							input,
							key,
							value: value$1
						};
						for (const issue of itemDataset.issues) {
							if (issue.path) issue.path.unshift(pathItem);
							else issue.path = [pathItem];
							dataset.issues?.push(issue);
						}
						if (!dataset.issues) dataset.issues = itemDataset.issues;
						if (config$1.abortEarly) {
							dataset.typed = false;
							break;
						}
					}
					if (!itemDataset.typed) dataset.typed = false;
					dataset.value.push(itemDataset.value);
				}
				if (!(dataset.issues && config$1.abortEarly) && this.items.length < input.length) _addIssue(this, "type", dataset, config$1, {
					input: input[this.items.length],
					expected: "never",
					path: [{
						type: "array",
						origin: "value",
						input,
						key: this.items.length,
						value: input[this.items.length]
					}]
				});
			} else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/string/string.ts
/* @__NO_SIDE_EFFECTS__ */
function string(message$1) {
	return {
		kind: "schema",
		type: "string",
		reference: string,
		expects: "string",
		async: false,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			if (typeof dataset.value === "string") dataset.typed = true;
			else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/symbol/symbol.ts
/* @__NO_SIDE_EFFECTS__ */
function symbol(message$1) {
	return {
		kind: "schema",
		type: "symbol",
		reference: symbol,
		expects: "symbol",
		async: false,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			if (typeof dataset.value === "symbol") dataset.typed = true;
			else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/tuple/tuple.ts
/* @__NO_SIDE_EFFECTS__ */
function tuple(items, message$1) {
	return {
		kind: "schema",
		type: "tuple",
		reference: tuple,
		expects: "Array",
		async: false,
		items,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			const input = dataset.value;
			if (Array.isArray(input)) {
				dataset.typed = true;
				dataset.value = [];
				for (let key = 0; key < this.items.length; key++) {
					const value$1 = input[key];
					const itemDataset = this.items[key]["~run"]({ value: value$1 }, config$1);
					if (itemDataset.issues) {
						const pathItem = {
							type: "array",
							origin: "value",
							input,
							key,
							value: value$1
						};
						for (const issue of itemDataset.issues) {
							if (issue.path) issue.path.unshift(pathItem);
							else issue.path = [pathItem];
							dataset.issues?.push(issue);
						}
						if (!dataset.issues) dataset.issues = itemDataset.issues;
						if (config$1.abortEarly) {
							dataset.typed = false;
							break;
						}
					}
					if (!itemDataset.typed) dataset.typed = false;
					dataset.value.push(itemDataset.value);
				}
			} else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/tuple/tupleAsync.ts
/* @__NO_SIDE_EFFECTS__ */
function tupleAsync(items, message$1) {
	return {
		kind: "schema",
		type: "tuple",
		reference: tupleAsync,
		expects: "Array",
		async: true,
		items,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		async "~run"(dataset, config$1) {
			const input = dataset.value;
			if (Array.isArray(input)) {
				dataset.typed = true;
				dataset.value = [];
				const itemDatasets = await Promise.all(this.items.map(async (item, key) => {
					const value$1 = input[key];
					return [
						key,
						value$1,
						await item["~run"]({ value: value$1 }, config$1)
					];
				}));
				for (const [key, value$1, itemDataset] of itemDatasets) {
					if (itemDataset.issues) {
						const pathItem = {
							type: "array",
							origin: "value",
							input,
							key,
							value: value$1
						};
						for (const issue of itemDataset.issues) {
							if (issue.path) issue.path.unshift(pathItem);
							else issue.path = [pathItem];
							dataset.issues?.push(issue);
						}
						if (!dataset.issues) dataset.issues = itemDataset.issues;
						if (config$1.abortEarly) {
							dataset.typed = false;
							break;
						}
					}
					if (!itemDataset.typed) dataset.typed = false;
					dataset.value.push(itemDataset.value);
				}
			} else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/tupleWithRest/tupleWithRest.ts
/* @__NO_SIDE_EFFECTS__ */
function tupleWithRest(items, rest, message$1) {
	return {
		kind: "schema",
		type: "tuple_with_rest",
		reference: tupleWithRest,
		expects: "Array",
		async: false,
		items,
		rest,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			const input = dataset.value;
			if (Array.isArray(input)) {
				dataset.typed = true;
				dataset.value = [];
				for (let key = 0; key < this.items.length; key++) {
					const value$1 = input[key];
					const itemDataset = this.items[key]["~run"]({ value: value$1 }, config$1);
					if (itemDataset.issues) {
						const pathItem = {
							type: "array",
							origin: "value",
							input,
							key,
							value: value$1
						};
						for (const issue of itemDataset.issues) {
							if (issue.path) issue.path.unshift(pathItem);
							else issue.path = [pathItem];
							dataset.issues?.push(issue);
						}
						if (!dataset.issues) dataset.issues = itemDataset.issues;
						if (config$1.abortEarly) {
							dataset.typed = false;
							break;
						}
					}
					if (!itemDataset.typed) dataset.typed = false;
					dataset.value.push(itemDataset.value);
				}
				if (!dataset.issues || !config$1.abortEarly) for (let key = this.items.length; key < input.length; key++) {
					const value$1 = input[key];
					const itemDataset = this.rest["~run"]({ value: value$1 }, config$1);
					if (itemDataset.issues) {
						const pathItem = {
							type: "array",
							origin: "value",
							input,
							key,
							value: value$1
						};
						for (const issue of itemDataset.issues) {
							if (issue.path) issue.path.unshift(pathItem);
							else issue.path = [pathItem];
							dataset.issues?.push(issue);
						}
						if (!dataset.issues) dataset.issues = itemDataset.issues;
						if (config$1.abortEarly) {
							dataset.typed = false;
							break;
						}
					}
					if (!itemDataset.typed) dataset.typed = false;
					dataset.value.push(itemDataset.value);
				}
			} else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/tupleWithRest/tupleWithRestAsync.ts
/* @__NO_SIDE_EFFECTS__ */
function tupleWithRestAsync(items, rest, message$1) {
	return {
		kind: "schema",
		type: "tuple_with_rest",
		reference: tupleWithRestAsync,
		expects: "Array",
		async: true,
		items,
		rest,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		async "~run"(dataset, config$1) {
			const input = dataset.value;
			if (Array.isArray(input)) {
				dataset.typed = true;
				dataset.value = [];
				const [normalDatasets, restDatasets] = await Promise.all([Promise.all(this.items.map(async (item, key) => {
					const value$1 = input[key];
					return [
						key,
						value$1,
						await item["~run"]({ value: value$1 }, config$1)
					];
				})), Promise.all(input.slice(this.items.length).map(async (value$1, key) => {
					return [
						key + this.items.length,
						value$1,
						await this.rest["~run"]({ value: value$1 }, config$1)
					];
				}))]);
				for (const [key, value$1, itemDataset] of normalDatasets) {
					if (itemDataset.issues) {
						const pathItem = {
							type: "array",
							origin: "value",
							input,
							key,
							value: value$1
						};
						for (const issue of itemDataset.issues) {
							if (issue.path) issue.path.unshift(pathItem);
							else issue.path = [pathItem];
							dataset.issues?.push(issue);
						}
						if (!dataset.issues) dataset.issues = itemDataset.issues;
						if (config$1.abortEarly) {
							dataset.typed = false;
							break;
						}
					}
					if (!itemDataset.typed) dataset.typed = false;
					dataset.value.push(itemDataset.value);
				}
				if (!dataset.issues || !config$1.abortEarly) for (const [key, value$1, itemDataset] of restDatasets) {
					if (itemDataset.issues) {
						const pathItem = {
							type: "array",
							origin: "value",
							input,
							key,
							value: value$1
						};
						for (const issue of itemDataset.issues) {
							if (issue.path) issue.path.unshift(pathItem);
							else issue.path = [pathItem];
							dataset.issues?.push(issue);
						}
						if (!dataset.issues) dataset.issues = itemDataset.issues;
						if (config$1.abortEarly) {
							dataset.typed = false;
							break;
						}
					}
					if (!itemDataset.typed) dataset.typed = false;
					dataset.value.push(itemDataset.value);
				}
			} else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/undefined/undefined.ts
/* @__NO_SIDE_EFFECTS__ */
function undefined_(message$1) {
	return {
		kind: "schema",
		type: "undefined",
		reference: undefined_,
		expects: "undefined",
		async: false,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			if (dataset.value === void 0) dataset.typed = true;
			else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/undefinedable/undefinedable.ts
/* @__NO_SIDE_EFFECTS__ */
function undefinedable(wrapped, default_) {
	return {
		kind: "schema",
		type: "undefinedable",
		reference: undefinedable,
		expects: `(${wrapped.expects} | undefined)`,
		async: false,
		wrapped,
		default: default_,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			if (dataset.value === void 0) {
				if (this.default !== void 0) dataset.value = /* @__PURE__ */ getDefault(this, dataset, config$1);
				if (dataset.value === void 0) {
					dataset.typed = true;
					return dataset;
				}
			}
			return this.wrapped["~run"](dataset, config$1);
		}
	};
}

//#endregion
//#region src/schemas/undefinedable/undefinedableAsync.ts
/* @__NO_SIDE_EFFECTS__ */
function undefinedableAsync(wrapped, default_) {
	return {
		kind: "schema",
		type: "undefinedable",
		reference: undefinedableAsync,
		expects: `(${wrapped.expects} | undefined)`,
		async: true,
		wrapped,
		default: default_,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		async "~run"(dataset, config$1) {
			if (dataset.value === void 0) {
				if (this.default !== void 0) dataset.value = await /* @__PURE__ */ getDefault(this, dataset, config$1);
				if (dataset.value === void 0) {
					dataset.typed = true;
					return dataset;
				}
			}
			return this.wrapped["~run"](dataset, config$1);
		}
	};
}

//#endregion
//#region src/schemas/union/utils/_subIssues/_subIssues.ts
/**
* Returns the sub issues of the provided datasets for the union issue.
*
* @param datasets The datasets.
*
* @returns The sub issues.
*
* @internal
*/
/* @__NO_SIDE_EFFECTS__ */
function _subIssues(datasets) {
	let issues;
	if (datasets) for (const dataset of datasets) if (issues) issues.push(...dataset.issues);
	else issues = dataset.issues;
	return issues;
}

//#endregion
//#region src/schemas/union/union.ts
/* @__NO_SIDE_EFFECTS__ */
function union(options, message$1) {
	return {
		kind: "schema",
		type: "union",
		reference: union,
		expects: /* @__PURE__ */ _joinExpects(options.map((option) => option.expects), "|"),
		async: false,
		options,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			let validDataset;
			let typedDatasets;
			let untypedDatasets;
			for (const schema of this.options) {
				const optionDataset = schema["~run"]({ value: dataset.value }, config$1);
				if (optionDataset.typed) if (optionDataset.issues) if (typedDatasets) typedDatasets.push(optionDataset);
				else typedDatasets = [optionDataset];
				else {
					validDataset = optionDataset;
					break;
				}
				else if (untypedDatasets) untypedDatasets.push(optionDataset);
				else untypedDatasets = [optionDataset];
			}
			if (validDataset) return validDataset;
			if (typedDatasets) {
				if (typedDatasets.length === 1) return typedDatasets[0];
				_addIssue(this, "type", dataset, config$1, { issues: /* @__PURE__ */ _subIssues(typedDatasets) });
				dataset.typed = true;
			} else if (untypedDatasets?.length === 1) return untypedDatasets[0];
			else _addIssue(this, "type", dataset, config$1, { issues: /* @__PURE__ */ _subIssues(untypedDatasets) });
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/union/unionAsync.ts
/* @__NO_SIDE_EFFECTS__ */
function unionAsync(options, message$1) {
	return {
		kind: "schema",
		type: "union",
		reference: unionAsync,
		expects: /* @__PURE__ */ _joinExpects(options.map((option) => option.expects), "|"),
		async: true,
		options,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		async "~run"(dataset, config$1) {
			let validDataset;
			let typedDatasets;
			let untypedDatasets;
			for (const schema of this.options) {
				const optionDataset = await schema["~run"]({ value: dataset.value }, config$1);
				if (optionDataset.typed) if (optionDataset.issues) if (typedDatasets) typedDatasets.push(optionDataset);
				else typedDatasets = [optionDataset];
				else {
					validDataset = optionDataset;
					break;
				}
				else if (untypedDatasets) untypedDatasets.push(optionDataset);
				else untypedDatasets = [optionDataset];
			}
			if (validDataset) return validDataset;
			if (typedDatasets) {
				if (typedDatasets.length === 1) return typedDatasets[0];
				_addIssue(this, "type", dataset, config$1, { issues: /* @__PURE__ */ _subIssues(typedDatasets) });
				dataset.typed = true;
			} else if (untypedDatasets?.length === 1) return untypedDatasets[0];
			else _addIssue(this, "type", dataset, config$1, { issues: /* @__PURE__ */ _subIssues(untypedDatasets) });
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/unknown/unknown.ts
/**
* Creates a unknown schema.
*
* @returns A unknown schema.
*/
/* @__NO_SIDE_EFFECTS__ */
function unknown() {
	return {
		kind: "schema",
		type: "unknown",
		reference: unknown,
		expects: "unknown",
		async: false,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset) {
			dataset.typed = true;
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/variant/variant.ts
/* @__NO_SIDE_EFFECTS__ */
function variant(key, options, message$1) {
	return {
		kind: "schema",
		type: "variant",
		reference: variant,
		expects: "Object",
		async: false,
		key,
		options,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			const input = dataset.value;
			if (input && typeof input === "object") {
				let outputDataset;
				let maxDiscriminatorPriority = 0;
				let invalidDiscriminatorKey = this.key;
				let expectedDiscriminators = [];
				const parseOptions = (variant$1, allKeys) => {
					for (const schema of variant$1.options) {
						if (schema.type === "variant") parseOptions(schema, new Set(allKeys).add(schema.key));
						else {
							let keysAreValid = true;
							let currentPriority = 0;
							for (const currentKey of allKeys) {
								const discriminatorSchema = schema.entries[currentKey];
								if (currentKey in input ? discriminatorSchema["~run"]({
									typed: false,
									value: input[currentKey]
								}, { abortEarly: true }).issues : discriminatorSchema.type !== "exact_optional" && discriminatorSchema.type !== "optional" && discriminatorSchema.type !== "nullish") {
									keysAreValid = false;
									if (invalidDiscriminatorKey !== currentKey && (maxDiscriminatorPriority < currentPriority || maxDiscriminatorPriority === currentPriority && currentKey in input && !(invalidDiscriminatorKey in input))) {
										maxDiscriminatorPriority = currentPriority;
										invalidDiscriminatorKey = currentKey;
										expectedDiscriminators = [];
									}
									if (invalidDiscriminatorKey === currentKey) expectedDiscriminators.push(schema.entries[currentKey].expects);
									break;
								}
								currentPriority++;
							}
							if (keysAreValid) {
								const optionDataset = schema["~run"]({ value: input }, config$1);
								if (!outputDataset || !outputDataset.typed && optionDataset.typed) outputDataset = optionDataset;
							}
						}
						if (outputDataset && !outputDataset.issues) break;
					}
				};
				parseOptions(this, new Set([this.key]));
				if (outputDataset) return outputDataset;
				_addIssue(this, "type", dataset, config$1, {
					input: input[invalidDiscriminatorKey],
					expected: /* @__PURE__ */ _joinExpects(expectedDiscriminators, "|"),
					path: [{
						type: "object",
						origin: "value",
						input,
						key: invalidDiscriminatorKey,
						value: input[invalidDiscriminatorKey]
					}]
				});
			} else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/variant/variantAsync.ts
/* @__NO_SIDE_EFFECTS__ */
function variantAsync(key, options, message$1) {
	return {
		kind: "schema",
		type: "variant",
		reference: variantAsync,
		expects: "Object",
		async: true,
		key,
		options,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		async "~run"(dataset, config$1) {
			const input = dataset.value;
			if (input && typeof input === "object") {
				let outputDataset;
				let maxDiscriminatorPriority = 0;
				let invalidDiscriminatorKey = this.key;
				let expectedDiscriminators = [];
				const parseOptions = async (variant$1, allKeys) => {
					for (const schema of variant$1.options) {
						if (schema.type === "variant") await parseOptions(schema, new Set(allKeys).add(schema.key));
						else {
							let keysAreValid = true;
							let currentPriority = 0;
							for (const currentKey of allKeys) {
								const discriminatorSchema = schema.entries[currentKey];
								if (currentKey in input ? (await discriminatorSchema["~run"]({
									typed: false,
									value: input[currentKey]
								}, { abortEarly: true })).issues : discriminatorSchema.type !== "exact_optional" && discriminatorSchema.type !== "optional" && discriminatorSchema.type !== "nullish") {
									keysAreValid = false;
									if (invalidDiscriminatorKey !== currentKey && (maxDiscriminatorPriority < currentPriority || maxDiscriminatorPriority === currentPriority && currentKey in input && !(invalidDiscriminatorKey in input))) {
										maxDiscriminatorPriority = currentPriority;
										invalidDiscriminatorKey = currentKey;
										expectedDiscriminators = [];
									}
									if (invalidDiscriminatorKey === currentKey) expectedDiscriminators.push(schema.entries[currentKey].expects);
									break;
								}
								currentPriority++;
							}
							if (keysAreValid) {
								const optionDataset = await schema["~run"]({ value: input }, config$1);
								if (!outputDataset || !outputDataset.typed && optionDataset.typed) outputDataset = optionDataset;
							}
						}
						if (outputDataset && !outputDataset.issues) break;
					}
				};
				await parseOptions(this, new Set([this.key]));
				if (outputDataset) return outputDataset;
				_addIssue(this, "type", dataset, config$1, {
					input: input[invalidDiscriminatorKey],
					expected: /* @__PURE__ */ _joinExpects(expectedDiscriminators, "|"),
					path: [{
						type: "object",
						origin: "value",
						input,
						key: invalidDiscriminatorKey,
						value: input[invalidDiscriminatorKey]
					}]
				});
			} else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/schemas/void/void.ts
/* @__NO_SIDE_EFFECTS__ */
function void_(message$1) {
	return {
		kind: "schema",
		type: "void",
		reference: void_,
		expects: "void",
		async: false,
		message: message$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			if (dataset.value === void 0) dataset.typed = true;
			else _addIssue(this, "type", dataset, config$1);
			return dataset;
		}
	};
}

//#endregion
//#region src/methods/keyof/keyof.ts
/* @__NO_SIDE_EFFECTS__ */
function keyof(schema, message$1) {
	return /* @__PURE__ */ picklist(Object.keys(schema.entries), message$1);
}

//#endregion
//#region src/methods/message/message.ts
/**
* Changes the local message configuration of a schema.
*
* @param schema The schema to configure.
* @param message_ The error message.
*
* @returns The configured schema.
*/
/* @__NO_SIDE_EFFECTS__ */
function message(schema, message_) {
	return {
		...schema,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			return schema["~run"](dataset, {
				...config$1,
				message: message_
			});
		}
	};
}

//#endregion
//#region src/methods/omit/omit.ts
/**
* Creates a modified copy of an object schema that does not contain the
* selected entries.
*
* @param schema The schema to omit from.
* @param keys The selected entries.
*
* @returns An object schema.
*/
/* @__NO_SIDE_EFFECTS__ */
function omit(schema, keys) {
	const entries$1 = { ...schema.entries };
	for (const key of keys) delete entries$1[key];
	return {
		...schema,
		entries: entries$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		}
	};
}

//#endregion
//#region src/methods/parse/parse.ts
/**
* Parses an unknown input based on a schema.
*
* @param schema The schema to be used.
* @param input The input to be parsed.
* @param config The parse configuration.
*
* @returns The parsed input.
*/
function parse$1(schema, input, config$1) {
	const dataset = schema["~run"]({ value: input }, /* @__PURE__ */ getGlobalConfig(config$1));
	if (dataset.issues) throw new ValiError(dataset.issues);
	return dataset.value;
}

//#endregion
//#region src/methods/parse/parseAsync.ts
/**
* Parses an unknown input based on a schema.
*
* @param schema The schema to be used.
* @param input The input to be parsed.
* @param config The parse configuration.
*
* @returns The parsed input.
*/
async function parseAsync(schema, input, config$1) {
	const dataset = await schema["~run"]({ value: input }, /* @__PURE__ */ getGlobalConfig(config$1));
	if (dataset.issues) throw new ValiError(dataset.issues);
	return dataset.value;
}

//#endregion
//#region src/methods/parser/parser.ts
/* @__NO_SIDE_EFFECTS__ */
function parser(schema, config$1) {
	const func = (input) => parse$1(schema, input, config$1);
	func.schema = schema;
	func.config = config$1;
	return func;
}

//#endregion
//#region src/methods/parser/parserAsync.ts
/* @__NO_SIDE_EFFECTS__ */
function parserAsync(schema, config$1) {
	const func = (input) => parseAsync(schema, input, config$1);
	func.schema = schema;
	func.config = config$1;
	return func;
}

//#endregion
//#region src/methods/partial/partial.ts
/* @__NO_SIDE_EFFECTS__ */
function partial(schema, keys) {
	const entries$1 = {};
	for (const key in schema.entries) entries$1[key] = !keys || keys.includes(key) ? /* @__PURE__ */ optional(schema.entries[key]) : schema.entries[key];
	return {
		...schema,
		entries: entries$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		}
	};
}

//#endregion
//#region src/methods/partial/partialAsync.ts
/* @__NO_SIDE_EFFECTS__ */
function partialAsync(schema, keys) {
	const entries$1 = {};
	for (const key in schema.entries) entries$1[key] = !keys || keys.includes(key) ? /* @__PURE__ */ optionalAsync(schema.entries[key]) : schema.entries[key];
	return {
		...schema,
		entries: entries$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		}
	};
}

//#endregion
//#region src/methods/pick/pick.ts
/**
* Creates a modified copy of an object schema that contains only the selected
* entries.
*
* @param schema The schema to pick from.
* @param keys The selected entries.
*
* @returns An object schema.
*/
/* @__NO_SIDE_EFFECTS__ */
function pick(schema, keys) {
	const entries$1 = {};
	for (const key of keys) entries$1[key] = schema.entries[key];
	return {
		...schema,
		entries: entries$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		}
	};
}

//#endregion
//#region src/methods/pipe/pipe.ts
/* @__NO_SIDE_EFFECTS__ */
function pipe(...pipe$1) {
	return {
		...pipe$1[0],
		pipe: pipe$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		"~run"(dataset, config$1) {
			for (const item of pipe$1) if (item.kind !== "metadata") {
				if (dataset.issues && (item.kind === "schema" || item.kind === "transformation")) {
					dataset.typed = false;
					break;
				}
				if (!dataset.issues || !config$1.abortEarly && !config$1.abortPipeEarly) dataset = item["~run"](dataset, config$1);
			}
			return dataset;
		}
	};
}

//#endregion
//#region src/methods/pipe/pipeAsync.ts
/* @__NO_SIDE_EFFECTS__ */
function pipeAsync(...pipe$1) {
	return {
		...pipe$1[0],
		pipe: pipe$1,
		async: true,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		},
		async "~run"(dataset, config$1) {
			for (const item of pipe$1) if (item.kind !== "metadata") {
				if (dataset.issues && (item.kind === "schema" || item.kind === "transformation")) {
					dataset.typed = false;
					break;
				}
				if (!dataset.issues || !config$1.abortEarly && !config$1.abortPipeEarly) dataset = await item["~run"](dataset, config$1);
			}
			return dataset;
		}
	};
}

//#endregion
//#region src/methods/required/required.ts
/* @__NO_SIDE_EFFECTS__ */
function required(schema, arg2, arg3) {
	const keys = Array.isArray(arg2) ? arg2 : void 0;
	const message$1 = Array.isArray(arg2) ? arg3 : arg2;
	const entries$1 = {};
	for (const key in schema.entries) entries$1[key] = !keys || keys.includes(key) ? /* @__PURE__ */ nonOptional(schema.entries[key], message$1) : schema.entries[key];
	return {
		...schema,
		entries: entries$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		}
	};
}

//#endregion
//#region src/methods/required/requiredAsync.ts
/* @__NO_SIDE_EFFECTS__ */
function requiredAsync(schema, arg2, arg3) {
	const keys = Array.isArray(arg2) ? arg2 : void 0;
	const message$1 = Array.isArray(arg2) ? arg3 : arg2;
	const entries$1 = {};
	for (const key in schema.entries) entries$1[key] = !keys || keys.includes(key) ? /* @__PURE__ */ nonOptionalAsync(schema.entries[key], message$1) : schema.entries[key];
	return {
		...schema,
		entries: entries$1,
		get "~standard"() {
			return /* @__PURE__ */ _getStandardProps(this);
		}
	};
}

//#endregion
//#region src/methods/safeParse/safeParse.ts
/**
* Parses an unknown input based on a schema.
*
* @param schema The schema to be used.
* @param input The input to be parsed.
* @param config The parse configuration.
*
* @returns The parse result.
*/
/* @__NO_SIDE_EFFECTS__ */
function safeParse(schema, input, config$1) {
	const dataset = schema["~run"]({ value: input }, /* @__PURE__ */ getGlobalConfig(config$1));
	return {
		typed: dataset.typed,
		success: !dataset.issues,
		output: dataset.value,
		issues: dataset.issues
	};
}

//#endregion
//#region src/methods/safeParse/safeParseAsync.ts
/**
* Parses an unknown input based on a schema.
*
* @param schema The schema to be used.
* @param input The input to be parsed.
* @param config The parse configuration.
*
* @returns The parse result.
*/
/* @__NO_SIDE_EFFECTS__ */
async function safeParseAsync(schema, input, config$1) {
	const dataset = await schema["~run"]({ value: input }, /* @__PURE__ */ getGlobalConfig(config$1));
	return {
		typed: dataset.typed,
		success: !dataset.issues,
		output: dataset.value,
		issues: dataset.issues
	};
}

//#endregion
//#region src/methods/safeParser/safeParser.ts
/* @__NO_SIDE_EFFECTS__ */
function safeParser(schema, config$1) {
	const func = (input) => /* @__PURE__ */ safeParse(schema, input, config$1);
	func.schema = schema;
	func.config = config$1;
	return func;
}

//#endregion
//#region src/methods/safeParser/safeParserAsync.ts
/* @__NO_SIDE_EFFECTS__ */
function safeParserAsync(schema, config$1) {
	const func = (input) => /* @__PURE__ */ safeParseAsync(schema, input, config$1);
	func.schema = schema;
	func.config = config$1;
	return func;
}

//#endregion
//#region src/methods/summarize/summarize.ts
/**
* Summarize the error messages of issues in a pretty-printable multi-line string.
*
* @param issues The list of issues.
*
* @returns A summary of the issues.
*
* @beta
*/
/* @__NO_SIDE_EFFECTS__ */
function summarize(issues) {
	let summary = "";
	for (const issue of issues) {
		if (summary) summary += "\n";
		summary += `× ${issue.message}`;
		const dotPath = /* @__PURE__ */ getDotPath(issue);
		if (dotPath) summary += `\n  → at ${dotPath}`;
	}
	return summary;
}

//#endregion
//#region src/methods/unwrap/unwrap.ts
/**
* Unwraps the wrapped schema.
*
* @param schema The schema to be unwrapped.
*
* @returns The unwrapped schema.
*/
/* @__NO_SIDE_EFFECTS__ */
function unwrap(schema) {
	return schema.wrapped;
}

var index = /*#__PURE__*/Object.freeze({
    __proto__: null,
    BASE64_REGEX: BASE64_REGEX,
    BIC_REGEX: BIC_REGEX,
    CUID2_REGEX: CUID2_REGEX,
    DECIMAL_REGEX: DECIMAL_REGEX,
    DIGITS_REGEX: DIGITS_REGEX,
    DOMAIN_REGEX: DOMAIN_REGEX,
    EMAIL_REGEX: EMAIL_REGEX,
    EMOJI_REGEX: EMOJI_REGEX,
    HEXADECIMAL_REGEX: HEXADECIMAL_REGEX,
    HEX_COLOR_REGEX: HEX_COLOR_REGEX,
    IMEI_REGEX: IMEI_REGEX,
    IPV4_REGEX: IPV4_REGEX,
    IPV6_REGEX: IPV6_REGEX,
    IP_REGEX: IP_REGEX,
    ISO_DATE_REGEX: ISO_DATE_REGEX,
    ISO_DATE_TIME_REGEX: ISO_DATE_TIME_REGEX,
    ISO_TIMESTAMP_REGEX: ISO_TIMESTAMP_REGEX,
    ISO_TIME_REGEX: ISO_TIME_REGEX,
    ISO_TIME_SECOND_REGEX: ISO_TIME_SECOND_REGEX,
    ISO_WEEK_REGEX: ISO_WEEK_REGEX,
    ISRC_REGEX: ISRC_REGEX,
    JWS_COMPACT_REGEX: JWS_COMPACT_REGEX,
    MAC48_REGEX: MAC48_REGEX,
    MAC64_REGEX: MAC64_REGEX,
    MAC_REGEX: MAC_REGEX,
    NANO_ID_REGEX: NANO_ID_REGEX,
    OCTAL_REGEX: OCTAL_REGEX,
    RFC_EMAIL_REGEX: RFC_EMAIL_REGEX,
    SLUG_REGEX: SLUG_REGEX,
    ULID_REGEX: ULID_REGEX,
    UUID_REGEX: UUID_REGEX,
    ValiError: ValiError,
    _addIssue: _addIssue,
    _cloneDataset: _cloneDataset,
    _getByteCount: _getByteCount,
    _getGraphemeCount: _getGraphemeCount,
    _getLastMetadata: _getLastMetadata,
    _getStandardProps: _getStandardProps,
    _getWordCount: _getWordCount,
    _isLuhnAlgo: _isLuhnAlgo,
    _isValidObjectKey: _isValidObjectKey,
    _joinExpects: _joinExpects,
    _stringify: _stringify,
    any: any,
    args: args,
    argsAsync: argsAsync,
    array: array,
    arrayAsync: arrayAsync,
    assert: assert,
    awaitAsync: awaitAsync,
    base64: base64,
    bic: bic,
    bigint: bigint,
    blob: blob,
    boolean: boolean,
    brand: brand,
    bytes: bytes,
    cache: cache,
    cacheAsync: cacheAsync,
    check: check,
    checkAsync: checkAsync,
    checkItems: checkItems,
    checkItemsAsync: checkItemsAsync,
    config: config,
    creditCard: creditCard,
    cuid2: cuid2,
    custom: custom,
    customAsync: customAsync,
    date: date,
    decimal: decimal,
    deleteGlobalConfig: deleteGlobalConfig,
    deleteGlobalMessage: deleteGlobalMessage,
    deleteSchemaMessage: deleteSchemaMessage,
    deleteSpecificMessage: deleteSpecificMessage,
    description: description,
    digits: digits,
    domain: domain,
    email: email,
    emoji: emoji,
    empty: empty,
    endsWith: endsWith,
    entries: entries,
    entriesFromList: entriesFromList,
    entriesFromObjects: entriesFromObjects,
    enum: enum_,
    enum_: enum_,
    everyItem: everyItem,
    exactOptional: exactOptional,
    exactOptionalAsync: exactOptionalAsync,
    examples: examples,
    excludes: excludes,
    fallback: fallback,
    fallbackAsync: fallbackAsync,
    file: file,
    filterItems: filterItems,
    findItem: findItem,
    finite: finite$1,
    flatten: flatten,
    flavor: flavor,
    forward: forward,
    forwardAsync: forwardAsync,
    function: function_,
    function_: function_,
    getDefault: getDefault,
    getDefaults: getDefaults,
    getDefaultsAsync: getDefaultsAsync,
    getDescription: getDescription,
    getDotPath: getDotPath,
    getExamples: getExamples,
    getFallback: getFallback,
    getFallbacks: getFallbacks,
    getFallbacksAsync: getFallbacksAsync,
    getGlobalConfig: getGlobalConfig,
    getGlobalMessage: getGlobalMessage,
    getMetadata: getMetadata,
    getSchemaMessage: getSchemaMessage,
    getSpecificMessage: getSpecificMessage,
    getTitle: getTitle,
    graphemes: graphemes,
    gtValue: gtValue,
    guard: guard,
    hash: hash,
    hexColor: hexColor,
    hexadecimal: hexadecimal,
    imei: imei,
    includes: includes,
    instance: instance,
    integer: integer,
    intersect: intersect,
    intersectAsync: intersectAsync,
    ip: ip,
    ipv4: ipv4,
    ipv6: ipv6,
    is: is$1,
    isOfKind: isOfKind,
    isOfType: isOfType,
    isValiError: isValiError,
    isbn: isbn,
    isoDate: isoDate,
    isoDateTime: isoDateTime,
    isoTime: isoTime,
    isoTimeSecond: isoTimeSecond,
    isoTimestamp: isoTimestamp,
    isoWeek: isoWeek,
    isrc: isrc,
    jwsCompact: jwsCompact,
    keyof: keyof,
    lazy: lazy,
    lazyAsync: lazyAsync,
    length: length,
    literal: literal,
    looseObject: looseObject,
    looseObjectAsync: looseObjectAsync,
    looseTuple: looseTuple,
    looseTupleAsync: looseTupleAsync,
    ltValue: ltValue,
    mac: mac,
    mac48: mac48,
    mac64: mac64,
    map: map,
    mapAsync: mapAsync,
    mapItems: mapItems,
    maxBytes: maxBytes,
    maxEntries: maxEntries,
    maxGraphemes: maxGraphemes,
    maxLength: maxLength,
    maxSize: maxSize,
    maxValue: maxValue,
    maxWords: maxWords,
    message: message,
    metadata: metadata,
    mimeType: mimeType,
    minBytes: minBytes,
    minEntries: minEntries,
    minGraphemes: minGraphemes,
    minLength: minLength,
    minSize: minSize,
    minValue: minValue,
    minWords: minWords,
    multipleOf: multipleOf,
    nan: nan,
    nanoid: nanoid,
    never: never,
    nonEmpty: nonEmpty,
    nonNullable: nonNullable,
    nonNullableAsync: nonNullableAsync,
    nonNullish: nonNullish,
    nonNullishAsync: nonNullishAsync,
    nonOptional: nonOptional,
    nonOptionalAsync: nonOptionalAsync,
    normalize: normalize,
    notBytes: notBytes,
    notEntries: notEntries,
    notGraphemes: notGraphemes,
    notLength: notLength,
    notSize: notSize,
    notValue: notValue,
    notValues: notValues,
    notWords: notWords,
    null: null_,
    null_: null_,
    nullable: nullable,
    nullableAsync: nullableAsync,
    nullish: nullish,
    nullishAsync: nullishAsync,
    number: number,
    object: object,
    objectAsync: objectAsync,
    objectWithRest: objectWithRest,
    objectWithRestAsync: objectWithRestAsync,
    octal: octal,
    omit: omit,
    optional: optional,
    optionalAsync: optionalAsync,
    parse: parse$1,
    parseAsync: parseAsync,
    parseBoolean: parseBoolean,
    parseJson: parseJson,
    parser: parser,
    parserAsync: parserAsync,
    partial: partial,
    partialAsync: partialAsync,
    partialCheck: partialCheck,
    partialCheckAsync: partialCheckAsync,
    pick: pick,
    picklist: picklist,
    pipe: pipe,
    pipeAsync: pipeAsync,
    promise: promise,
    rawCheck: rawCheck,
    rawCheckAsync: rawCheckAsync,
    rawTransform: rawTransform,
    rawTransformAsync: rawTransformAsync,
    readonly: readonly,
    record: record,
    recordAsync: recordAsync,
    reduceItems: reduceItems,
    regex: regex,
    required: required,
    requiredAsync: requiredAsync,
    returns: returns,
    returnsAsync: returnsAsync,
    rfcEmail: rfcEmail,
    safeInteger: safeInteger,
    safeParse: safeParse,
    safeParseAsync: safeParseAsync,
    safeParser: safeParser,
    safeParserAsync: safeParserAsync,
    set: set$1,
    setAsync: setAsync,
    setGlobalConfig: setGlobalConfig,
    setGlobalMessage: setGlobalMessage,
    setSchemaMessage: setSchemaMessage,
    setSpecificMessage: setSpecificMessage,
    size: size,
    slug: slug,
    someItem: someItem,
    sortItems: sortItems,
    startsWith: startsWith,
    strictObject: strictObject,
    strictObjectAsync: strictObjectAsync,
    strictTuple: strictTuple,
    strictTupleAsync: strictTupleAsync,
    string: string,
    stringifyJson: stringifyJson,
    summarize: summarize,
    symbol: symbol,
    title: title,
    toBigint: toBigint,
    toBoolean: toBoolean,
    toDate: toDate,
    toLowerCase: toLowerCase,
    toMaxValue: toMaxValue,
    toMinValue: toMinValue,
    toNumber: toNumber,
    toString: toString,
    toUpperCase: toUpperCase,
    transform: transform,
    transformAsync: transformAsync,
    trim: trim,
    trimEnd: trimEnd,
    trimStart: trimStart,
    tuple: tuple,
    tupleAsync: tupleAsync,
    tupleWithRest: tupleWithRest,
    tupleWithRestAsync: tupleWithRestAsync,
    ulid: ulid,
    undefined: undefined_,
    undefined_: undefined_,
    undefinedable: undefinedable,
    undefinedableAsync: undefinedableAsync,
    union: union,
    unionAsync: unionAsync,
    unknown: unknown,
    unwrap: unwrap,
    url: url,
    uuid: uuid,
    value: value,
    values: values,
    variant: variant,
    variantAsync: variantAsync,
    void: void_,
    void_: void_,
    words: words
});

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
function original(value) {
  if (!isDraft(value))
    die(15, value);
  return value[DRAFT_STATE].base_;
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
var getValue = (value) => {
  const proxyDraft = getProxyDraft(value);
  return proxyDraft ? proxyDraft.copy_ ?? proxyDraft.base_ : value;
};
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

// src/plugins/mapset.ts
function enableMapSet() {
  class DraftMap extends Map {
    constructor(target, parent) {
      super();
      this[DRAFT_STATE] = {
        type_: 2 /* Map */,
        parent_: parent,
        scope_: parent ? parent.scope_ : getCurrentScope(),
        modified_: false,
        finalized_: false,
        copy_: void 0,
        assigned_: void 0,
        base_: target,
        draft_: this,
        isManual_: false,
        revoked_: false,
        callbacks_: []
      };
    }
    get size() {
      return latest(this[DRAFT_STATE]).size;
    }
    has(key) {
      return latest(this[DRAFT_STATE]).has(key);
    }
    set(key, value) {
      const state = this[DRAFT_STATE];
      assertUnrevoked(state);
      if (!latest(state).has(key) || latest(state).get(key) !== value) {
        prepareMapCopy(state);
        markChanged(state);
        state.assigned_.set(key, true);
        state.copy_.set(key, value);
        state.assigned_.set(key, true);
        handleCrossReference(state, key, value);
      }
      return this;
    }
    delete(key) {
      if (!this.has(key)) {
        return false;
      }
      const state = this[DRAFT_STATE];
      assertUnrevoked(state);
      prepareMapCopy(state);
      markChanged(state);
      if (state.base_.has(key)) {
        state.assigned_.set(key, false);
      } else {
        state.assigned_.delete(key);
      }
      state.copy_.delete(key);
      return true;
    }
    clear() {
      const state = this[DRAFT_STATE];
      assertUnrevoked(state);
      if (latest(state).size) {
        prepareMapCopy(state);
        markChanged(state);
        state.assigned_ = /* @__PURE__ */ new Map();
        each(state.base_, (key) => {
          state.assigned_.set(key, false);
        });
        state.copy_.clear();
      }
    }
    forEach(cb, thisArg) {
      const state = this[DRAFT_STATE];
      latest(state).forEach((_value, key, _map) => {
        cb.call(thisArg, this.get(key), key, this);
      });
    }
    get(key) {
      const state = this[DRAFT_STATE];
      assertUnrevoked(state);
      const value = latest(state).get(key);
      if (state.finalized_ || !isDraftable(value)) {
        return value;
      }
      if (value !== state.base_.get(key)) {
        return value;
      }
      const draft = createProxy(state.scope_, value, state, key);
      prepareMapCopy(state);
      state.copy_.set(key, draft);
      return draft;
    }
    keys() {
      return latest(this[DRAFT_STATE]).keys();
    }
    values() {
      const iterator = this.keys();
      return {
        [Symbol.iterator]: () => this.values(),
        next: () => {
          const r = iterator.next();
          if (r.done)
            return r;
          const value = this.get(r.value);
          return {
            done: false,
            value
          };
        }
      };
    }
    entries() {
      const iterator = this.keys();
      return {
        [Symbol.iterator]: () => this.entries(),
        next: () => {
          const r = iterator.next();
          if (r.done)
            return r;
          const value = this.get(r.value);
          return {
            done: false,
            value: [r.value, value]
          };
        }
      };
    }
    [(Symbol.iterator)]() {
      return this.entries();
    }
  }
  function proxyMap_(target, parent) {
    const map = new DraftMap(target, parent);
    return [map, map[DRAFT_STATE]];
  }
  function prepareMapCopy(state) {
    if (!state.copy_) {
      state.assigned_ = /* @__PURE__ */ new Map();
      state.copy_ = new Map(state.base_);
    }
  }
  class DraftSet extends Set {
    constructor(target, parent) {
      super();
      this[DRAFT_STATE] = {
        type_: 3 /* Set */,
        parent_: parent,
        scope_: parent ? parent.scope_ : getCurrentScope(),
        modified_: false,
        finalized_: false,
        copy_: void 0,
        base_: target,
        draft_: this,
        drafts_: /* @__PURE__ */ new Map(),
        revoked_: false,
        isManual_: false,
        assigned_: void 0,
        callbacks_: []
      };
    }
    get size() {
      return latest(this[DRAFT_STATE]).size;
    }
    has(value) {
      const state = this[DRAFT_STATE];
      assertUnrevoked(state);
      if (!state.copy_) {
        return state.base_.has(value);
      }
      if (state.copy_.has(value))
        return true;
      if (state.drafts_.has(value) && state.copy_.has(state.drafts_.get(value)))
        return true;
      return false;
    }
    add(value) {
      const state = this[DRAFT_STATE];
      assertUnrevoked(state);
      if (!this.has(value)) {
        prepareSetCopy(state);
        markChanged(state);
        state.copy_.add(value);
        handleCrossReference(state, value, value);
      }
      return this;
    }
    delete(value) {
      if (!this.has(value)) {
        return false;
      }
      const state = this[DRAFT_STATE];
      assertUnrevoked(state);
      prepareSetCopy(state);
      markChanged(state);
      return state.copy_.delete(value) || (state.drafts_.has(value) ? state.copy_.delete(state.drafts_.get(value)) : (
        /* istanbul ignore next */
        false
      ));
    }
    clear() {
      const state = this[DRAFT_STATE];
      assertUnrevoked(state);
      if (latest(state).size) {
        prepareSetCopy(state);
        markChanged(state);
        state.copy_.clear();
      }
    }
    values() {
      const state = this[DRAFT_STATE];
      assertUnrevoked(state);
      prepareSetCopy(state);
      return state.copy_.values();
    }
    entries() {
      const state = this[DRAFT_STATE];
      assertUnrevoked(state);
      prepareSetCopy(state);
      return state.copy_.entries();
    }
    keys() {
      return this.values();
    }
    [(Symbol.iterator)]() {
      return this.values();
    }
    forEach(cb, thisArg) {
      const iterator = this.values();
      let result = iterator.next();
      while (!result.done) {
        cb.call(thisArg, result.value, result.value, this);
        result = iterator.next();
      }
    }
  }
  function proxySet_(target, parent) {
    const set2 = new DraftSet(target, parent);
    return [set2, set2[DRAFT_STATE]];
  }
  function prepareSetCopy(state) {
    if (!state.copy_) {
      state.copy_ = /* @__PURE__ */ new Set();
      state.base_.forEach((value) => {
        if (isDraftable(value)) {
          const draft = createProxy(state.scope_, value, state, value);
          state.drafts_.set(value, draft);
          state.copy_.add(draft);
        } else {
          state.copy_.add(value);
        }
      });
    }
  }
  function assertUnrevoked(state) {
    if (state.revoked_)
      die(3, JSON.stringify(latest(state)));
  }
  function fixSetContents(target) {
    if (target.type_ === 3 /* Set */ && target.copy_) {
      const copy = new Set(target.copy_);
      target.copy_.clear();
      copy.forEach((value) => {
        target.copy_.add(getValue(value));
      });
    }
  }
  loadPlugin(PluginMapSet, { proxyMap_, proxySet_, fixSetContents });
}

// src/plugins/arrayMethods.ts
function enableArrayMethods() {
  const SHIFTING_METHODS = /* @__PURE__ */ new Set(["shift", "unshift"]);
  const QUEUE_METHODS = /* @__PURE__ */ new Set(["push", "pop"]);
  const RESULT_RETURNING_METHODS = /* @__PURE__ */ new Set([
    ...QUEUE_METHODS,
    ...SHIFTING_METHODS
  ]);
  const REORDERING_METHODS = /* @__PURE__ */ new Set(["reverse", "sort"]);
  const MUTATING_METHODS = /* @__PURE__ */ new Set([
    ...RESULT_RETURNING_METHODS,
    ...REORDERING_METHODS,
    "splice"
  ]);
  const FIND_METHODS = /* @__PURE__ */ new Set(["find", "findLast"]);
  const NON_MUTATING_METHODS = /* @__PURE__ */ new Set([
    "filter",
    "slice",
    "concat",
    "flat",
    ...FIND_METHODS,
    "findIndex",
    "findLastIndex",
    "some",
    "every",
    "indexOf",
    "lastIndexOf",
    "includes",
    "join",
    "toString",
    "toLocaleString"
  ]);
  function isMutatingArrayMethod(method) {
    return MUTATING_METHODS.has(method);
  }
  function isNonMutatingArrayMethod(method) {
    return NON_MUTATING_METHODS.has(method);
  }
  function isArrayOperationMethod(method) {
    return isMutatingArrayMethod(method) || isNonMutatingArrayMethod(method);
  }
  function enterOperation(state, method) {
    state.operationMethod = method;
  }
  function exitOperation(state) {
    state.operationMethod = void 0;
  }
  function executeArrayMethod(state, operation, markLength = true) {
    prepareCopy(state);
    const result = operation();
    markChanged(state);
    if (markLength)
      state.assigned_.set("length", true);
    return result;
  }
  function markAllIndicesReassigned(state) {
    state.allIndicesReassigned_ = true;
  }
  function normalizeSliceIndex(index, length) {
    if (index < 0) {
      return Math.max(length + index, 0);
    }
    return Math.min(index, length);
  }
  function handleInsertedValues(state, startIndex, values) {
    for (let i = 0; i < values.length; i++) {
      const index = startIndex + i;
      state.assigned_.set(index, true);
      handleCrossReference(state, index, values[i]);
    }
  }
  function handleSimpleOperation(state, method, args) {
    return executeArrayMethod(state, () => {
      const lengthBefore = state.copy_.length;
      const result = state.copy_[method](...args);
      if (SHIFTING_METHODS.has(method)) {
        markAllIndicesReassigned(state);
      }
      if (method === "push" && args.length > 0) {
        handleInsertedValues(state, lengthBefore, args);
      } else if (method === "unshift" && args.length > 0) {
        handleInsertedValues(state, 0, args);
      }
      return RESULT_RETURNING_METHODS.has(method) ? result : state.draft_;
    });
  }
  function handleReorderingOperation(state, method, args) {
    return executeArrayMethod(
      state,
      () => {
        state.copy_[method](...args);
        markAllIndicesReassigned(state);
        return state.draft_;
      },
      false
    );
  }
  function createMethodInterceptor(state, originalMethod) {
    return function interceptedMethod(...args) {
      const method = originalMethod;
      enterOperation(state, method);
      try {
        if (isMutatingArrayMethod(method)) {
          if (RESULT_RETURNING_METHODS.has(method)) {
            return handleSimpleOperation(state, method, args);
          }
          if (REORDERING_METHODS.has(method)) {
            return handleReorderingOperation(state, method, args);
          }
          if (method === "splice") {
            const res = executeArrayMethod(
              state,
              () => state.copy_.splice(...args)
            );
            markAllIndicesReassigned(state);
            if (args.length > 2) {
              const startIndex = normalizeSliceIndex(
                args[0] ?? 0,
                state.copy_.length
              );
              handleInsertedValues(state, startIndex, args.slice(2));
            }
            return res;
          }
        } else {
          return handleNonMutatingOperation(state, method, args);
        }
      } finally {
        exitOperation(state);
      }
    };
  }
  function handleNonMutatingOperation(state, method, args) {
    const source = latest(state);
    if (method === "filter") {
      const predicate = args[0];
      const result = [];
      for (let i = 0; i < source.length; i++) {
        if (predicate(source[i], i, source)) {
          result.push(state.draft_[i]);
        }
      }
      return result;
    }
    if (FIND_METHODS.has(method)) {
      const predicate = args[0];
      const isForward = method === "find";
      const step = isForward ? 1 : -1;
      const start = isForward ? 0 : source.length - 1;
      for (let i = start; i >= 0 && i < source.length; i += step) {
        if (predicate(source[i], i, source)) {
          return state.draft_[i];
        }
      }
      return void 0;
    }
    if (method === "slice") {
      const rawStart = args[0] ?? 0;
      const rawEnd = args[1] ?? source.length;
      const start = normalizeSliceIndex(rawStart, source.length);
      const end = normalizeSliceIndex(rawEnd, source.length);
      const result = [];
      for (let i = start; i < end; i++) {
        result.push(state.draft_[i]);
      }
      return result;
    }
    return source[method](...args);
  }
  loadPlugin(PluginArrayMethods, {
    createMethodInterceptor,
    isArrayOperationMethod,
    isMutatingArrayMethod
  });
}

// src/immer.ts
var immer = new Immer2();
var produce = immer.produce;
var produceWithPatches = /* @__PURE__ */ immer.produceWithPatches.bind(
  immer
);
var setAutoFreeze = /* @__PURE__ */ immer.setAutoFreeze.bind(immer);
var setUseStrictShallowCopy = /* @__PURE__ */ immer.setUseStrictShallowCopy.bind(
  immer
);
var setUseStrictIteration = /* @__PURE__ */ immer.setUseStrictIteration.bind(
  immer
);
var applyPatches = /* @__PURE__ */ immer.applyPatches.bind(immer);
var createDraft = /* @__PURE__ */ immer.createDraft.bind(immer);
var finishDraft = /* @__PURE__ */ immer.finishDraft.bind(immer);
var castDraft = (value) => value;
var castImmutable = (value) => value;

var immer$1 = /*#__PURE__*/Object.freeze({
    __proto__: null,
    Immer: Immer2,
    applyPatches: applyPatches,
    castDraft: castDraft,
    castImmutable: castImmutable,
    createDraft: createDraft,
    current: current,
    enableArrayMethods: enableArrayMethods,
    enableMapSet: enableMapSet,
    enablePatches: enablePatches,
    finishDraft: finishDraft,
    freeze: freeze,
    immerable: DRAFTABLE,
    isDraft: isDraft,
    isDraftable: isDraftable,
    nothing: NOTHING,
    original: original,
    produce: produce,
    produceWithPatches: produceWithPatches,
    setAutoFreeze: setAutoFreeze,
    setUseStrictIteration: setUseStrictIteration,
    setUseStrictShallowCopy: setUseStrictShallowCopy
});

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
    return true;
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
    {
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
    {
        if (!condition) {
            console.warn(`[Bonsai] ${message}`);
        }
    }
}

/** Source of the current state of each bound Entity. */
const stateSources = new WeakMap();
/**
 * @internal Framework use only (`@bonsai/feature`).
 *
 * Binds an Entity to the kernel's current state for the duration of a handler.
 * Returns the function that restores the previous binding (bindings nest when
 * a Query reaches the same Feature again).
 */
function bindEntityState(entity, source) {
    const previous = stateSources.get(entity);
    stateSources.set(entity, source);
    return () => {
        if (previous === undefined)
            stateSources.delete(entity);
        else
            stateSources.set(entity, previous);
    };
}
/** Source of the current state of an Entity, when a handler of its Feature is running. */
function boundStateSource(entity) {
    return stateSources.get(entity);
}

var _Entity_initialState;
/**
 * Entity — description of the domain state of a Feature (I6, I22, I46).
 *
 * Abstract class: subclasses must implement `defineInitialState()`.
 *
 * @template TStructure - The state type, constrained to TJsonSerializable.
 * @template TIntent - The closed list of intents of `context.mutate`, of the
 *   form `namespace:verbNoun` (ADR-12, I104). Required: an Entity that declares
 *   no intents does not compile.
 */
class Entity {
    constructor() {
        /**
         * Copy of the initial state, returned by `initialState` (ADR-10).
         */
        _Entity_initialState.set(this, void 0);
        __classPrivateFieldSet(this, _Entity_initialState, this.defineInitialState(), "f");
    }
    // ─── Overridable configuration ─────────────────────────────────────────
    /**
     * Business invariants (11.3, A4.a). Verified by the kernel at the end of
     * every validation unit that touched the state and at the end of startup;
     * a violation fails the unit, which is rolled back (G7).
     */
    get invariants() {
        return [];
    }
    /**
     * Schema of the state (ADR-11): a shape invariant, named `"schema"`, verified
     * with the other invariants. Optional: `null` by default. It validates and
     * never transforms (I63): its input and output types are `TStructure`.
     */
    get schema() {
        return null;
    }
    // ─── Public API ──────────────────────────────────────────────────────
    /**
     * Current state, frozen, while a handler of the owning Feature is running.
     *
     * @throws outside a handler: the current state is observed through a Query.
     */
    get state() {
        const source = boundStateSource(this);
        if (source === undefined) {
            throw new BonsaiError("OUTSIDE_HANDLER", `"${this.constructor.name}".state is readable only inside a handler of its Feature (G5, I6)`, { suggestion: "Observe the current state through a Query of its Feature." });
        }
        return source();
    }
    /**
     * Returns the initial state as defined at construction (ADR-10).
     */
    get initialState() {
        return __classPrivateFieldGet(this, _Entity_initialState, "f");
    }
}
_Entity_initialState = new WeakMap();

/** Name of the invariant a schema becomes (ADR-11). */
const SCHEMA_INVARIANT = "schema";
/**
 * Turns the schema of an Entity into a shape invariant (ADR-11): verified with
 * the other invariants, at the end of every unit that touched the state and at
 * the end of startup (A4.a). An asynchronous schema violates it: a validation
 * unit is synchronous.
 */
function schemaInvariant(schema) {
    return {
        name: SCHEMA_INVARIANT,
        check: (state) => {
            const result = schema["~standard"].validate(state);
            if (result instanceof Promise) {
                return [{
                        path: "",
                        message: "asynchronous schema: an Entity schema validates synchronously (ADR-11)"
                    }];
            }
            return (result.issues ?? []).map(toInvariantIssue);
        }
    };
}
/** `{ message, path: [{ key: "items" }, 0] }` → `{ path: "items.0", message }`. */
function toInvariantIssue(issue) {
    const path = (issue.path ?? [])
        .map((segment) => String(typeof segment === "object" ? segment.key : segment))
        .join(".");
    return { path, message: issue.message };
}

/**
 * @internal Framework use only (`@bonsai/feature`).
 *
 * What the kernel needs to own the state of an Entity: its name, its initial
 * state and its invariants. The schema, when there is one, becomes the first
 * invariant (ADR-11): the shape is checked before the rules that rely on it.
 */
function describeEntity(entity) {
    return {
        name: entity.constructor.name,
        initial: entity.initialState,
        invariants: entity.schema === null
            ? entity.invariants
            : [schemaInvariant(entity.schema), ...entity.invariants]
    };
}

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

/** Key of the method through which a Feature describes itself to the kernel. */
const DESCRIBE$1 = Symbol("bonsai.feature.describe");
/**
 * @internal Framework use only (`Application`).
 *
 * Builds the description the kernel needs to create the Feature as a child of
 * the root: its Channel, subscriptions, local message, Entity and initial
 * Query dependencies (D16, C.1). Creates the Entity (I22).
 */
function describeFeature(feature, serverState) {
    return feature[DESCRIBE$1](serverState);
}

/**
 * `context.mutate` of a Feature (ADR-10): the recipe is applied by the kernel
 * to the Entity it owns; a change is described as a `TEntityEvent` and
 * notified by a deferred local message (G5, D8). A recipe that changes nothing
 * notifies nothing.
 *
 * @internal
 */
function entityMutation(context, notification) {
    return (intent, paramsOrRecipe, maybeRecipe) => {
        const params = typeof paramsOrRecipe === "function" ? null : paramsOrRecipe;
        const recipe = typeof paramsOrRecipe === "function" ? paramsOrRecipe : maybeRecipe;
        const change = context.mutate(recipe);
        if (change === null)
            return null; // no-op: no notification
        const event = {
            intent,
            payload: params?.payload,
            context: context.cause,
            // Keys derived from the first path segment of each patch (I97)
            changedKeys: [...new Set(change.patches.map((patch) => String(patch.path[0])))],
            patches: [...change.patches],
            inversePatches: [...change.inversePatches],
            previousState: change.previous,
            nextState: change.next,
            timestamp: Date.now()
        };
        context.local(notification, event);
        return event;
    };
}
/**
 * The local message by which the DevTools restore the state of an Entity
 * (ADR-40). Reserved: no component declares it.
 *
 * @internal
 */
const RESTORE_ENTITY = "bonsai.restoreEntity";
/**
 * Restores the state of an Entity as a mutation (I96): rewritten key by key,
 * only the keys that differ, so that `changedKeys` stays exact (I97) and the
 * handlers by key run as after any change. The intent is `devtools:restore`;
 * the schema and the invariants check the result at the end of the unit (A4.a).
 *
 * @internal
 */
function restoreEntity(context, notification, state) {
    const next = state;
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    entityMutation(context, notification)("devtools:restore", (draft) => {
        for (const key of Object.keys(draft)) {
            if (!Object.prototype.hasOwnProperty.call(next, key))
                delete draft[key];
        }
        for (const [key, value] of Object.entries(next)) {
            if (!same(draft[key], value))
                draft[key] = JSON.parse(JSON.stringify(value));
        }
    });
}

/**
 * Manifest violation detected at runtime (phases 0a–0c, ADR-08).
 *
 * A `BonsaiError` (ADR-05): codes are stable and meant to be matched by consumers.
 */
class BonsaiNamespaceError extends BonsaiError {
    constructor(code, message, options = {}) {
        super(code, message, options);
        this.name = "BonsaiNamespaceError";
    }
}

/**
 * Namespaces reserved by the framework — forbidden to application Features.
 *
 *   - `local`  : localState key in namespaced data (I57, ADR-17)
 *   - `router` : framework navigation Feature, instantiated by Application (I28, ADR-13)
 *
 * Non-configurable framework constant. Any future extension changes this
 * constant and propagates through the derived types (I71).
 */
const RESERVED_NAMESPACES = ["local", "router"];

const CAMEL_CASE_PATTERN = /^[a-z][a-zA-Z]*$/;
/** Runtime camelCase format check. */
function isCamelCaseNamespace(namespace) {
    return CAMEL_CASE_PATTERN.test(namespace);
}
/** Runtime reserved-name check. */
function isReservedNamespace(namespace) {
    return RESERVED_NAMESPACES.includes(namespace);
}
/**
 * Safety net — checks format + reservation at runtime.
 *
 * Called by the `Feature` constructor (immutable from construction) and by
 * `Application.start()` (whole-manifest validation). Throws
 * `BonsaiNamespaceError` with a stable code.
 */
function assertValidNamespace(namespace, options) {
    if (typeof namespace !== "string" || namespace.length === 0) {
        throw new BonsaiNamespaceError("NAMESPACE_INVALID_FORMAT", `Namespace must be a non-empty string, received: ${String(namespace)}`);
    }
    if (!isCamelCaseNamespace(namespace)) {
        throw new BonsaiNamespaceError("NAMESPACE_INVALID_FORMAT", `Namespace "${namespace}" must be camelCase (lowercase first letter, letters only)`);
    }
    if (isReservedNamespace(namespace) && options?.framework !== true) {
        throw new BonsaiNamespaceError("NAMESPACE_RESERVED", `Namespace "${namespace}" is reserved by the framework`);
    }
}

var _Feature_instances, _a$2, _Feature_namespace, _Feature_entity, _Feature_methodNames, _Feature_run, _Feature_queryContext, _Feature_featureContext, _Feature_checkEntityHandlers, _Feature_dispatchEntityEvent;
/** Name of the local message a Feature sends itself after a mutation (I96). */
const ENTITY_UPDATED = "entityUpdated";
const lowerFirst = (text) => text[0].toLowerCase() + text.slice(1);
// ─── Feature abstract class ──────────────────────────────────────────────────
/**
 * Feature — business unit parameterised by its Entity class, its Channel
 * contract and its namespace.
 *
 * Type parameters:
 *   - `TEntity`     : the Entity class (ADR-09 — encodes I22 at type level)
 *   - `TChannel` : the contract of its own Channel — command, event and
 *                     request types (ADR-14 — I74, I76). Defaults to
 *                     `TChannelDefinition` (all lanes `Record<string, unknown>`)
 *                     for untyped use.
 *   - `TSelfNamespace` : the namespace this Feature expects to be registered
 *                     under in the application manifest (ADR-08 — I72).
 *                     Defaults to `string` for unparameterised subclasses.
 *   - `TDependencies`  : the Channels it listens to, queries and depends on at
 *                     startup (P2, D16 — I2, I17, C.1), declared once as a
 *                     constant and returned by `get dependencies()`. Every
 *                     handler context is typed by it: `context.query` accepts
 *                     only the queried tokens. Defaults to no dependency.
 *
 * **The namespace is not declared on the class** (no `static namespace`,
 * ADR-08 — I68). It is:
 *   - injected by the constructor (immutable from construction)
 *   - derived from the application manifest key (source of truth — I69)
 *   - checked at compile time by `StrictManifest<TManifest>` through `satisfies`
 *   - checked at runtime by `assertValidNamespace()` (safety net — I71)
 *
 * **The Events a Feature may emit are declared on its `static readonly
 * channel` token** (`events`, D16): the kernel refuses an emission that was
 * not declared.
 */
class Feature {
    // ─── Constructor ───────────────────────────────────────────────────────
    /**
     * Creates a Feature bound to the given namespace.
     *
     * Called only by `Application.start()`, which passes the manifest key.
     *
     * @throws `BonsaiNamespaceError` when the namespace is invalid or reserved.
     */
    constructor(namespace) {
        _Feature_instances.add(this);
        _Feature_namespace.set(this, void 0);
        _Feature_entity.set(this, null);
        // A class provided by the framework (static `framework`, e.g. the router) may take a reserved namespace.
        // The Application manifest still refuses a reserved key: only the Application instantiates it (I71).
        assertValidNamespace(namespace, {
            framework: new.target.framework === true
        });
        __classPrivateFieldSet(this, _Feature_namespace, namespace, "f");
    }
    // ─── Public API ────────────────────────────────────────────────────────
    /**
     * Namespace of this instance — immutable, set by the constructor.
     */
    get namespace() {
        return __classPrivateFieldGet(this, _Feature_namespace, "f");
    }
    /**
     * Access to the Entity description and read methods (I6 — exclusive owner).
     * `protected`: only the Feature and its subclasses reach it. Its `state` is
     * readable only inside a handler; mutation goes through `context.mutate`.
     */
    get entity() {
        if (__classPrivateFieldGet(this, _Feature_entity, "f") === null) {
            throw new BonsaiError("NOT_STARTED", `"${__classPrivateFieldGet(this, _Feature_namespace, "f")}": the Entity exists only once the Feature is started by its Application (I94).`);
        }
        return __classPrivateFieldGet(this, _Feature_entity, "f");
    }
    // ─── Lifecycle hooks ───────────────────────────────────────────────────
    /**
     * Hook called inside the startup unit, after the Entity exists (I56).
     * Override it in subclasses. It receives the same context as a handler.
     */
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    onInit(_context) {
        // Default no-op — subclasses override
    }
    // ─── Framework description (internal) ──────────────────────────────────
    /**
     * @param serverState — the state the server rendered for this namespace
     *   (ADR-24 H5, ADR-39): it replaces `defineInitialState()` as the initial
     *   state of the Entity, without any Event; the kernel freezes it and the
     *   schema and invariants check it at the end of startup (A4.a, G7).
     */
    [(_Feature_namespace = new WeakMap(), _Feature_entity = new WeakMap(), _Feature_instances = new WeakSet(), DESCRIBE$1)](serverState) {
        const namespace = __classPrivateFieldGet(this, _Feature_namespace, "f");
        // I22 — 1:1 Entity creation through the Entity getter (ADR-09)
        const EntityClass = this.Entity;
        const entity = new EntityClass();
        __classPrivateFieldSet(this, _Feature_entity, entity, "f");
        const definition = describeEntity(entity);
        const methods = __classPrivateFieldGet(this, _Feature_instances, "m", _Feature_methodNames).call(this);
        __classPrivateFieldGet(this, _Feature_instances, "m", _Feature_checkEntityHandlers).call(this, methods, definition.initial);
        const token = this.constructor.channel;
        const events = token?.events ?? [];
        const commands = {};
        const queries = {};
        const listens = [];
        const self = this;
        // Handler auto-discovery (I48)
        for (const method of methods) {
            let match = method.match(/^on([A-Z][a-zA-Z]*)Command$/);
            if (match) {
                commands[lowerFirst(match[1])] = (payload, context) => __classPrivateFieldGet(this, _Feature_instances, "m", _Feature_run).call(this, context, () => self[method](payload, __classPrivateFieldGet(this, _Feature_instances, "m", _Feature_featureContext).call(this, context)));
                continue;
            }
            match = method.match(/^on([A-Z][a-zA-Z]*)Query$/);
            if (match) {
                queries[lowerFirst(match[1])] = (params, context) => __classPrivateFieldGet(this, _Feature_instances, "m", _Feature_run).call(this, context, () => self[method](params, __classPrivateFieldGet(this, _Feature_instances, "m", _Feature_queryContext).call(this, context)));
            }
        }
        const dependencies = this.dependencies;
        // Subscriptions to the declared external Channels, Features and adapters (C3, I2, I48)
        for (const external of [...(dependencies.listens ?? []), ...(dependencies.adapters?.listens ?? [])]) {
            const channelPascal = external.namespace[0].toUpperCase() + external.namespace.slice(1);
            const prefix = `on${channelPascal}`;
            for (const method of methods) {
                if (!method.startsWith(prefix) || !method.endsWith("Event"))
                    continue;
                const eventPascal = method.slice(prefix.length, -"Event".length);
                if (eventPascal.length === 0)
                    continue;
                listens.push({
                    namespace: external.namespace,
                    event: lowerFirst(eventPascal),
                    handler: (payload, context) => __classPrivateFieldGet(this, _Feature_instances, "m", _Feature_run).call(this, context, () => self[method](payload, __classPrivateFieldGet(this, _Feature_instances, "m", _Feature_featureContext).call(this, context)))
                });
            }
        }
        return {
            name: namespace,
            channel: { namespace, events, commands, queries },
            queriedNamespaces: [
                ...(dependencies.queries ?? []),
                ...(dependencies.adapters?.queries ?? [])
            ]
                .map((token) => token.namespace),
            listens,
            locals: {
                // ADR-40: a restoration of the DevTools, admitted with an unknown antecedent.
                [RESTORE_ENTITY]: (state, context) => restoreEntity(context, ENTITY_UPDATED, state),
                [ENTITY_UPDATED]: (event, context) => __classPrivateFieldGet(this, _Feature_instances, "m", _Feature_run).call(this, context, () => __classPrivateFieldGet(this, _Feature_instances, "m", _Feature_dispatchEntityEvent).call(this, event, __classPrivateFieldGet(this, _Feature_instances, "m", _Feature_featureContext).call(this, context)))
            },
            entity: serverState === undefined
                ? definition
                : { ...definition, initial: serverState.state },
            init: (context) => __classPrivateFieldGet(this, _Feature_instances, "m", _Feature_run).call(this, context, () => this.onInit(__classPrivateFieldGet(this, _Feature_instances, "m", _Feature_featureContext).call(this, context))),
            dependsOn: (dependencies.dependsOn ?? []).map((token) => token.namespace)
        };
    }
}
_a$2 = Feature, _Feature_methodNames = function _Feature_methodNames() {
    const names = new Set();
    for (let prototype = Object.getPrototypeOf(this); prototype !== null && prototype !== _a$2.prototype; prototype = Object.getPrototypeOf(prototype)) {
        for (const name of Object.getOwnPropertyNames(prototype))
            names.add(name);
    }
    return [...names];
}, _Feature_run = function _Feature_run(context, action) {
    const entity = __classPrivateFieldGet(this, _Feature_entity, "f");
    const restore = bindEntityState(entity, () => context.state());
    try {
        return action();
    }
    finally {
        restore();
    }
}, _Feature_queryContext = function _Feature_queryContext(context) {
    // The tokens are restricted by the type (P2, I17); the kernel checks the namespace again.
    const query = (token, name, params) => context.query(token.namespace, name, params);
    return {
        cause: context.cause,
        query: query
    };
}, _Feature_featureContext = function _Feature_featureContext(context) {
    const mutate = entityMutation(context, ENTITY_UPDATED);
    // The tokens are restricted by the type (ADR-36, D17); checked again here, a
    // Feature addressing a Command elsewhere than to a declared adapter of the domain.
    const triggered = new Set((this.dependencies.adapters?.triggers ?? []).map((token) => token.namespace));
    const trigger = (token, command, payload) => {
        if (!triggered.has(token.namespace)) {
            throw new BonsaiError("UNDECLARED_DEPENDENCY", `Feature "${__classPrivateFieldGet(this, _Feature_namespace, "f")}" addresses "${token.namespace}:${command}" without declaring it ` +
                `in \`adapters.triggers\`. A Feature commands only the adapters of the domain it declares (D17).`);
        }
        context.trigger(token.namespace, command, payload);
    };
    const featureContext = {
        ...__classPrivateFieldGet(this, _Feature_instances, "m", _Feature_queryContext).call(this, context),
        emit: (event, payload) => context.emit(event, payload),
        mutate: mutate
    };
    // Present only when the Feature commands an adapter of the domain: otherwise it commands nothing (D17).
    return triggered.size > 0
        ? { ...featureContext, trigger: trigger }
        : featureContext;
}, _Feature_checkEntityHandlers = function _Feature_checkEntityHandlers(methods, initial) {
    const stateKeys = new Set(Object.keys(initial));
    for (const method of methods) {
        const match = method.match(/^on([A-Z][a-zA-Z]*)EntityUpdated$/);
        if (!match || match[1] === "Any")
            continue;
        const key = lowerFirst(match[1]);
        hardInvariant(stateKeys.has(key), {
            message: `Feature "${__classPrivateFieldGet(this, _Feature_namespace, "f")}" declares entity handler "${method}" for unknown key "${key}"`,
            invariant: "UNKNOWN_ENTITY_KEY",
            component: __classPrivateFieldGet(this, _Feature_namespace, "f")
        });
    }
}, _Feature_dispatchEntityEvent = function _Feature_dispatchEntityEvent(event, context) {
    const self = this;
    for (const key of [...event.changedKeys].sort()) {
        const handlerName = `on${key[0].toUpperCase()}${key.slice(1)}EntityUpdated`;
        if (typeof self[handlerName] !== "function")
            continue;
        const keyPatches = event.patches.filter((patch) => String(patch.path[0]) === key);
        const previous = event.previousState[key];
        const next = event.nextState[key];
        self[handlerName](previous, next, keyPatches, context);
    }
    if (typeof self["onAnyEntityUpdated"] === "function") {
        self["onAnyEntityUpdated"](event, context);
    }
};

/**
 * Locations and routes of the navigation (D15).
 *
 * A location is the address inside the application, written as the host
 * writes it: path, query and fragment (`/products/42?tab=2#top`). A route is
 * its parsed form, kept by the Feature of navigation.
 */
const BASE = "http://bonsai.invalid";
/**
 * Parses a location of the application.
 *
 * @throws when it is not a path of the application (`/…`, not `//host`).
 */
function parseLocation(location) {
    if (typeof location !== "string" || !location.startsWith("/") || location.startsWith("//")) {
        throw new BonsaiError("INVALID_LOCATION", `"${String(location)}" is not a location of the application (expected "/path?query#hash")`);
    }
    const url = new URL(location, BASE);
    const query = {};
    url.searchParams.forEach((value, key) => {
        query[key] = value;
    });
    return { path: url.pathname, query, hash: url.hash };
}
/** Writes a route as a location, in the one canonical form. */
function serializeRoute(route) {
    const search = new URLSearchParams(route.query).toString();
    return `${route.path}${search === "" ? "" : `?${search}`}${route.hash === "" || route.hash === "#" ? "" : route.hash}`;
}
/** Canonical form of a location: parse, then write. Two equal addresses have one form. */
function canonicalLocation(location) {
    return serializeRoute(parseLocation(location));
}

/** The navigation state: the parsed address (D15). */
class RouteEntity extends Entity {
    defineInitialState() {
        return { path: "/", query: {}, hash: "" };
    }
}

const routerFeatureDependencies = {};
/**
 * RouterFeature — the Feature of navigation provided by the framework (D15).
 *
 * Namespace `router`, reserved (I71): the Application instantiates it when
 * its Manifest activates navigation; it is not declared among the application
 * Features. It owns the navigation state only. The address belongs to the
 * history adapter (D7): this Feature never touches the host.
 *
 * Contract (the one the history adapter projects, B.5):
 *   - Command `router:navigate { location, mode }`
 *   - Event   `router:routeChanged { route, mode }`
 *   - Query   `router:currentRoute`
 *
 * A return or an advance is requested from the history adapter by a View
 * (`history:back`, `history:forward`, A4.b); the adapter then relays the
 * traversal here as `navigate` with the mode `"pop"`, when it is established
 * independent (C.4).
 */
class RouterFeature extends Feature {
    get dependencies() {
        return routerFeatureDependencies;
    }
    get Entity() {
        return RouteEntity;
    }
    /**
     * Updates the navigation state, then announces it with the mode of the
     * navigation. The Event goes out even when the route is unchanged: a push
     * to the current address is a request for a new entry (B.5).
     */
    onNavigateCommand(payload, context) {
        const route = parseLocation(payload.location);
        context.mutate("router:setRoute", (draft) => {
            draft.path = route.path;
            draft.query = route.query;
            draft.hash = route.hash;
        });
        context.emit("routeChanged", { route, mode: payload.mode });
    }
    onCurrentRouteQuery(_params, _context) {
        return this.entity.state;
    }
}
/** Framework class: may take the reserved namespace `router` (I71). */
RouterFeature.framework = true;
RouterFeature.channel = {
    namespace: "router",
    events: ["routeChanged"]
};

/**
 * Execution kernel — transport errors (G5, G7, D9).
 *
 * A transport error is not a business answer: it interrupts the author and
 * propagates to the outermost validation unit, which then fails (G7).
 *
 * Every kernel error derives from `BonsaiError` (ADR-05): stable `code`, and
 * the causal context where it was born (`context`, ADR-04). `cause` keeps its
 * standard `Error.cause` meaning: the original error being reported.
 */
/** Raised when the transport refuses a message: unknown target, undeclared message, no unit… */
class TransportError extends BonsaiError {
    constructor(code, message, cause) {
        super(code, message, { cause });
        this.name = "TransportError";
    }
}
/** Raised by `Root.start()` when the startup unit fails (§2.5, C.1). */
class StartupError extends BonsaiError {
    constructor(cause) {
        super("STARTUP_FAILED", "the model under construction was abandoned (§2.5)", { cause });
        this.name = "StartupError";
    }
}
/**
 * A business invariant is violated at the end of a validation unit (A4.a).
 * Not a transport error: the unit fails and is rolled back (G7).
 */
class InvariantError extends BonsaiError {
    constructor(entity, invariant, issues = []) {
        super("INVARIANT_VIOLATED", `invariant "${invariant}" violated at the end of the validation unit (A4.a)${describeIssues(issues)}`, { component: entity });
        this.name = "InvariantError";
        this.entity = entity;
        this.invariant = invariant;
        this.issues = issues;
    }
}
/** `: items.0.quantity — message; total — message` for the error message, or nothing. */
function describeIssues(issues) {
    if (issues.length === 0)
        return "";
    return `: ${issues.map((issue) => (issue.path === "" ? issue.message : `${issue.path} — ${issue.message}`))
        .join("; ")}`;
}
/** The Manifest cannot be ordered: unknown or cyclic initial dependency (C.1). */
class ManifestError extends BonsaiError {
    constructor(code, message) {
        super(code, message);
        this.name = "ManifestError";
    }
}

/**
 * Execution kernel — capture of transmitted values (G2, C.5, A3.d).
 *
 * A value is captured when it is submitted to the transport: a detached deep
 * copy, then deeply frozen. Neither the author nor any recipient keeps a
 * mutable alias on the transmitted value.
 *
 * The copier is the kernel's own, identical on every host (some test hosts,
 * such as jsdom, lack `structuredClone`). It accepts data only: primitives,
 * arrays, plain objects, `Date`, `Map`, `Set`. Anything else — a function, a
 * host element, an instance of a class — would carry a reference and is
 * refused (A3.d).
 */
function refuse(what) {
    throw new TransportError("NOT_CAPTURABLE", `value cannot be captured by copy: ${what} (A3.d)`);
}
function copy(value, seen) {
    if (value === null || value === undefined)
        return value;
    switch (typeof value) {
        case "string":
        case "number":
        case "boolean":
        case "bigint":
            return value;
        case "function":
            return refuse("function");
        case "symbol":
            return refuse("symbol");
    }
    const source = value;
    if (seen.has(source))
        return seen.get(source);
    if (Array.isArray(source)) {
        const target = [];
        seen.set(source, target);
        for (const item of source)
            target.push(copy(item, seen));
        return Object.freeze(target);
    }
    if (source instanceof Date)
        return Object.freeze(new Date(source.getTime()));
    if (source instanceof Map) {
        const target = new Map();
        seen.set(source, target);
        for (const [key, value] of source)
            target.set(copy(key, seen), copy(value, seen));
        return Object.freeze(target);
    }
    if (source instanceof Set) {
        const target = new Set();
        seen.set(source, target);
        for (const member of source)
            target.add(copy(member, seen));
        return Object.freeze(target);
    }
    const prototype = Object.getPrototypeOf(source);
    if (prototype !== Object.prototype && prototype !== null) {
        return refuse(`instance of ${source.constructor?.name ?? "a class"}`);
    }
    const target = {};
    seen.set(source, target);
    for (const key of Object.keys(source)) {
        target[key] = copy(source[key], seen);
    }
    return Object.freeze(target);
}
/** Captures a transmitted value: a detached deep copy, deeply frozen (G2, A3.d). */
function capture(value) {
    return copy(value, new Map());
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

/**
 * Default technical sink of the trace (O2): reports on the console the failures
 * that no component receives. Outside the application transport, it admits
 * nothing.
 *
 * Reported:
 * - a failed unit after startup (a failed startup is thrown by `start()`);
 * - a failed effect whose owner does not receive it in an `$effects` result
 *   (C.3), with the effects it left not attempted;
 * - a message or an admission abandoned at the causal bound (D9).
 */
/** Name of the startup unit's owner: its failure is thrown, not reported. */
const STARTUP_OWNER = "root";
/** Reports one entry of the trace on the console, if no component receives it (O2). */
function reportToConsole(entry, output = console) {
    switch (entry.type) {
        case "unit-failed":
            if (entry.owner === STARTUP_OWNER)
                return;
            output.error(`[Bonsai] a treatment of "${entry.owner}" failed and was rolled back (G7)`, entry.error);
            return;
        case "effects":
            entry.report.forEach((line, index) => {
                if (line.outcome !== "failed" || line.admitted)
                    return;
                const skipped = entry.report
                    .filter((later) => later.closedBy === index)
                    .map((later) => `"${later.label}" (${later.owner})`);
                const suffix = skipped.length === 0
                    ? ""
                    : `; not attempted because of it: ${skipped.join(", ")}`;
                output.warn(`[Bonsai] effect "${line.label}" of "${line.owner}" failed (C.3)${suffix}`, line.error);
            });
            return;
        case "delivery-abandoned":
        case "admission-abandoned":
            if (entry.reason !== "causal bound")
                return;
            output.warn(`[Bonsai] "${entry.name}" abandoned: causal bound reached (D9)`);
            return;
        default:
            return;
    }
}

/**
 * State of one Root, shared by the modules that realise it: registry, queue,
 * trace and unit in progress (G6: one of each per Root). The `Root` class
 * holds it in a private field and never hands it out.
 *
 * @internal
 */
let rootCounter = 0;
/** Creates the state of a new root from its options. */
function createRootState(options) {
    const state = {
        id: `r${++rootCounter}`,
        causalBound: options.causalBound,
        longUnitMs: options.longUnitMs ?? 50,
        now: options.now ?? (() => performance.now()),
        document: options.document ?? null,
        onTrace: options.onTrace,
        traceLimit: Math.max(1, Math.floor(options.traceLimit ?? 1000)),
        rights: new Map(),
        simulating: null,
        registry: new Map(),
        subscriptions: [],
        components: new Map(),
        resources: new Map(),
        queue: [],
        activeComponents: [],
        trace: [],
        counter: 0,
        currentUnit: null,
        draining: false,
        lifecycle: "created"
    };
    // The root's existence is provided by the host, not admitted (A0.d, 7.4).
    const rootRecord = {
        handle: Object.freeze({ occurrence: nextId(state, "c"), name: "root" }),
        declaration: { name: "root" },
        parent: null,
        children: [],
        status: "ready",
        channel: null,
        subscriptions: [],
        entity: null,
        resources: [],
        params: undefined,
        designation: null
    };
    return Object.assign(state, { rootRecord });
}
/** Identifier unique within the Root, never reused. */
function nextId(state, prefix) {
    return `${state.id}:${prefix}${++state.counter}`;
}
/** Appends an entry to the trace, a ring buffer, and passes it to the listener, if any (ADR-40). */
function recordTrace(state, entry) {
    state.trace.push(entry);
    if (state.trace.length > state.traceLimit)
        state.trace.shift(); // ADR-40: a ring buffer
    if (state.onTrace === undefined)
        return;
    try {
        state.onTrace(entry);
    }
    catch {
        // The sink is technical: its failure changes nothing in the model (O2).
    }
}

/**
 * Causal contexts, created by the kernel only (G8): an origin for a fact
 * that starts a chain, a child for every message submitted within it.
 *
 * @internal
 */
/** The causal context of a new origin: a fact admitted from the host, or the startup (A5). */
function originContext(state, kind) {
    const id = nextId(state, "m");
    return Object.freeze({ id, parentId: null, originId: id, originKind: kind, depth: 0 });
}
/** The causal context of a message caused by another: same origin, one level deeper (D9). */
function childContext(state, parent) {
    return Object.freeze({
        id: nextId(state, "m"),
        parentId: parent.id,
        originId: parent.originId,
        originKind: parent.originKind,
        depth: parent.depth + 1
    });
}

/**
 * Attaches the causal context where a framework error was born (ADR-04). The
 * innermost boundary wins: a context already attached is kept. Errors raised
 * by application code are left untouched — their context is in the trace.
 */
function attachContext(error, context) {
    if (!(error instanceof BonsaiError) || error.context !== undefined)
        return;
    Object.defineProperty(error, "context", { value: context, enumerable: true, writable: false, configurable: false });
}

/**
 * Failures that the author of a unit cannot recover locally (G7): a refused
 * submission, a Query error, a value that cannot be captured. The unit is
 * poisoned, so it fails even if the author intercepts the error.
 *
 * @internal
 */
/** Poisons the unit with its first such error, then throws `error`. */
function failUnit(unit, error) {
    unit.poisoned = unit.poisoned ?? { error };
    throw error;
}
/** Captures `value` by copy (G2); a value that cannot be captured fails the unit. */
function captureInUnit(unit, value) {
    try {
        return capture(value);
    }
    catch (error) {
        return failUnit(unit, error);
    }
}

/**
 * Deferred delivery (G5, D8): the queue is drained one unit at a time, never
 * reentrantly, and only once the Root has started.
 *
 * @internal
 */
/** Delivers deferred messages one unit at a time, never reentrantly (G5). */
function drain(state) {
    if (state.draining || state.currentUnit !== null || state.lifecycle !== "started")
        return;
    state.draining = true;
    // ADR-35: the queue is drained in one go, without yielding to the host.
    const startedAt = state.now();
    const context = state.queue[0]?.context;
    let units = 0;
    try {
        while (state.queue.length > 0) {
            const delivery = state.queue.shift();
            deliver(state, delivery);
            units++;
        }
    }
    finally {
        state.draining = false;
        if (context !== undefined) {
            reportLongRun(state, { type: "long-drain", startedAt, units, context });
        }
    }
}
function deliver(state, delivery) {
    let owner;
    let handler;
    switch (delivery.kind) {
        case "command":
            if (!delivery.channel.alive) {
                return abandon(state, { reason: "channel destroyed", delivery });
            }
            owner = delivery.channel.owner;
            handler = owner.declaration.channel?.commands?.[delivery.name];
            break;
        case "event":
            if (!delivery.subscription.alive) {
                return abandon(state, { reason: "subscription destroyed", delivery });
            }
            owner = delivery.subscription.owner;
            handler = delivery.subscription.handler;
            break;
        case "local":
            owner = delivery.target;
            handler = owner.declaration.locals?.[delivery.name];
            break;
    }
    if (owner.status === "destroyed") {
        return abandon(state, { reason: "recipient destroyed", delivery });
    }
    if (handler === undefined) {
        return abandon(state, { reason: "no declared handler", delivery });
    }
    recordTrace(state, {
        type: "delivered",
        kind: delivery.kind,
        to: owner.handle.name,
        name: delivery.name,
        context: delivery.context
    });
    const run = handler;
    // D18: an Event never grants the right; a Command or a local message carries its producer's.
    if (delivery.kind === "event")
        state.rights.set(delivery.context.id, false);
    const right = state.rights.get(delivery.context.id) ?? false;
    runUnit(state, {
        owner,
        cause: delivery.context,
        body: (context) => run(delivery.payload, context),
        right
    });
}
function abandon(state, { reason, delivery }) {
    recordTrace(state, {
        type: "delivery-abandoned",
        reason,
        name: delivery.name,
        context: delivery.context
    });
}

/**
 * Admission of an occurrence of the host or of an external system (A5.c).
 *
 * @internal
 */
/**
 * The preamble mutates nothing: it checks the occurrence of life, qualifies
 * the context (C.4), captures the payload and queues a local message.
 */
function admit(state, { target, local, payload, admission }) {
    if (state.lifecycle === "abandoned") {
        recordTrace(state, { type: "admission-abandoned", reason: "root abandoned", name: local });
        return;
    }
    const record = state.components.get(target.occurrence);
    if (record === undefined || record.status === "destroyed") {
        recordTrace(state, {
            type: "admission-abandoned",
            reason: "occurrence no longer alive",
            name: local
        });
        return;
    }
    if (record.declaration.locals?.[local] === undefined) {
        throw new TransportError("UNDECLARED_MESSAGE", `local "${local}" not declared by ${record.handle.name}`);
    }
    let context;
    if (admission.kind === "correlated") {
        if (admission.token.occurrence !== record.handle.occurrence) {
            recordTrace(state, {
                type: "admission-abandoned",
                reason: "result routed to another occurrence",
                name: local
            });
            return;
        }
        const child = childContext(state, admission.token.context);
        if (child.depth > state.causalBound) {
            // Refused at the preamble: no treatment starts, nothing is revoked (D9).
            recordTrace(state, { type: "admission-abandoned", reason: "causal bound", name: local });
            return;
        }
        context = child;
        // A correlated result continues the reaction that armed it, with its right (D18).
        state.rights.set(context.id, state.rights.get(admission.token.context.id) ?? false);
    }
    else {
        context = originContext(state, admission.kind === "independent" ? "spontaneous" : "unknown");
        // Only an established independent fact grants the right to command (D18, C.4).
        state.rights.set(context.id, admission.kind === "independent");
    }
    state.queue.push({
        kind: "local",
        target: record,
        name: local,
        payload: capture(payload),
        context
    });
    drain(state);
}

/**
 * Ownership of the elements of the host document between attributed parts
 * (I40, I99, ADR-41). The element of a part is either marked by
 * `data-bonsai-part` (the element of a View created or rendered by Bonsai) or
 * recorded here: the element of a slot, which is the part of its Composer, and
 * an element rendered by the server and adopted by its `root` (ADR-46). The
 * kernel writes no attribute on an element it did not create (H4). A slot
 * element belongs to the View that holds it, its content to the Composer.
 *
 * @internal
 */
/** Attribute that marks the element of every attributed part. */
const PART_MARKER = "data-bonsai-part";
const PART_SELECTOR = `[${PART_MARKER}]`;
/** Elements of declared slots, attributed to a Composer (Foundation §3, Composer §1.3). */
const slots = new WeakSet();
/** Elements rendered by the server and adopted by their `root` (ADR-46). */
const roots = new WeakSet();
/** Records the element of a declared slot once attributed to its Composer. */
function markSlot(element) {
    slots.add(element);
}
/** Records an element adopted by its `root` as the element of a part (ADR-46). */
function markRoot(element) {
    roots.add(element);
}
/** Whether `element` is the element of a part: marked, a slot, or adopted by its `root`. */
function isPart(element) {
    return element.hasAttribute(PART_MARKER) || roots.has(element) || slots.has(element);
}
/** Innermost part element containing `element`, itself included; `null` outside any part. */
function closestPart(element) {
    let node = element;
    while (node !== null && !isPart(node))
        node = node.parentElement;
    return node;
}
/**
 * Element of the part that owns `element` (I40): the innermost part, except
 * for a slot element, which belongs to the part that holds it. `null` outside
 * any part.
 *
 * @internal
 */
function ownerPartOf(element) {
    const innermost = closestPart(element);
    if (innermost === element && slots.has(element)) {
        // A slot is a descendant of its holder's element: it always has a parent.
        return closestPart(element.parentElement);
    }
    return innermost;
}
/**
 * First element of the part `part` that matches `selector`, the content of
 * its slots excluded (I40): an element of a child part is never designated.
 *
 * @internal
 */
function partElement(part, selector) {
    return Array.from(part.querySelectorAll(selector)).find((element) => ownerPartOf(element) === part) ?? null;
}
/**
 * Whether removing or rewriting the content of `element` would take away
 * content attributed to a child part (I32): it is an attributed slot, or it
 * contains the element of an attributed part.
 *
 * @internal
 */
function holdsAttributedContent(element) {
    return slots.has(element) || element.querySelector(PART_SELECTOR) !== null ||
        Array.from(element.querySelectorAll("*")).some((node) => slots.has(node));
}
/**
 * Elements of the container `container` that match every selector and are
 * free (ADR-46): neither a part, nor inside another part than the container.
 *
 * @internal
 */
function freeElements(container, selectors) {
    const [first, ...others] = selectors;
    return Array.from(container.querySelectorAll(first)).filter((element) => !isPart(element) && ownerPartOf(element) === container &&
        others.every((selector) => element.matches(selector)));
}

/**
 * Host sources of a part (D10, B.4): registered by Bonsai on the part's
 * element, admitted by the part's owner only.
 *
 * @internal
 */
/** UI key that designates the element of the part itself, whatever its selector (ADR-46). */
const ROOT_KEY = "root";
/**
 * Admits the host events that a component declares on its part: a fact is
 * admitted to the innermost part that owns its target (D10, I40).
 *
 * @internal
 */
function registerHostSources(state, { record, element }) {
    for (const [type, declaration] of Object.entries(record.declaration.dom ?? {})) {
        const local = typeof declaration === "string" ? declaration : declaration.local;
        const keys = typeof declaration === "string" ? undefined : declaration.keys;
        const cancelDefault = typeof declaration === "string" ? undefined : declaration.cancelDefault;
        const captured = typeof declaration === "string" ? undefined : declaration.data;
        const values = typeof declaration === "string" ? undefined : declaration.values;
        element.addEventListener(type, (event) => {
            const target = event.target;
            if (target === null || ownerPartOf(target) !== element)
                return; // owning part only (A5.d, I40)
            let ui = target.getAttribute("data-ui");
            // Every declared key designating the target, in declaration order: several
            // names may designate one element (D13); the occurrence is admitted once.
            const hits = [];
            if (keys !== undefined) {
                for (const [key, selector] of Object.entries(keys)) {
                    if (key === ROOT_KEY)
                        continue;
                    const hit = target.closest(selector);
                    if (hit !== null && element.contains(hit))
                        hits.push(key);
                }
                // ADR-46: `root` designates every target of the part, after the keys of its elements.
                if (ROOT_KEY in keys)
                    hits.push(ROOT_KEY);
                ui = hits[0] ?? null;
            }
            // D20: cancelled at capture by declaration, never by the treatment, whatever its outcome.
            const designating = keys === undefined ? (ui === null ? [] : [ui]) : hits;
            if (designating.some((key) => cancelDefault?.includes(key) === true))
                event.preventDefault();
            const pending = state.simulating;
            // Closed world (C.4): an occurrence no instrumented operation could have produced is independent.
            const admission = pending !== null && pending.element === element && pending.type === type
                ? { kind: "correlated", token: pending.token }
                : { kind: "independent" };
            // C.5: values are captured in the preamble, detached from the host; never re-read at delivery.
            const capture = (key) => {
                const data = {};
                for (const name of (key === null ? undefined : captured?.[key]) ?? []) {
                    const attribute = `data-${name.replace(/[A-Z]/g, (character) => `-${character.toLowerCase()}`)}`;
                    const carrier = target.closest(`[${attribute}]`);
                    data[name] = carrier !== null && element.contains(carrier)
                        ? carrier.getAttribute(attribute)
                        : null;
                }
                return data;
            };
            // C.5, ADR-44: the values of a form control, read on the element of the key.
            const read = (key) => {
                const read = {};
                const names = key === null ? undefined : values?.[key];
                if (names === undefined)
                    return read;
                // Declared values come with keys: the key designates the target, so its element is found.
                const control = key === ROOT_KEY ? element : target.closest(keys[key]);
                for (const name of names) {
                    const value = Reflect.get(control, name);
                    read[name] = name === "checked" ? value === true : typeof value === "string" ? value : "";
                }
                return read;
            };
            const carried = (key) => captured === undefined ? read(key) : { data: capture(key), ...read(key) };
            let payload = { type, ui, ...carried(ui) };
            if (hits.length > 1) {
                payload = { ...payload, matches: hits.map((key) => ({ ui: key, ...carried(key) })) };
            }
            admit(state, { target: record.handle, local, payload, admission });
        });
    }
}

/**
 * Materialization of an attributed part in the host document: an effect of
 * the container's owner, engaged after validation (D12, C.3).
 *
 * @internal
 */
/** Elements of parts adopted from a server rendering (ADR-24 H1, ADR-39). */
const adopted = new WeakSet();
/**
 * Whether the element of a part was adopted from a server rendering rather
 * than created (ADR-24 H1): its View then locates its nodes with `setup()`
 * instead of writing its template. Meaningful once the part is materialized,
 * that is in an engaged projection (C.3).
 *
 * @internal
 */
function wasAdopted(element) {
    return adopted.has(element);
}
/** Prepares the effect; without a host document there is nothing to materialize. */
function preparePartMaterialization(state, { record, part, placement, cause, unit }) {
    if (state.document === null)
        return;
    const document = state.document;
    const container = part.container.resource;
    const portion = placement.portion;
    unit.effects.push({
        owner: record.parent,
        label: `materialize ${part.handle.label}`,
        context: cause,
        target: { part },
        run: () => {
            if (!part.alive)
                return;
            const host = container.element;
            if (host === null) {
                throw new BonsaiError("NOT_MATERIALIZED", `${container.handle.label} is not materialized (9.10)`);
            }
            const root = record.declaration.root;
            if (root !== undefined) {
                // ADR-46: an element rendered by the server, found in the container, adopted as it is.
                const selectors = placement.root === undefined ? [root] : [root, placement.root];
                const found = freeElements(host, selectors);
                if (found.length !== 1) {
                    throw new BonsaiError("ROOT_ELEMENT_NOT_FOUND", `root "${selectors.join(" + ")}" of "${portion}" matches ${found.length} free elements ` +
                        `of ${container.handle.label}, expected exactly one`, { component: record.declaration.name });
                }
                const element = found[0];
                adopted.add(element);
                markRoot(element);
                part.element = element;
                registerHostSources(state, { record, element });
                return;
            }
            let element;
            if (placement.host !== undefined) {
                // A declared slot: exactly one existing element of the container (Foundation §3).
                const matches = host.querySelectorAll(placement.host);
                if (matches.length !== 1) {
                    throw new BonsaiError("SLOT_NOT_UNIQUE", `slot "${placement.host}" matches ${matches.length} elements of ${container.handle.label}, expected exactly one`);
                }
                element = matches[0];
                // The slot element stays the holder's; its content is the Composer's (I40).
                markSlot(element);
            }
            else {
                // H1: a part rendered by the server under the same key, and not occupied yet, is adopted.
                const occupied = new Set(Array.from(container.portions.values(), (each) => each.element));
                const rendered = Array.from(host.children).find((child) => child.getAttribute("data-bonsai-part") === portion && !occupied.has(child));
                if (rendered !== undefined) {
                    adopted.add(rendered);
                    part.element = rendered;
                    registerHostSources(state, { record, element: rendered });
                    return;
                }
                element = document.createElement("div");
                element.setAttribute("data-bonsai-part", portion);
                // Order is explicit: before the part named by `before`, otherwise at the end (Composer §1.3).
                const before = placement.before === undefined
                    ? null
                    : container.portions.get(placement.before)?.element ?? null;
                host.insertBefore(element, before !== null && before.parentNode === host ? before : null);
            }
            part.element = element;
            registerHostSources(state, { record, element });
        }
    });
}

/**
 * Creation of a component within its creator's unit (§2.5), journaled so
 * that a failing unit never publishes it (G7, C.7).
 *
 * @internal
 */
/**
 * Creates a component inside the current unit: its record, its Channel if it
 * has one, its subscriptions, then its initialization (§2.5).
 *
 * @internal
 */
function createComponent(state, scope) {
    return initializeComponent(state, declareComponent(state, scope), scope);
}
/**
 * Declares a component (C.1): its record, its Channel established, its
 * subscriptions and its part — not yet ready to consult. A Query towards it
 * fails as not ready (`TARGET_NOT_READY`) until its initialization succeeds.
 */
function declareComponent(state, { parent, declaration, options = {}, cause, unit }) {
    const record = {
        handle: Object.freeze({ occurrence: nextId(state, "c"), name: declaration.name }),
        declaration,
        parent,
        children: [],
        status: "initializing",
        channel: null,
        subscriptions: [],
        entity: null,
        resources: [],
        params: undefined,
        designation: null
    };
    if (declaration.entity !== undefined) {
        // Initial state captured by copy and frozen; checked at the end of the unit (A4.a).
        record.entity = { definition: declaration.entity, state: capture(declaration.entity.initial) };
        unit.touched.add(record);
    }
    if (declaration.channel !== undefined) {
        const existing = state.registry.get(declaration.channel.namespace);
        if (existing !== undefined && existing.alive) {
            failUnit(unit, new TransportError("DUPLICATE_NAMESPACE", `namespace "${declaration.channel.namespace}" already used in this root`));
        }
        // A4.b (reception): a Channel of the user interface is not received by a component of the domain,
        // including a subscription made before this Channel exists.
        if (declaration.ui === true) {
            const foreign = state.subscriptions.find((subscription) => subscription.alive && subscription.namespace === declaration.channel.namespace &&
                subscription.owner.declaration.ui !== true);
            if (foreign !== undefined) {
                failUnit(unit, new TransportError("NOT_AUTHORIZED", `${foreign.owner.handle.name} is not a component of the user interface: it may not receive "${declaration.channel.namespace}:${foreign.event}" (A4.b)`));
            }
        }
        record.channel = { namespace: declaration.channel.namespace, owner: record, alive: true };
        state.registry.set(declaration.channel.namespace, record.channel);
    }
    // A4.b (reception): only a component of the user interface subscribes to a Channel of the interface.
    // Checked before any subscription is registered, so a refusal leaves nothing behind.
    for (const listen of declaration.listens ?? []) {
        const target = state.registry.get(listen.namespace);
        if (target !== undefined && target.alive && target.owner.declaration.ui === true &&
            declaration.ui !== true) {
            failUnit(unit, new TransportError("NOT_AUTHORIZED", `${declaration.name} is not a component of the user interface: it may not receive "${listen.namespace}:${listen.event}" (A4.b)`));
        }
    }
    for (const listen of declaration.listens ?? []) {
        const subscription = {
            owner: record,
            namespace: listen.namespace,
            event: listen.event,
            handler: listen.handler,
            alive: true
        };
        record.subscriptions.push(subscription);
        state.subscriptions.push(subscription);
    }
    record.params = captureInUnit(unit, options.params);
    if (options.part !== undefined) {
        attributePart(state, { record, placement: options.part, cause, unit });
    }
    parent.children.push(record);
    state.components.set(record.handle.occurrence, record);
    unit.undo.push(() => {
        // An abandoned creation is never published (§2.5, C.7).
        record.status = "destroyed";
        if (record.channel !== null) {
            record.channel.alive = false;
            if (state.registry.get(record.channel.namespace) === record.channel) {
                state.registry.delete(record.channel.namespace);
            }
        }
        for (const subscription of record.subscriptions) {
            subscription.alive = false;
            const index = state.subscriptions.indexOf(subscription);
            if (index >= 0)
                state.subscriptions.splice(index, 1);
        }
        const index = parent.children.indexOf(record);
        if (index >= 0)
            parent.children.splice(index, 1);
        state.components.delete(record.handle.occurrence);
    });
    return record;
}
/**
 * Initializes a declared component (C.1), in the unit of its creator (§2.5);
 * on success, it is ready to consult.
 */
function initializeComponent(state, record, { cause, unit }) {
    const { init } = record.declaration;
    if (init !== undefined) {
        // The child's initialisation belongs to its creator's unit (§2.5).
        state.activeComponents.push(record);
        try {
            init(createUnitContext(state, { self: record, cause, unit }));
        }
        finally {
            state.activeComponents.pop();
        }
    }
    record.status = "ready";
    return record.handle;
}
/**
 * Attribution (6.5): only by the container's owner (A1.b), only to a child
 * (A2.d), never overlapping (T7).
 */
function attributePart(state, { record, placement, cause, unit }) {
    const parent = record.parent;
    const container = state.resources.get(placement.resource.id);
    if (container === undefined || !container.alive || container.owner !== parent) {
        failUnit(unit, new TransportError("NOT_OWNER", `${parent.handle.name} does not own resource ${placement.resource.label} (A1.b)`));
    }
    if (container.portions.has(placement.portion)) {
        failUnit(unit, new TransportError("PORTION_TAKEN", `portion "${placement.portion}" of ${placement.resource.label} is already attributed (T7)`));
    }
    const part = {
        handle: Object.freeze({
            id: nextId(state, "part"),
            label: `${container.handle.label}/${placement.portion}`
        }),
        owner: record,
        container: { resource: container, portion: placement.portion },
        portions: new Map(),
        alive: true,
        element: null
    };
    container.portions.set(placement.portion, part);
    preparePartMaterialization(state, { record, part, placement, cause, unit });
    state.resources.set(part.handle.id, part);
    record.resources.push(part);
    record.designation = Object.freeze({
        resource: container.handle.id,
        portion: placement.portion,
        attribution: part.handle.id
    });
    unit.undo.push(() => {
        part.alive = false;
        if (container.portions.get(placement.portion) === part) {
            container.portions.delete(placement.portion);
        }
        state.resources.delete(part.handle.id);
    });
}

/**
 * Destruction of a component and its descendants: a cascade, bottom-up,
 * provisional until the unit validates (C.7).
 *
 * @internal
 */
/**
 * Destroys a component and its descendants, bottom up, inside the current unit;
 * its parts leave the host once the unit validates (T3, A4.e).
 *
 * @internal
 */
function destroyComponent(state, { record, cause, unit }) {
    const order = [];
    const visit = (node) => {
        for (const child of node.children)
            visit(child);
        order.push(node);
    };
    visit(record);
    const parent = record.parent;
    const position = parent.children.indexOf(record);
    const saved = order.map((node) => ({
        node,
        status: node.status,
        channelAlive: node.channel?.alive ?? false,
        subscriptions: node.subscriptions.map((subscription) => ({
            subscription,
            alive: subscription.alive,
            index: state.subscriptions.indexOf(subscription)
        }))
    }));
    const snapshots = new Map();
    const ended = [];
    for (const node of order) {
        // Bottom-up: each restitution is imputed to the container's owner, still present here (§2.5, T3).
        for (const resource of node.resources) {
            if (resource.container !== null &&
                resource.container.resource.portions.get(resource.container.portion) === resource) {
                const { resource: container, portion } = resource.container;
                if (!snapshots.has(container))
                    snapshots.set(container, [...container.portions.entries()]);
                container.portions.delete(portion);
                unit.restitutions.push({
                    type: "restitution",
                    portion,
                    container: container.handle.label,
                    imputedTo: container.owner.handle.name,
                    endedOwner: node.handle.name
                });
            }
            if (resource.alive) {
                resource.alive = false;
                ended.push(resource);
            }
        }
        node.status = "destroyed";
        if (node.channel !== null) {
            node.channel.alive = false;
            if (state.registry.get(node.channel.namespace) === node.channel) {
                state.registry.delete(node.channel.namespace);
            }
        }
        for (const subscription of node.subscriptions) {
            subscription.alive = false;
            const index = state.subscriptions.indexOf(subscription);
            if (index >= 0)
                state.subscriptions.splice(index, 1);
        }
    }
    parent.children.splice(position, 1);
    // Physical cleanup, post-validation (C.7): only parts whose container survives; nested elements go with them.
    const destroyed = new Set(order);
    for (const resource of ended) {
        if (resource.container === null || destroyed.has(resource.container.resource.owner))
            continue;
        unit.effects.push({
            owner: resource.container.resource.owner,
            label: `remove ${resource.handle.label}`,
            context: cause,
            target: { part: resource },
            run: () => {
                resource.element?.remove();
                resource.element = null;
            }
        });
    }
    unit.undo.push(() => {
        // Cancellation keeps the same occurrences, Channels and reservations (C.2).
        parent.children.splice(position, 0, record);
        const restored = saved.flatMap((entry) => entry.subscriptions).filter((item) => item.index >= 0)
            .sort((first, second) => first.index - second.index);
        for (const entry of saved) {
            entry.node.status = entry.status;
            if (entry.node.channel !== null) {
                entry.node.channel.alive = entry.channelAlive;
                if (entry.channelAlive) {
                    state.registry.set(entry.node.channel.namespace, entry.node.channel);
                }
            }
        }
        for (const { subscription, alive, index } of restored) {
            subscription.alive = alive;
            state.subscriptions.splice(index, 0, subscription);
        }
        // Same parts and designations as before: neither a new creation nor a transfer (C.7).
        for (const resource of ended)
            resource.alive = true;
        // Exact restoration, order of attribution included.
        for (const [container, entries] of snapshots) {
            container.portions.clear();
            for (const [portion, part] of entries)
                container.portions.set(portion, part);
        }
    });
}

/**
 * Synchronous Queries (G5) and the read-only context of their handler (A3.g).
 *
 * @internal
 */
/**
 * Answers a Query within the author's unit, refused towards a Channel the
 * author did not declare, or a target not ready or active; any failure fails
 * the author's unit (G7).
 */
function runQuery(state, { author, namespace, name, params, cause, unit }) {
    // P2, D16: a component interacts only with what it declared.
    if (!(author.declaration.queriedNamespaces ?? []).includes(namespace)) {
        return failUnit(unit, new TransportError("UNDECLARED_DEPENDENCY", `${author.handle.name} does not declare the Channel "${namespace}" among the ones it queries`));
    }
    const channel = state.registry.get(namespace);
    if (channel === undefined || !channel.alive) {
        return failUnit(unit, new TransportError("UNKNOWN_TARGET", `no Channel "${namespace}" in this root`));
    }
    const target = channel.owner;
    const handler = target.declaration.channel?.queries?.[name];
    if (handler === undefined) {
        return failUnit(unit, new TransportError("UNDECLARED_MESSAGE", `query "${namespace}:${name}" not declared`));
    }
    if (target.status !== "ready") {
        return failUnit(unit, new TransportError("TARGET_NOT_READY", `${target.handle.name} is not ready (C.1)`));
    }
    if (state.activeComponents.includes(target)) {
        return failUnit(unit, new TransportError("TARGET_ACTIVE", `${target.handle.name} has an execution in progress (G5)`));
    }
    const context = childContext(state, cause);
    if (context.depth > state.causalBound) {
        return failUnit(unit, new TransportError("CAUSAL_BOUND", `depth ${context.depth} exceeds bound ${state.causalBound}`));
    }
    const value = captureInUnit(unit, params);
    state.activeComponents.push(target);
    try {
        const result = handler(value, createReadContext(state, { self: target, cause: context, unit }));
        return captureInUnit(unit, result);
    }
    catch (error) {
        // Born while answering the Query: it carries the Query's context (ADR-04).
        attachContext(error, context);
        // Any Query failure interrupts the author's unit; no local recovery (G7).
        return failUnit(unit, error);
    }
    finally {
        state.activeComponents.pop();
    }
}
function createReadContext(state, { self, cause, unit }) {
    const forbidden = (operation) => () => failUnit(unit, new TransportError("READ_ONLY", `${operation} forbidden while answering a Query (A3.g)`));
    return {
        self: self.handle,
        cause,
        query: (namespace, name, params) => runQuery(state, { author: self, namespace, name, params, cause, unit }),
        state: () => {
            if (self.entity === null)
                return forbidden("state without Entity")();
            return self.entity.state;
        },
        mutate: forbidden("mutate"),
        params: forbidden("params"),
        designation: forbidden("designation"),
        admitDistributable: forbidden("admitDistributable"),
        resolve: forbidden("resolve"),
        attributed: forbidden("attributed"),
        project: forbidden("project"),
        checkPart: forbidden("checkPart"),
        simulate: forbidden("simulate"),
        trigger: forbidden("trigger"),
        emit: forbidden("emit"),
        local: forbidden("local"),
        create: forbidden("create"),
        destroy: forbidden("destroy"),
        journal: forbidden("journal"),
        prepareEffect: forbidden("prepareEffect"),
        mayCommand: forbidden("mayCommand"),
        correlate: forbidden("correlate")
    };
}

/**
 * The context a treatment receives (A5.a): every operation is checked against
 * the unit it belongs to, journaled for G7, and its messages and effects are
 * held back until the unit validates (G5, C.3).
 *
 * @internal
 */
enablePatches();
/**
 * The context given to a component for one validation unit: its operations
 * are valid only while that unit is open (A5.a).
 *
 * @internal
 */
function createUnitContext(state, { self, cause, unit }) {
    const guard = () => {
        if (state.currentUnit !== unit || !unit.open) {
            throw new TransportError("NO_UNIT", "context used outside its validation unit (A5.a)");
        }
    };
    const submit = () => {
        const child = childContext(state, cause);
        if (child.depth > state.causalBound) {
            failUnit(unit, new TransportError("CAUSAL_BOUND", `depth ${child.depth} exceeds bound ${state.causalBound}`));
        }
        state.rights.set(child.id, unit.right);
        return child;
    };
    const ownedResource = (resource, reference) => {
        const record = state.resources.get(resource.id);
        if (record === undefined || !record.alive || record.owner !== self) {
            failUnit(unit, new TransportError("NOT_OWNER", `${self.handle.name} does not own resource ${resource.label}${reference}`));
        }
        return record;
    };
    return {
        self: self.handle,
        cause,
        query: (namespace, name, params) => {
            guard();
            return runQuery(state, { author: self, namespace, name, params, cause, unit });
        },
        trigger: (namespace, command, payload) => {
            guard();
            const channel = state.registry.get(namespace);
            if (channel === undefined || !channel.alive) {
                failUnit(unit, new TransportError("UNKNOWN_TARGET", `no Channel "${namespace}" in this root`));
            }
            if (channel.owner.declaration.channel?.commands?.[command] === undefined) {
                failUnit(unit, new TransportError("UNDECLARED_MESSAGE", `command "${namespace}:${command}" not declared`));
            }
            // A4.b: only a component of the user interface addresses a Command to an adapter of the interface.
            if (channel.owner.declaration.ui === true && self.declaration.ui !== true) {
                failUnit(unit, new TransportError("NOT_AUTHORIZED", `${self.handle.name} is not a component of the user interface: it may not address "${namespace}:${command}" (A4.b)`));
            }
            if (self.declaration.ui === true && !unit.right) {
                failUnit(unit, new TransportError("NOT_AUTHORIZED", `${self.handle.name} may not command: the trigger of this reaction grants no right (D18)`));
            }
            const context = submit();
            unit.staged.push({
                kind: "command",
                channel: channel,
                name: command,
                payload: captureInUnit(unit, payload),
                context
            });
        },
        emit: (event, payload) => {
            guard();
            const channel = self.channel;
            if (channel === null || !channel.alive) {
                failUnit(unit, new TransportError("NOT_OWNER", `${self.handle.name} owns no Channel to emit on (A3.e)`));
            }
            if (!(self.declaration.channel?.events ?? []).includes(event)) {
                failUnit(unit, new TransportError("UNDECLARED_MESSAGE", `event "${event}" not declared by ${self.handle.name}`));
            }
            const context = submit();
            const value = captureInUnit(unit, payload);
            // D8 / C.6: reservations fixed now, on the subscriptions present now.
            for (const subscription of state.subscriptions) {
                if (subscription.alive && subscription.namespace === channel.namespace &&
                    subscription.event === event) {
                    unit.staged.push({ kind: "event", subscription, name: event, payload: value, context });
                }
            }
        },
        local: (name, payload) => {
            guard();
            if (self.declaration.locals?.[name] === undefined) {
                failUnit(unit, new TransportError("UNDECLARED_MESSAGE", `local "${name}" not declared`));
            }
            const context = submit();
            unit.staged.push({
                kind: "local",
                target: self,
                name,
                payload: captureInUnit(unit, payload),
                context
            });
        },
        create: (declaration, options) => {
            guard();
            return createComponent(state, { parent: self, declaration, options, cause, unit });
        },
        params: () => self.params,
        designation: () => self.designation,
        admitDistributable: (label) => {
            guard();
            let element = null;
            if (state.document !== null) {
                element = state.document.querySelector(label);
                if (element === null) {
                    failUnit(unit, new TransportError("HOST_NOT_FOUND", `no host element matches "${label}" (D3)`));
                }
            }
            const resource = {
                handle: Object.freeze({ id: nextId(state, "res"), label }),
                owner: self,
                container: null,
                portions: new Map(),
                alive: true,
                element
            };
            state.resources.set(resource.handle.id, resource);
            self.resources.push(resource);
            unit.undo.push(() => {
                resource.alive = false;
                state.resources.delete(resource.handle.id);
                self.resources.splice(self.resources.indexOf(resource), 1);
            });
            return resource.handle;
        },
        resolve: (designation) => {
            guard();
            const part = state.resources.get(designation.attribution);
            const valid = part !== undefined && part.alive && part.owner === self &&
                part.container !== null &&
                part.container.resource.handle.id === designation.resource &&
                part.container.portion === designation.portion &&
                part.container.resource.portions.get(designation.portion) === part;
            if (!valid) {
                failUnit(unit, new TransportError("INVALID_DESIGNATION", `designation of portion "${designation.portion}" does not resolve to a living part owned by ${self.handle.name} (8.5, 9.10)`));
            }
            return part.handle;
        },
        project: (resource, label, write) => {
            guard();
            const record = ownedResource(resource, " (A1.b)");
            unit.effects.push({
                owner: self,
                label,
                context: cause,
                target: { part: record },
                run: () => {
                    if (!record.alive)
                        return;
                    if (record.element === null) {
                        throw new BonsaiError("NOT_MATERIALIZED", `${record.handle.label} is not materialized (9.10)`);
                    }
                    write(record.element);
                }
            });
        },
        checkPart: (resource, check) => {
            guard();
            const record = ownedResource(resource, " (A1.b)");
            if (record.alive && record.element !== null)
                check(record.element);
        },
        simulate: (resource, type) => {
            guard();
            const record = ownedResource(resource, " (A1.b)");
            state.rights.set(cause.id, unit.right);
            const token = Object.freeze({
                kind: "correlation",
                occurrence: self.handle.occurrence,
                context: cause
            });
            unit.effects.push({
                owner: self,
                label: `simulate ${type}`,
                context: cause,
                target: { part: record },
                run: () => {
                    const element = record.element;
                    if (element === null) {
                        throw new BonsaiError("NOT_MATERIALIZED", `${record.handle.label} is not materialized (9.10)`);
                    }
                    state.simulating = { element, type, token };
                    try {
                        // dispatchEvent, not element.click(): the drain may run inside the host's own dispatch of a
                        // click on this element, and the host ignores a nested click() while one is in progress.
                        const view = element.ownerDocument.defaultView;
                        const event = type === "click"
                            ? new view.MouseEvent(type, { bubbles: true })
                            : new view.Event(type, { bubbles: true });
                        element.dispatchEvent(event);
                    }
                    finally {
                        state.simulating = null;
                    }
                }
            });
        },
        attributed: (resource) => [...ownedResource(resource, "").portions.keys()],
        destroy: (child) => {
            guard();
            const record = state.components.get(child.occurrence);
            if (record === undefined || record.parent !== self) {
                failUnit(unit, new TransportError("NOT_OWNER", `${self.handle.name} is not the parent of ${child.name} (A1.b, T1)`));
            }
            destroyComponent(state, { record: record, cause, unit });
        },
        state: () => {
            if (self.entity === null) {
                failUnit(unit, new TransportError("NOT_OWNER", `${self.handle.name} owns no Entity`));
            }
            return self.entity.state;
        },
        mutate: (recipe) => {
            guard();
            const entity = self.entity;
            if (entity === null) {
                failUnit(unit, new TransportError("NOT_OWNER", `${self.handle.name} owns no Entity (16.2)`));
            }
            const previous = entity.state;
            const [next, patches, inversePatches] = produceWithPatches(previous, recipe);
            if (next === previous)
                return null;
            entity.state = next;
            // Immutable states: restoring the previous reference is an exact undo (G7).
            unit.undo.push(() => {
                entity.state = previous;
            });
            unit.touched.add(self);
            return { previous, next, patches, inversePatches };
        },
        journal: (undo) => {
            guard();
            unit.undo.push(undo);
        },
        mayCommand: () => {
            guard();
            return unit.right;
        },
        prepareEffect: (label, run, options) => {
            guard();
            unit.effects.push({
                owner: self,
                label,
                run,
                context: cause,
                target: { owner: self, key: options?.target ?? "" }
            });
        },
        correlate: () => {
            guard();
            state.rights.set(cause.id, unit.right);
            return Object.freeze({
                kind: "correlation",
                occurrence: self.handle.occurrence,
                context: cause
            });
        }
    };
}

/**
 * Engagement of the effects a validated unit prepared (C.3).
 *
 * @internal
 */
/**
 * Engages in preparation order. A synchronous failure closes the resource the
 * effect aims at and, for a part, every part below it: later effects aiming at
 * a closed resource are not attempted, the others are engaged. Sibling parts
 * are disjoint (T7), so one failing slot does not deprive the others, whatever
 * their declaration order.
 */
function engageEffects(state, effects) {
    if (effects.length === 0)
        return;
    const lines = [];
    // Closed resources, each with the index of the failed line that closed it.
    const closedParts = new Map();
    const closedKeys = new Map();
    const closedBy = (target) => {
        if ("part" in target) {
            for (let part = target.part; part !== null; part = part.container?.resource ?? null) {
                const index = closedParts.get(part);
                if (index !== undefined)
                    return index;
            }
            return undefined;
        }
        return closedKeys.get(target.owner)?.get(target.key);
    };
    const close = (target, index) => {
        if ("part" in target) {
            closedParts.set(target.part, index);
            return;
        }
        const keys = closedKeys.get(target.owner) ?? new Map();
        keys.set(target.key, index);
        closedKeys.set(target.owner, keys);
    };
    for (const effect of effects) {
        const closingLine = closedBy(effect.target);
        if (closingLine !== undefined) {
            lines.push({ effect, outcome: "not-attempted", closedBy: closingLine });
            continue;
        }
        try {
            effect.run();
            lines.push({ effect, outcome: "engaged" });
        }
        catch (error) {
            close(effect.target, lines.length);
            lines.push({ effect, outcome: "failed", error });
        }
    }
    // The engagement report is admitted to each living owner that declares it, as a
    // correlated result carrying its own lines only (C.3); the trace keeps the whole list.
    const owners = [...new Set(lines.map((line) => line.effect.owner))];
    const admitted = new Set();
    const abandoned = [];
    for (const owner of owners) {
        if (owner.status === "destroyed" || owner.declaration.locals?.["$effects"] === undefined) {
            continue;
        }
        const own = lines.filter((line) => line.effect.owner === owner);
        const child = childContext(state, own[0].effect.context);
        if (child.depth > state.causalBound) {
            abandoned.push({ type: "admission-abandoned", reason: "causal bound", name: "$effects" });
            continue;
        }
        admitted.add(owner);
        state.queue.push({
            kind: "local",
            target: owner,
            name: "$effects",
            payload: capture(own.map(({ effect, outcome }) => ({ label: effect.label, outcome }))),
            context: child
        });
    }
    recordTrace(state, {
        type: "effects",
        report: lines.map(({ effect, outcome, error, closedBy: closingLine }) => ({
            owner: effect.owner.handle.name,
            label: effect.label,
            outcome,
            ...(outcome === "failed" ? { error } : {}),
            ...(closingLine === undefined ? {} : { closedBy: closingLine }),
            context: effect.context,
            admitted: admitted.has(effect.owner)
        }))
    });
    for (const entry of abandoned)
        recordTrace(state, entry);
}

/**
 * Validation units (9.13): a treatment runs in one unit, which either
 * validates, then publishes its deferred messages and engages its effects,
 * or fails and restores everything it journaled (G7).
 *
 * @internal
 */
/** Runs `body` in a new unit owned by `owner`; returns the failure, or `null` once validated. */
function runUnit(state, { owner, cause, body, right = false }) {
    const startedAt = state.now();
    const unit = {
        open: true,
        staged: [],
        undo: [],
        effects: [],
        touched: new Set(),
        restitutions: [],
        right,
        poisoned: null
    };
    state.currentUnit = unit;
    state.activeComponents.push(owner);
    let failure = null;
    try {
        body(createUnitContext(state, { self: owner, cause, unit }));
    }
    catch (error) {
        failure = { error };
    }
    finally {
        state.activeComponents.pop();
        unit.open = false;
        state.currentUnit = null;
    }
    // A Query error or a refused submission cannot be recovered locally (G7).
    if (failure === null && unit.poisoned !== null) {
        // The author intercepted a Query failure: the unit fails anyway (G7).
        failure = {
            error: new TransportError("UNRECOVERABLE", "Query refusée ou en échec : l'unité est annulée et ne peut pas reprendre localement (G7)", unit.poisoned.error)
        };
    }
    if (failure === null)
        failure = checkInvariants(unit);
    if (failure !== null) {
        attachContext(failure.error, cause);
        // An intercepted refusal reported by UNRECOVERABLE is also dated (ADR-04).
        if (unit.poisoned !== null)
            attachContext(unit.poisoned.error, cause);
        for (let index = unit.undo.length - 1; index >= 0; index--) {
            try {
                unit.undo[index]();
            }
            catch {
                // Undo must not throw; a failing undo is a kernel defect.
            }
        }
        recordTrace(state, {
            type: "unit-failed",
            owner: owner.handle.name,
            context: cause,
            error: failure.error
        });
        reportLongRun(state, {
            type: "long-unit",
            startedAt,
            owner: owner.handle.name,
            context: cause
        });
        return failure;
    }
    for (const entry of unit.restitutions)
        recordTrace(state, entry);
    state.queue.push(...unit.staged);
    engageEffects(state, unit.effects);
    reportLongRun(state, { type: "long-unit", startedAt, owner: owner.handle.name, context: cause });
    return null;
}
/** A4.a: business invariants of every Entity touched by the unit. */
function checkInvariants(unit) {
    for (const record of unit.touched) {
        if (record.status === "destroyed" || record.entity === null)
            continue;
        const failure = checkEntityState(record.entity.definition, record.entity.state);
        if (failure !== null)
            return failure;
    }
    return null;
}
/**
 * A4.a: the invariants of an Entity, checked on a state — its own at the end
 * of a unit, or a candidate before a restoration (ADR-40).
 */
function checkEntityState(definition, state) {
    for (const invariant of definition.invariants ?? []) {
        let result;
        try {
            result = invariant.check(state);
        }
        catch (error) {
            return { error };
        }
        const issues = typeof result === "boolean" ? [] : result;
        if (result === false || issues.length > 0) {
            return {
                error: new InvariantError(definition.name, invariant.name, issues)
            };
        }
    }
    return null;
}
/** Reports a unit or a drain longer than the threshold (ADR-35, O2). */
function reportLongRun(state, report) {
    const durationMs = state.now() - report.startedAt;
    if (durationMs <= state.longUnitMs)
        return;
    if (report.type === "long-unit") {
        recordTrace(state, {
            type: report.type,
            owner: report.owner,
            context: report.context,
            durationMs
        });
    }
    else {
        recordTrace(state, {
            type: report.type,
            units: report.units,
            context: report.context,
            durationMs
        });
    }
}

/** Builds the read-only view of a root; it reads the state, never changes it. */
function inspectRoot(state) {
    const living = () => Array.from(state.registry.values()).filter((channel) => channel.alive);
    const recordOf = (namespace) => {
        const channel = state.registry.get(namespace);
        return channel?.alive === true ? channel.owner : null;
    };
    return Object.freeze({
        channels: () => living().map(({ namespace, owner }) => {
            var _a;
            const declaration = owner.declaration.channel;
            const events = {};
            for (const event of declaration?.events ?? [])
                events[event] = [];
            for (const subscription of state.subscriptions) {
                if (!subscription.alive || subscription.namespace !== namespace)
                    continue;
                (events[_a = subscription.event] ?? (events[_a] = [])).push(subscription.owner.handle.name);
            }
            return Object.freeze({
                namespace,
                owner: owner.handle.name,
                commands: Object.freeze(Object.keys(declaration?.commands ?? {})),
                queries: Object.freeze(Object.keys(declaration?.queries ?? {})),
                events: Object.freeze(events)
            });
        }),
        entities: () => {
            const entities = {};
            for (const { namespace, owner } of living()) {
                if (owner.entity !== null)
                    entities[namespace] = owner.entity.state;
            }
            return entities;
        },
        ownerOf: (namespace) => recordOf(namespace)?.handle ?? null,
        checkEntity: (namespace, candidate) => {
            const entity = recordOf(namespace)?.entity ?? null;
            if (entity === null)
                throw new Error(`the Channel "${namespace}" has no Entity`);
            return checkEntityState(entity.definition, candidate);
        }
    });
}

/**
 * Creation order of the children declared by a Manifest (16.9, D14, C.1).
 *
 * @internal
 */
/**
 * Orders the entries so that each comes after its initial Query dependencies;
 * among entries without remaining dependency, declaration order decides. A
 * cycle or an unknown dependency is refused before startup (C.1).
 */
function orderManifest(entries) {
    const byNamespace = new Map();
    for (const entry of entries) {
        if (entry.channel !== undefined)
            byNamespace.set(entry.channel.namespace, entry);
    }
    for (const entry of entries) {
        for (const dependency of entry.dependsOn ?? []) {
            if (!byNamespace.has(dependency)) {
                throw new ManifestError("UNKNOWN_DEPENDENCY", `${entry.name} depends on unknown namespace "${dependency}" (C.1)`);
            }
        }
    }
    const ordered = [];
    const placed = new Set();
    while (ordered.length < entries.length) {
        const next = entries.find((entry) => !placed.has(entry) &&
            (entry.dependsOn ?? []).every((dependency) => placed.has(byNamespace.get(dependency))));
        if (next === undefined) {
            const blocked = entries.filter((entry) => !placed.has(entry)).map((entry) => entry.name);
            throw new ManifestError("CYCLIC_DEPENDENCIES", `cyclic initial dependencies between ${blocked.join(", ")} (C.1)`);
        }
        ordered.push(next);
        placed.add(next);
    }
    return ordered;
}

/**
 * Execution kernel (migration lots M1–M6) — one Root per model.
 *
 * Realises the guarantees of the communication infrastructure
 * (docs/theorie.md §13 and annex C):
 *
 * - G1  delivery to the Channel owner, to subscription owners, to the author
 *       of a local message; responses to the author only.
 * - G2  values captured by copy at submission, responses at return (C.5).
 * - G3  no delivery to a destroyed Channel, subscription or component;
 *       reservations bound to a determined subscription (C.2, C.6).
 * - G5  deferred messages delivered only after the producing unit validates;
 *       Queries synchronous, refused towards a target not ready or active.
 * - G6  one registry per Root: no message crosses roots.
 * - G7  a failing unit restores what it journaled, drops its creations,
 *       destructions and deferred messages; Query errors poison the unit.
 * - G8  causal contexts created and propagated by the kernel only.
 * - D8  production order; subscription order; rank fixed at emission.
 * - D9  causal depth checked before any submission.
 * - C.3 effects prepared during the unit, engaged in order after it
 *       validates; a synchronous failure closes the resource the effect
 *       aims at (and, for a part, the parts below it), the rest goes on.
 *
 * Later lots added the Entity journal and invariants (M2), structural parts
 * and the host document (M3–M4), closed-world qualification of host sources
 * and D18 (M5).
 */
var _Root_state;
/**
 * One Root per model (G6). The class only starts the model and admits the
 * facts of the host; the modules of this folder realise the guarantees, on a
 * state the class keeps private.
 */
class Root {
    constructor(options) {
        _Root_state.set(this, void 0);
        __classPrivateFieldSet(this, _Root_state, createRootState(options), "f");
    }
    /** Technical trace, outside the application transport. */
    get trace() {
        return __classPrivateFieldGet(this, _Root_state, "f").trace;
    }
    /**
     * Startup: an exceptional validation unit whose cause is an origin (§2.5).
     * Deferred messages and admissions wait for its success; its failure
     * abandons the model under construction (C.1).
     */
    start(init) {
        const state = __classPrivateFieldGet(this, _Root_state, "f");
        if (state.lifecycle !== "created") {
            throw new TransportError("ROOT_ABANDONED", `root cannot start from state "${state.lifecycle}"`);
        }
        state.lifecycle = "starting";
        const cause = originContext(state, "startup");
        const failure = runUnit(state, {
            owner: state.rootRecord,
            cause,
            body: (context) => init(context)
        });
        if (failure !== null) {
            state.lifecycle = "abandoned";
            state.registry.clear();
            state.subscriptions.length = 0;
            state.queue.length = 0;
            throw new StartupError(failure.error);
        }
        state.lifecycle = "started";
        drain(state);
    }
    /**
     * Starts from a Manifest (16.9, D14). C.1: the root first declares all its
     * children and establishes their Channels, then initializes them in an
     * order that respects their initial Query dependencies; among children
     * without remaining dependency, declaration order decides; a cycle or an
     * unknown dependency is refused before startup. A Channel established does
     * not make its target consultable: a Query towards a child not yet
     * initialized fails as not ready (D14).
     */
    startFromManifest(entries) {
        const ordered = orderManifest(entries);
        const state = __classPrivateFieldGet(this, _Root_state, "f");
        this.start((context) => {
            const scope = { cause: context.cause, unit: state.currentUnit };
            const declared = ordered.map((declaration) => declareComponent(state, { ...scope, parent: state.rootRecord, declaration }));
            for (const record of declared) {
                initializeComponent(state, record, scope);
            }
        });
    }
    /**
     * Admission of an occurrence of the host or of an external system (A5.c).
     * The preamble mutates nothing: it checks the occurrence of life, qualifies
     * the context (C.4), captures the payload and queues a local message.
     */
    admit(target, { local, payload, admission }) {
        admit(__classPrivateFieldGet(this, _Root_state, "f"), { target, local, payload, admission });
    }
    /**
     * A reading of the living Channels, their subscribers and the state of the
     * Entities, for the DevTools (ADR-40). Outside the application transport
     * (O2): it admits nothing and creates no message.
     */
    inspect() {
        return inspectRoot(__classPrivateFieldGet(this, _Root_state, "f"));
    }
}
_Root_state = new WeakMap();

/**
 * The adapters of the catalogue are written by Bonsai (B.1); an application
 * may only specialize them through their extension points (B.4). TypeScript
 * has no `final`: this registry lets the base refuse, at startup, a subclass
 * that redefines a reserved member (ADR-36).
 *
 * @internal Not exported by `@bonsai/host`: only the modules of the catalogue
 * (and the tests of the base) register a class.
 */
const builtins = new WeakSet();
/** Members that only a class of the catalogue may define. */
const RESERVED = ["describe", "dependencies"];
/** @internal Registers a class of the catalogue. */
function builtin(adapter) {
    builtins.add(adapter);
    return adapter;
}
/**
 * @internal Refuses an instance whose class, below the last class of the
 * catalogue, redefines a reserved member.
 *
 * @throws BonsaiError `RESERVED_OPERATION`
 */
function assertReservedMembers(instance, base) {
    for (let prototype = Object.getPrototypeOf(instance); prototype !== null && prototype !== base; prototype = Object.getPrototypeOf(prototype)) {
        const owner = prototype.constructor;
        if (builtins.has(owner))
            return;
        for (const member of RESERVED) {
            if (Object.prototype.hasOwnProperty.call(prototype, member)) {
                throw new BonsaiError("RESERVED_OPERATION", `${owner.name} redefines "${member}", reserved to the adapters of the catalogue (B.4): ` +
                    "a specialization only overrides its extension points");
            }
        }
    }
}

var _ClosedWorld_engaged, _ClosedWorld_host;
/**
 * The closed world of one adapter (C.4, B.7): the operations engaged that may
 * produce a notification of the host, by notification. An occurrence that no
 * engaged operation could have produced is independent; with exactly one
 * engaged, it is its result; with several, nothing tells them apart and its
 * antecedent is unknown. No equality of value and no temporal proximity
 * proves a parent.
 */
class ClosedWorld {
    constructor(host) {
        _ClosedWorld_engaged.set(this, new Map());
        _ClosedWorld_host.set(this, void 0);
        __classPrivateFieldSet(this, _ClosedWorld_host, host, "f");
    }
    /**
     * Records an operation engaged that may produce `notification`. After
     * `within` milliseconds without it, the operation is given up and `onTimeout` runs.
     * Returns how to withdraw it when its effect fails synchronously.
     */
    engage(notification, token, within, onTimeout) {
        const waiting = __classPrivateFieldGet(this, _ClosedWorld_engaged, "f").get(notification) ?? [];
        __classPrivateFieldGet(this, _ClosedWorld_engaged, "f").set(notification, waiting);
        const entry = { token, tainted: false, timer: null };
        waiting.forEach((other) => {
            other.tainted = true; // several engaged at once: nothing tells them apart
            entry.tainted = true;
        });
        waiting.push(entry);
        const withdraw = () => {
            const index = waiting.indexOf(entry);
            if (index < 0)
                return false;
            waiting.splice(index, 1);
            if (entry.timer !== null)
                __classPrivateFieldGet(this, _ClosedWorld_host, "f").clearTimeout(entry.timer);
            return true;
        };
        entry.timer = __classPrivateFieldGet(this, _ClosedWorld_host, "f").setTimeout(() => {
            entry.timer = null;
            if (withdraw())
                onTimeout();
        }, within);
        return () => void withdraw();
    }
    /** Qualifies an occurrence of `notification`, closing the operation it is the result of. */
    qualify(notification) {
        const entry = __classPrivateFieldGet(this, _ClosedWorld_engaged, "f").get(notification)?.shift();
        if (entry === undefined) {
            return { classification: "independent", admission: { kind: "independent" } };
        }
        if (entry.timer !== null)
            __classPrivateFieldGet(this, _ClosedWorld_host, "f").clearTimeout(entry.timer);
        if (entry.tainted)
            return { classification: "unknown", admission: { kind: "unknown" } };
        return { classification: "correlated", admission: { kind: "correlated", token: entry.token } };
    }
    /** Gives up every engaged operation, without result: the root ends (B.2). */
    close() {
        for (const waiting of __classPrivateFieldGet(this, _ClosedWorld_engaged, "f").values()) {
            waiting.splice(0).forEach((entry) => entry.timer !== null && __classPrivateFieldGet(this, _ClosedWorld_host, "f").clearTimeout(entry.timer));
        }
    }
}
_ClosedWorld_engaged = new WeakMap(), _ClosedWorld_host = new WeakMap();

/**
 * The listeners of the notifications of an adapter (C.4, D19, ADR-38): each
 * occurrence admitted by the source is captured, qualified at the moment of its
 * admission, and admitted — at once, or, with `coalesce: "frame"`, the last one
 * of each frame of display, the others abandoned and counted.
 *
 * @internal
 */
function notificationListeners(host, closedWorld, admit) {
    /** Admits one captured occurrence, qualified at the moment of its admission (C.4). */
    const admitNotification = (name, notification, captured, coalesced) => {
        const local = `notification.${name}`;
        if (notification.origin === "unknown") {
            admit(local, { captured, classification: "unknown", coalesced }, { kind: "unknown" });
            return;
        }
        const { classification, admission } = closedWorld.qualify(name);
        admit(local, { captured, classification, coalesced }, admission);
    };
    /** Frames requested and not yet run, cancelled when the root stops. */
    const frames = new Set();
    const listenerOf = (name, notification) => {
        let pending = null;
        return (event) => {
            if (notification.admits !== undefined && !notification.admits(event))
                return;
            const captured = notification.capture(event);
            if (notification.coalesce !== "frame") {
                admitNotification(name, notification, captured, 0);
                return;
            }
            // D19: the last occurrence of the frame is kept; those before it are abandoned.
            if (pending !== null) {
                pending = { captured, coalesced: pending.coalesced + 1 };
                return;
            }
            pending = { captured, coalesced: 0 };
            const frame = host.requestAnimationFrame(() => {
                frames.delete(frame);
                const last = pending;
                pending = null;
                admitNotification(name, notification, last.captured, last.coalesced);
            });
            frames.add(frame);
        };
    };
    const cancelFrames = () => {
        for (const frame of frames)
            host.cancelAnimationFrame(frame);
        frames.clear();
    };
    return { listenerOf, cancelFrames };
}

const TRUNK_EVENTS = ["refreshed", "failed"];
/**
 * The declaration of an adapter to the kernel: its Channel, its operations as
 * Commands whose results come back as correlated facts, and its notifications.
 *
 * @internal
 */
function declareAdapter(runtime) {
    const { description, dependencies, namespace, part, root, signal } = runtime;
    const host = runtime.window;
    const operations = description.operations;
    const notifications = (description.notifications ?? {});
    let handle = null;
    let observation = undefined;
    const closedWorld = new ClosedWorld(host);
    const holds = new Map();
    const admit = (local, payload, admission) => {
        if (handle !== null)
            root.admit(handle, { local, payload, admission });
    };
    const fail = (operation, reason, token) => admit("result", { operation, ok: false, reason }, { kind: "correlated", token });
    const heldResources = {
        hold: (key, dispose) => {
            holds.get(key)?.();
            holds.set(key, dispose);
        },
        release: (key) => {
            const dispose = holds.get(key);
            holds.delete(key);
            dispose?.();
        }
    };
    // ── What a treatment of the adapter may do (B.4: nothing reserved) ──
    const reactionOf = (context) => {
        const reaction = {
            get observation() {
                return observation;
            },
            cause: context.cause,
            observe: (next) => {
                const previous = observation;
                observation = next;
                context.journal(() => {
                    observation = previous;
                });
            },
            emit: (event, payload) => context.emit(event, payload),
            perform: (operation, payload) => perform(context, operation, payload),
            query: (token, name, params) => context.query(token.namespace, name, params),
            mayCommand: () => context.mayCommand()
        };
        // D17 extended: an adapter of the domain never commands.
        if (part === "interface") {
            reaction["trigger"] = (token, command, payload) => context.trigger(token.namespace, command, payload);
        }
        return reaction;
    };
    // ── An operation: an effect engaged after validation, its result a continuation (C.3, G8) ──
    const perform = (context, name, requested) => {
        const operation = operations[name];
        // Inside the unit: an invalid request fails it before anything is engaged (G7).
        const payload = operation.prepare === undefined ? requested : operation.prepare(requested);
        const token = context.correlate();
        context.prepareEffect(`${namespace}.${name}`, () => {
            const produces = operation.produces;
            if (produces === undefined) {
                let value;
                try {
                    value = operation.effect(payload, heldResources);
                }
                catch (error) {
                    fail(name, reasonOf(error), token);
                    return;
                }
                admit("result", { operation: name, ok: true, value }, { kind: "correlated", token });
                return;
            }
            // Closed world (C.4): engaged until the host notifies it or the window closes.
            const withdraw = closedWorld.engage(produces.notification, token, produces.within, () => fail(name, produces.unnotified, token));
            try {
                operation.effect(payload, heldResources);
            }
            catch (error) {
                withdraw();
                fail(name, reasonOf(error), token);
            }
        });
    };
    // ── A notification of the host: captured, then qualified (C.4) ──
    const { listenerOf, cancelFrames } = notificationListeners(host, closedWorld, admit);
    const locals = {
        result: (payload, context) => {
            const result = payload;
            if (result.ok === false) {
                context.emit("failed", { operation: result.operation, reason: result.reason });
                return;
            }
            if (result.operation === "refresh") {
                description.refresh.react(result.value, reactionOf(context));
                context.emit("refreshed", description.refresh.refreshed(result.value, observation));
                return;
            }
            operations[result.operation].react?.(result.value, reactionOf(context));
        }
    };
    for (const [name, notification] of Object.entries(notifications)) {
        locals[`notification.${name}`] = (payload, context) => {
            const { captured, classification, coalesced } = payload;
            notification.react(captured, reactionOf(context), classification, coalesced);
        };
    }
    if (description.started !== undefined) {
        const started = description.started;
        locals["started"] = (_payload, context) => started(reactionOf(context));
    }
    const commands = {
        // Common trunk: the host is read after validation, the reading integrated by the result.
        refresh: (_payload, context) => {
            const token = context.correlate();
            context.prepareEffect(`${namespace}.refresh`, () => {
                let value;
                try {
                    value = description.read();
                }
                catch (error) {
                    fail("refresh", reasonOf(error), token);
                    return;
                }
                admit("result", { operation: "refresh", ok: true, value }, {
                    kind: "correlated",
                    token
                });
            });
        }
    };
    for (const name of Object.keys(operations)) {
        commands[name] = (payload, context) => perform(context, name, payload);
    }
    const queries = {};
    for (const [name, answer] of Object.entries(description.queries)) {
        queries[name] = (params) => answer(observation, params);
    }
    const listens = [];
    for (const [listened, handlers] of Object.entries(description.listen ?? {})) {
        for (const [event, handler] of Object.entries((handlers ?? {}))) {
            if (handler === undefined)
                continue;
            listens.push({
                namespace: listened,
                event,
                handler: (payload, context) => handler(payload, reactionOf(context))
            });
        }
    }
    return {
        name: runtime.name,
        ui: part === "interface",
        channel: {
            namespace,
            events: [...Object.keys(description.events), ...TRUNK_EVENTS],
            commands,
            queries
        },
        queriedNamespaces: (dependencies.queries ?? []).map((token) => token.namespace),
        listens,
        locals,
        init: (context) => {
            handle = context.self;
            // The host is read at creation (9.10); the observation is published only if startup validates.
            observation = description.initial(description.read());
            context.journal(() => {
                observation = undefined;
            });
            context.prepareEffect(`${namespace}.observe`, () => {
                const options = { signal };
                for (const [name, notification] of Object.entries(notifications)) {
                    const target = notification.target === "window"
                        ? host
                        : notification.target === "document"
                            ? runtime.document
                            : typeof host.matchMedia === "function"
                                ? host.matchMedia(notification.target.media)
                                : null;
                    if (target === null)
                        continue;
                    target.addEventListener(notification.type, listenerOf(name, notification), options);
                }
                signal.addEventListener("abort", () => {
                    cancelFrames();
                    closedWorld.close();
                    for (const key of [...holds.keys()])
                        heldResources.release(key);
                });
                if (description.started !== undefined) {
                    admit("started", null, { kind: "independent" });
                }
            });
        }
    };
}

/**
 * AdapterBase — what every adapter of the host shares (ADR-36, annex B).
 *
 * An adapter describes; the base executes. The subclass written by Bonsai
 * gives `describe` (what it reads, observes, does on the host and answers) and
 * `dependencies`; the engine (`declareAdapter`) realises everything that B.4
 * reserves. A specialization written by an application only overrides the
 * extension points its class exposes (pure functions on detached values,
 * declared projections): redefining a reserved member is refused at startup.
 *
 * Type parameters:
 *   - `TPart`         : `"interface"` or `"domain"` (11.1, B.3);
 *   - `TChannel`      : the Channel, with the common trunk (`TAdapterChannel`);
 *   - `TObservation`  : what the adapter has integrated about its source (C.5);
 *   - `TReading`      : what one reading of the host captures;
 *   - `TDependencies` : the Channels it listens to, queries or commands (P2);
 *   - `TParams`       : its creation parameters.
 */
class AdapterBase {
    /** @internal Description given to the kernel by the Application. */
    [DESCRIBE](options) {
        assertReservedMembers(this, AdapterBase.prototype);
        const constructor = this.constructor;
        const window = options.document.defaultView;
        if (window === null) {
            throw new BonsaiError("HOST_UNAVAILABLE", `the document has no window: the adapter "${constructor.category}" cannot reach its source`);
        }
        const description = this.describe({
            window,
            document: options.document,
            params: options.params
        });
        return declareAdapter({
            name: constructor.name,
            part: constructor.part,
            namespace: options.namespace,
            description,
            dependencies: this.dependencies,
            root: options.root,
            window,
            document: options.document,
            signal: options.signal
        });
    }
}
/** One instance per host, whatever the number of roots (B.2): the document, the history. */
AdapterBase.perHost = false;
/**
 * Adapter — a category of single instance per root (the history, the
 * document, the viewport…). Its namespace is its category; its token is its
 * `static readonly channel`. `with(params)` gives it creation parameters.
 */
class Adapter extends AdapterBase {
    /** The instance of this category, with creation parameters. */
    static with(params) {
        return Object.freeze({
            adapter: this,
            namespace: this.channel.namespace,
            params,
            channel: this.channel
            // The instance carries the Channel, namespace and part TypeScript reads from
            // the class: the record is built from the same values, the type restates them.
        });
    }
}
/**
 * ScopedAdapter — a category of several instances per root, with disjoint
 * perimeters (local and session storage…). Each instance is declared once by
 * the application with `scope(namespace, params)`; no prefix of one perimeter
 * may extend another (checked at startup).
 */
class ScopedAdapter extends AdapterBase {
    /** The perimeter of an instance, from its parameters (a key prefix for a storage). */
    static perimeter(_params) {
        throw new BonsaiError("MISSING_PERIMETER", `${this.name} does not declare the perimeter of its instances`);
    }
    /** Declares one instance: its namespace, its parameters, hence its perimeter. */
    static scope(namespace, params) {
        return Object.freeze({
            adapter: this,
            namespace,
            params,
            channel: Object.freeze({ namespace, part: this.part })
            // The instance carries the Channel, namespace and part TypeScript reads from
            // the class: the record is built from the same values, the type restates them.
        });
    }
}

/**
 * Types a notification so that its capture and its treatment agree, inside a
 * description (the record of notifications cannot infer each one alone).
 */
function notification(description) {
    return description;
}
/** Same as `notification`, for an operation and its result. */
function operation(description) {
    return description;
}

const registry = new WeakMap();
/**
 * Reserves the claims of a root on a host, all or none.
 *
 * @returns the release of these claims, to call when the root stops.
 * @throws BonsaiError `HOST_ALREADY_CLAIMED` — a category of one instance per
 *   host is already active in another root; `OVERLAPPING_PERIMETERS` — a
 *   perimeter extends one of another root.
 * @internal
 */
function claimHost(host, owner, claims) {
    const existing = (registry.get(host) ?? []).filter((claim) => claim.owner !== owner);
    for (const claim of claims) {
        for (const other of existing) {
            if (other.category !== claim.category)
                continue;
            if (claim.perHost) {
                throw new BonsaiError("HOST_ALREADY_CLAIMED", `the adapter of the category "${claim.category}" is already active in another root of this host: ` +
                    `one instance per host (B.2)`);
            }
            if (claim.perimeter !== null && other.perimeter !== null &&
                (other.perimeter.startsWith(claim.perimeter) || claim.perimeter.startsWith(other.perimeter))) {
                throw new BonsaiError("OVERLAPPING_PERIMETERS", `the perimeter "${claim.perimeter}" (${claim.namespace}) overlaps "${other.perimeter}" (${other.namespace}), ` +
                    `declared by another root of this host: no prefix may extend another (B.3)`);
            }
        }
    }
    registry.set(host, [
        ...(registry.get(host) ?? []),
        ...claims.map((claim) => ({ ...claim, owner }))
    ]);
    return () => {
        const remaining = registry.get(host).filter((claim) => claim.owner !== owner);
        registry.set(host, remaining);
    };
}

/**
 * ConnectivityAdapter — the network connection as the host reports it (sheet
 * `docs/adaptateurs/connectivite.md`, ADR-38). An adapter of the domain, one per root.
 *
 * No operation of the model takes the host online or offline: by the closed
 * world (C.4), each `online` / `offline` notification is an independent fact,
 * which a Feature may treat as such.
 */
class ConnectivityAdapter extends Adapter {
    get dependencies() {
        return {};
    }
    describe(host) {
        const { navigator } = host.window;
        const change = (online) => notification({
            target: "window",
            type: online ? "online" : "offline",
            origin: "closed-world",
            capture: () => online,
            react: (now, reaction, classification) => {
                reaction.observe(Object.freeze({ online: now, sequence: reaction.observation.sequence + 1 }));
                reaction.emit(now ? "online" : "offline", { classification });
            }
        });
        return {
            read: () => Object.freeze({ online: typeof navigator.onLine === "boolean" ? navigator.onLine : null }),
            initial: (reading) => Object.freeze({ ...reading, sequence: 0 }),
            refresh: {
                react: (reading, reaction) => reaction.observe(Object.freeze({ ...reaction.observation, ...reading })),
                refreshed: (reading) => reading
            },
            events: { online: true, offline: true },
            notifications: { online: change(true), offline: change(false) },
            operations: {},
            queries: { online: (observation) => observation.online }
        };
    }
}
ConnectivityAdapter.category = "connectivity";
ConnectivityAdapter.part = "domain";
ConnectivityAdapter.channel = Object.freeze({
    namespace: "connectivity",
    part: "domain"
});
builtin(ConnectivityAdapter);

/**
 * The `listen` and `started` of a description, from declared projections.
 *
 * @throws BonsaiError `UNDECLARED_DEPENDENCY` — an Event projected from a
 *   Channel not listened to (D16).
 * @internal
 */
function projectionTreatments(adapter, projections, projectorOf) {
    const { dependencies, on, started } = projections;
    const listened = new Set((dependencies.listens ?? []).map((token) => token.namespace));
    const listen = {};
    for (const [namespace, events] of Object.entries(on)) {
        if (!listened.has(namespace)) {
            throw new BonsaiError("UNDECLARED_DEPENDENCY", `${adapter} projects Events of "${namespace}" without listening to it (D16)`, {
                component: adapter,
                suggestion: `Add the token of "${namespace}" to projections.dependencies.listens.`
            });
        }
        const treatments = {};
        for (const [event, project] of Object.entries(events)) {
            const treatment = project;
            treatments[event] = (payload, reaction) => treatment(payload, projectorOf(reaction));
        }
        listen[namespace] = treatments;
    }
    return {
        listen,
        ...(started === undefined
            ? {}
            : { started: (reaction) => started(projectorOf(reaction)) })
    };
}

const MODIFIERS = new Set(["mod", "ctrl", "meta", "alt", "shift"]);
/** Single characters compare without case: `K` and `k` are the same key. */
const keyOf = (key) => key.length === 1 ? key.toLowerCase() : key;
/**
 * Parses the declared shortcuts. `Mod` becomes Cmd on macOS, Ctrl elsewhere.
 *
 * @throws BonsaiError `INVALID_SHORTCUT` — no key, an unknown modifier, or two
 *   names for the same keys.
 */
function parseShortcuts(declared, mac) {
    const shortcuts = [];
    const seen = new Map();
    for (const [name, declaration] of Object.entries(declared)) {
        const { keys, cancelDefault = false } = typeof declaration === "string"
            ? { keys: declaration }
            : declaration;
        const parts = keys.split("+").map((part) => part.trim());
        const key = parts.pop(); // a split always gives at least one part
        const modifiers = parts.map((part) => part.toLowerCase());
        const unknown = modifiers.find((modifier) => !MODIFIERS.has(modifier));
        if (key === "" || unknown !== undefined) {
            throw new BonsaiError("INVALID_SHORTCUT", `The shortcut "${name}" ("${keys}") is invalid: ` +
                (key === ""
                    ? "it has no key"
                    : `"${unknown}" is not a modifier (Mod, Ctrl, Meta, Alt, Shift)`));
        }
        const shortcut = Object.freeze({
            name,
            key: keyOf(key),
            ctrl: modifiers.includes("ctrl") || (modifiers.includes("mod") && !mac),
            meta: modifiers.includes("meta") || (modifiers.includes("mod") && mac),
            alt: modifiers.includes("alt"),
            shift: modifiers.includes("shift"),
            cancelDefault
        });
        const signature = JSON.stringify([
            shortcut.key,
            shortcut.ctrl,
            shortcut.meta,
            shortcut.alt,
            shortcut.shift
        ]);
        const other = seen.get(signature);
        if (other !== undefined) {
            throw new BonsaiError("INVALID_SHORTCUT", `The shortcuts "${other}" and "${name}" declare the same keys ("${keys}")`);
        }
        seen.set(signature, name);
        shortcuts.push(shortcut);
    }
    return Object.freeze(shortcuts);
}
/** The declared shortcut a key press is, if any. */
function matchShortcut(shortcuts, event) {
    const press = event;
    if (typeof press.key !== "string")
        return undefined;
    const key = keyOf(press.key);
    return shortcuts.find((shortcut) => shortcut.key === key &&
        shortcut.ctrl === press.ctrlKey &&
        shortcut.meta === press.metaKey &&
        shortcut.alt === press.altKey &&
        shortcut.shift === press.shiftKey);
}

const frozenRecord = (entries) => Object.freeze(Object.fromEntries(entries));
/** A name of meta or attribute: refused empty, so that nothing is written by mistake. */
const named = (payload) => {
    if (typeof payload.name !== "string" || payload.name.trim() === "") {
        throw new Error("a metadata or an attribute of the document needs a name");
    }
    return payload;
};
/**
 * DocumentAdapter — the adapter of the document outside the body (sheet
 * `docs/adaptateurs/document.md`, ADR-37): title, metadata of the head, attributes of the root
 * element (`lang`, `dir`…), and the global shortcuts of D10.
 *
 * An adapter of the user interface, one per host (B.2): only components of
 * the user interface address it or receive its Events (A4.b). It receives the
 * Events of the domain to project them (A4.d): a subclass declares them by
 * the extension point `projections`.
 *
 *   - Commands `document:setTitle|setMeta|setRootAttribute|refresh`, engaged after validation.
 *   - Queries `document:title|meta|rootAttribute`, on the integrated observation only.
 *   - Events `document:shortcut|projectionResult|refreshed|failed`.
 *
 * A declared shortcut pressed anywhere in the document is admitted here as an
 * independent fact; any other key press stays a fact of the part where it
 * occurs. Fullscreen is out of strate 3b (ADR-37).
 */
class DocumentAdapter extends Adapter {
    /** Derived from the projections: a subclass declares them there, never here (B.4). */
    get dependencies() {
        return this.projections.dependencies;
    }
    /**
     * The only extension point (A4.d, B.5): the Events of the domain the
     * document projects, with the Channels they need. None by default.
     *
     * ```ts
     * class ShopDocument extends DocumentAdapter {
     *   protected override get projections() {
     *     return documentProjections({
     *       dependencies: { listens: [CartFeature.channel], queries: [CartFeature.channel] },
     *       on: {
     *         cart: {
     *           itemAdded: (_item, document) =>
     *             document.setTitle(`(${document.query(CartFeature.channel, "count", null)}) Mon panier`)
     *         }
     *       }
     *     });
     *   }
     * }
     * ```
     */
    get projections() {
        return { dependencies: {}, on: {} };
    }
    describe(host) {
        const { window, document } = host;
        const shortcuts = parseShortcuts(host.params.shortcuts ?? {}, /Mac|iPhone|iPad/.test(window.navigator.platform));
        const read = () => Object.freeze({
            title: document.title,
            metas: frozenRecord(Array.from(document.head.querySelectorAll("meta[name]")).map((meta) => [meta.name, meta.content])),
            rootAttributes: frozenRecord(Array.from(document.documentElement.attributes).map((attribute) => [attribute.name, attribute.value]))
        });
        const projected = (reaction, operation, name, value, observation) => {
            reaction.observe(observation);
            reaction.emit("projectionResult", { operation, name, value });
        };
        const withEntry = (record, name, value) => {
            const next = { ...record };
            if (value === null)
                delete next[name];
            else
                next[name] = value;
            return Object.freeze(next);
        };
        // The projections declared by the application, as treatments of the Events listened to.
        const projections = this.projections;
        const relays = projections.shortcuts ?? {};
        for (const name of Object.keys(relays)) {
            if (!shortcuts.some((shortcut) => shortcut.name === name)) {
                throw new BonsaiError("UNDECLARED_SHORTCUT", `${this.constructor.name} relays the shortcut "${name}", which its parameters do not declare`);
            }
        }
        const projectorOf = (reaction) => ({
            get observation() {
                return reaction.observation;
            },
            setTitle: (title) => reaction.perform("setTitle", { title }),
            setMeta: (name, content) => reaction.perform("setMeta", { name, content }),
            setRootAttribute: (name, value) => reaction.perform("setRootAttribute", { name, value }),
            query: reaction.query
        });
        const { listen, started } = projectionTreatments(this.constructor.name, projections, projectorOf);
        return {
            read,
            initial: (reading) => Object.freeze({ ...reading, shortcut: null }),
            ...(started === undefined ? {} : { started }),
            refresh: {
                react: (reading, reaction) => reaction.observe(Object.freeze({ ...reaction.observation, ...reading })),
                refreshed: (reading) => reading
            },
            events: { shortcut: true, projectionResult: true },
            notifications: {
                // A declared shortcut: no operation produces it, so it is an independent fact (C.4, D10).
                keydown: notification({
                    target: "document",
                    type: "keydown",
                    origin: "closed-world",
                    admits: (event) => matchShortcut(shortcuts, event) !== undefined,
                    capture: (event) => {
                        const shortcut = matchShortcut(shortcuts, event);
                        if (shortcut.cancelDefault)
                            event.preventDefault(); // declared, as for a View (D20)
                        return shortcut.name;
                    },
                    react: (name, reaction, classification) => {
                        const sequence = (reaction.observation.shortcut?.sequence ?? 0) + 1;
                        reaction.observe(Object.freeze({
                            ...reaction.observation,
                            shortcut: Object.freeze({ name, sequence })
                        }));
                        reaction.emit("shortcut", { name, sequence, classification });
                        // Relayed to the domain only if the press grants the right to command (D10, D18).
                        const relay = relays[name];
                        if (relay !== undefined && reaction.mayCommand()) {
                            relay({ ...projectorOf(reaction), trigger: reaction.trigger });
                        }
                    }
                })
            },
            operations: {
                setTitle: operation({
                    prepare: ({ title }) => ({ title: String(title) }),
                    effect: ({ title }) => {
                        document.title = title;
                        return document.title;
                    },
                    react: (title, reaction) => projected(reaction, "setTitle", null, title, Object.freeze({ ...reaction.observation, title }))
                }),
                setMeta: operation({
                    prepare: named,
                    effect: ({ name, content }) => {
                        let meta = Array.from(document.head.querySelectorAll("meta[name]"))
                            .find((candidate) => candidate.name === name);
                        if (content === null) {
                            meta?.remove();
                        }
                        else {
                            if (meta === undefined) {
                                meta = document.createElement("meta");
                                meta.name = name;
                                document.head.append(meta);
                            }
                            meta.content = content;
                        }
                        return { name, content };
                    },
                    react: ({ name, content }, reaction) => projected(reaction, "setMeta", name, content, Object.freeze({
                        ...reaction.observation,
                        metas: withEntry(reaction.observation.metas, name, content)
                    }))
                }),
                setRootAttribute: operation({
                    prepare: named,
                    effect: ({ name, value }) => {
                        if (value === null)
                            document.documentElement.removeAttribute(name);
                        else
                            document.documentElement.setAttribute(name, value);
                        return { name, value };
                    },
                    react: ({ name, value }, reaction) => projected(reaction, "setRootAttribute", name, value, Object.freeze({
                        ...reaction.observation,
                        rootAttributes: withEntry(reaction.observation.rootAttributes, name, value)
                    }))
                })
            },
            queries: {
                title: (observation) => observation.title,
                meta: (observation, { name }) => observation.metas[name] ?? null,
                rootAttribute: (observation, { name }) => observation.rootAttributes[name] ?? null
            },
            listen
        };
    }
}
DocumentAdapter.category = "document";
DocumentAdapter.part = "interface";
DocumentAdapter.perHost = true;
DocumentAdapter.channel = Object
    .freeze({
    namespace: "document",
    part: "interface"
});
/** Declares the projections of a document, with their types inferred (ADR-37). */
function documentProjections(projections) {
    return projections;
}
builtin(DocumentAdapter);

/**
 * EnvironmentAdapter — languages, time zone and regional format of the user
 * (sheet `docs/adaptateurs/environnement.md`, ADR-38). An adapter of the domain, one per root.
 *
 * No operation of the model changes them: by the closed world (C.4), a
 * `languagechange` notification is an independent fact. Its only extension
 * point normalizes the language tags (rubric 19).
 */
class EnvironmentAdapter extends Adapter {
    get dependencies() {
        return {};
    }
    /**
     * Extension point: a language tag of the host, normalized — `null` drops it.
     * By default, the canonical form of BCP 47 (`en-us` → `en-US`); an invalid
     * tag is dropped.
     */
    normalizeLanguage(tag) {
        try {
            return Intl.getCanonicalLocales(tag)[0]; // one valid tag gives one canonical tag
        }
        catch {
            return null;
        }
    }
    describe(host) {
        const { navigator } = host.window;
        const languages = () => {
            const declared = navigator.languages.length > 0 ? navigator.languages : [navigator.language];
            const normalized = [];
            for (const tag of declared) {
                const language = this.normalizeLanguage(tag);
                if (language !== null && !normalized.includes(language))
                    normalized.push(language);
            }
            return Object.freeze(normalized);
        };
        const read = () => {
            const options = Intl.DateTimeFormat().resolvedOptions();
            return Object.freeze({
                languages: languages(),
                timeZone: options.timeZone ?? null,
                locale: options.locale ?? null
            });
        };
        return {
            read,
            initial: (reading) => reading,
            refresh: {
                react: (reading, reaction) => reaction.observe(reading),
                refreshed: (reading) => reading
            },
            events: { languagesChanged: true },
            notifications: {
                languagechange: notification({
                    target: "window",
                    type: "languagechange",
                    origin: "closed-world",
                    capture: languages,
                    react: (now, reaction, classification) => {
                        reaction.observe(Object.freeze({ ...reaction.observation, languages: now }));
                        reaction.emit("languagesChanged", { languages: now, classification });
                    }
                })
            },
            operations: {},
            queries: {
                languages: (observation) => observation.languages,
                timeZone: (observation) => observation.timeZone,
                locale: (observation) => observation.locale
            }
        };
    }
}
EnvironmentAdapter.category = "environment";
EnvironmentAdapter.part = "domain";
EnvironmentAdapter.channel = Object.freeze({
    namespace: "environment",
    part: "domain"
});
builtin(EnvironmentAdapter);

const historyDependencies = {
    listens: [RouterFeature.channel],
    triggers: [RouterFeature.channel]
};
/** The next observation: a new location reached by `mode`. */
const advance = (previous, location, mode) => Object.freeze({ location, mode, sequence: previous.sequence + 1 });
/**
 * HistoryAdapter — the adapter of the address and of the session history
 * (theory annex A.4, B.3; sheet `docs/adaptateurs/historique.md`; ADR-36).
 *
 * A built-in component of the user interface, child of the root, namespace
 * `history`. It is the only component that reads or writes the address. The
 * application reaches it in three ways:
 *
 *   - Commands `history:push|replace|back|forward|refresh`, addressed by
 *     components of the user interface only (A4.b, enforced by the kernel);
 *   - Query `history:location`: the observation integrated at initialisation
 *     or by an admission, never a fresh read of the host (C.5);
 *   - Events `history:navigated|requestResult|refreshed|failed`.
 *
 * It also projects the domain: on `router:routeChanged` it writes the entry
 * the mode asks for, unless the projection is already satisfied (B.5).
 *
 * Closed world (C.4): `back` and `forward` declare that they produce
 * `popstate`, so the base qualifies each `popstate` — independent when no
 * traversal is engaged (it grants the right to command, D18, and is relayed to
 * the router as `router:navigate { mode: "pop" }`), the result of the single
 * engaged traversal (a continuation, which keeps the right of the reaction
 * that requested it), or of unknown antecedent when several are engaged (no
 * right, no relay).
 *
 * The only extension point (B.4): `normalize`, a pure function on a location
 * already detached from the host.
 *
 * Known limits: `popstate` is the only notification listened to (`hashchange`
 * follows it for a change of fragment); a traversal is closed by the host
 * notification or after `traversalTimeoutMs` (open point of the sheet, rubric 30).
 */
class HistoryAdapter extends Adapter {
    get dependencies() {
        return historyDependencies;
    }
    /**
     * The only extension point: puts a location, already detached from the
     * host, in the form the application wants (B.4). Applied to every location
     * observed or written; it must be a pure function of its argument.
     */
    normalize(location) {
        return location;
    }
    describe(host) {
        const { window } = host;
        const within = host.params.traversalTimeoutMs ?? 2000;
        const canonical = (location) => this.normalize(canonicalLocation(location));
        const readHost = () => canonical(window.location.pathname + window.location.search + window.location.hash);
        const write = (method) => operation({
            prepare: ({ location }) => ({ location: canonical(location) }),
            effect: ({ location }) => {
                window.history[method](null, "", location);
                return readHost();
            },
            react: (location, reaction) => {
                const mode = method === "pushState" ? "push" : "replace";
                reaction.observe(advance(reaction.observation, location, mode));
                reaction.emit("requestResult", { operation: mode, location });
            }
        });
        const traverse = (direction) => operation({
            effect: () => window.history[direction](),
            produces: {
                notification: "popstate",
                within,
                unnotified: "no traversal was notified by the host"
            }
        });
        return {
            read: readHost,
            initial: (location) => Object.freeze({ location, mode: "initial", sequence: 1 }),
            // The address found at startup enters the model as an independent fact (A5.c).
            started: (reaction) => {
                const { location } = reaction.observation;
                reaction.emit("navigated", { location, mode: "initial", classification: "independent" });
                reaction.trigger(RouterFeature.channel, "navigate", { location, mode: "replace" });
            },
            refresh: {
                react: (location, reaction) => {
                    reaction.observe(advance(reaction.observation, location, reaction.observation.mode));
                    reaction.emit("requestResult", { operation: "refresh", location });
                },
                refreshed: (location) => ({ location })
            },
            events: { navigated: true, requestResult: true },
            notifications: {
                popstate: notification({
                    target: "window",
                    type: "popstate",
                    origin: "closed-world",
                    capture: () => readHost(),
                    react: (location, reaction, classification) => {
                        reaction.observe(advance(reaction.observation, location, "pop"));
                        reaction.emit("navigated", { location, mode: "pop", classification });
                        // Relayed to the domain only if the right to command exists (D18, C.4).
                        if (reaction.mayCommand()) {
                            reaction.trigger(RouterFeature.channel, "navigate", { location, mode: "pop" });
                        }
                    }
                })
            },
            operations: {
                push: write("pushState"),
                replace: write("replaceState"),
                back: traverse("back"),
                forward: traverse("forward")
            },
            queries: { location: (observation) => observation },
            // Projection of the domain onto the address (A4.d, B.5). An Event grants no right to command (D18).
            listen: {
                router: {
                    routeChanged: ({ route, mode }, reaction) => {
                        const desired = canonical(serializeRoute(route));
                        if (mode === "push") {
                            reaction.perform("push", { location: desired }); // a new entry may be the requested effect
                        }
                        else if (desired !== reaction.observation.location) {
                            reaction.perform("replace", { location: desired }); // replace, or a redirection after a traversal
                        }
                    }
                }
            }
        };
    }
}
HistoryAdapter.category = "history";
HistoryAdapter.part = "interface";
HistoryAdapter.perHost = true;
HistoryAdapter.channel = Object
    .freeze({
    namespace: "history",
    part: "interface"
});
builtin(HistoryAdapter);

/** Exit guard of the host: asks the browser to confirm leaving the page. */
const confirmExit = (event) => {
    event.preventDefault();
    event.returnValue = "";
};
/**
 * LifecycleAdapter — the adapter of the life of the page (sheet
 * `docs/adaptateurs/cycle-de-vie.md`, ADR-37): visibility, focus of the window, freezing, restoration from
 * the back-forward cache, closing, and the exit guard.
 *
 * An adapter of the domain, one per root. Its signals are always of unknown
 * antecedent (C.4): nothing tells whether the user, the system or a script
 * hid the page. They are integrated, then announced; they grant no right to
 * command (D18), and a Feature reacts to them by its own Events.
 *
 *   - Commands `lifecycle:guardExit|releaseExit|refresh`, engaged after validation.
 *   - Queries `lifecycle:visibility|hasFocus`, on the integrated observation only.
 *   - Events `lifecycle:hidden|visible|focused|blurred|frozen|resumed|restored|closing`,
 *     `guardResult`, `refreshed`, `failed`.
 *
 * Known limits (sheet, rubric 30): a closing may end the page before any final
 * delivery; the guard must be set beforehand, and `closing` guarantees neither
 * a veto nor a last save. The focus of an element outside a View is not the
 * focus of the window (18.30).
 */
class LifecycleAdapter extends Adapter {
    get dependencies() {
        return {};
    }
    describe(host) {
        const { window, document } = host;
        const read = () => Object.freeze({
            visibility: document.visibilityState === "hidden" ? "hidden" : "visible",
            hasFocus: document.hasFocus()
        });
        /** A signal of the host: integrated with what it changes, then announced. */
        const signal = (target, type, named, admits) => notification({
            target,
            type,
            origin: "unknown",
            ...(admits === undefined ? {} : { admits }),
            capture: named,
            react: (name, reaction, classification) => {
                const previous = reaction.observation;
                reaction.observe(Object.freeze({
                    ...previous,
                    ...(name === "hidden" || name === "visible" ? { visibility: name } : {}),
                    ...(name === "focused" || name === "blurred" ? { hasFocus: name === "focused" } : {}),
                    ...(name === "frozen" || name === "resumed" ? { frozen: name === "frozen" } : {}),
                    lastSignal: name,
                    sequence: previous.sequence + 1
                }));
                reaction.emit(name, { classification });
            }
        });
        // The focus events of elements do not bubble: only those of the window itself.
        const ofWindow = (event) => event.target === window;
        const guard = (exitGuarded) => (_result, reaction) => {
            reaction.observe(Object.freeze({ ...reaction.observation, exitGuarded }));
            reaction.emit("guardResult", { exitGuarded });
        };
        return {
            read,
            initial: (reading) => Object.freeze({
                ...reading,
                frozen: false,
                exitGuarded: false,
                lastSignal: null,
                sequence: 0
            }),
            refresh: {
                react: (reading, reaction) => reaction.observe(Object.freeze({ ...reaction.observation, ...reading })),
                refreshed: (reading) => reading
            },
            events: {
                hidden: true,
                visible: true,
                focused: true,
                blurred: true,
                frozen: true,
                resumed: true,
                restored: true,
                closing: true,
                guardResult: true
            },
            notifications: {
                visibilitychange: signal("document", "visibilitychange", () => document.visibilityState === "hidden" ? "hidden" : "visible"),
                focus: signal("window", "focus", () => "focused", ofWindow),
                blur: signal("window", "blur", () => "blurred", ofWindow),
                freeze: signal("document", "freeze", () => "frozen"),
                resume: signal("document", "resume", () => "resumed"),
                // Only a page shown again from the back-forward cache is restored.
                pageshow: signal("window", "pageshow", () => "restored", (event) => event.persisted),
                pagehide: signal("window", "pagehide", () => "closing")
            },
            operations: {
                guardExit: operation({
                    effect: (_payload, holds) => {
                        window.addEventListener("beforeunload", confirmExit);
                        holds.hold("exitGuard", () => window.removeEventListener("beforeunload", confirmExit));
                        return null;
                    },
                    react: guard(true)
                }),
                releaseExit: operation({
                    effect: (_payload, holds) => {
                        holds.release("exitGuard");
                        return null;
                    },
                    react: guard(false)
                })
            },
            queries: {
                visibility: (observation) => observation.visibility,
                hasFocus: (observation) => observation.hasFocus
            }
        };
    }
}
LifecycleAdapter.category = "lifecycle";
LifecycleAdapter.part = "domain";
LifecycleAdapter.channel = Object
    .freeze({
    namespace: "lifecycle",
    part: "domain"
});
builtin(LifecycleAdapter);

const finite = (value, fallback) => typeof value === "number" && Number.isFinite(value) ? value : fallback;
/**
 * ScrollAdapter — the scrolling of the window and its restoration (sheet
 * `docs/adaptateurs/defilement.md`, ADR-38).
 *
 * An adapter of the user interface, one per host (B.2): the scrolling of a
 * container inside a part belongs to its View (D10). A `scroll` of the host
 * carries no identifier of operation: it is of unknown antecedent, even right
 * after a `scroll:to`, and it is coalesced to one per frame (D19).
 *
 * Its extension point is `projections`, as for the document (ADR-37):
 *
 * ```ts
 * class ShopScroll extends ScrollAdapter {
 *   protected override get projections() {
 *     return scrollProjections({
 *       dependencies: { listens: [RouterFeature.channel] },
 *       on: { router: { routeChanged: ({ mode }, scroll) => mode === "push" && scroll.toTop() } }
 *     });
 *   }
 * }
 * ```
 *
 * The restoration on a traversal of the history stays the browser's
 * (`scroll:restore` sets its mode); remembering a position by entry of the
 * history is out of strate 3c (ADR-38).
 */
class ScrollAdapter extends Adapter {
    /** Derived from the projections: a subclass declares them there, never here (B.4). */
    get dependencies() {
        return this.projections.dependencies;
    }
    /** The only extension point (A4.d, ADR-38): the Events of the domain the scrolling projects. */
    get projections() {
        return { dependencies: {}, on: {} };
    }
    describe(host) {
        const { window } = host;
        const position = () => Object.freeze({ x: window.scrollX, y: window.scrollY });
        const restoration = () => {
            const mode = window.history?.scrollRestoration;
            return mode === "auto" || mode === "manual" ? mode : null;
        };
        const read = () => Object.freeze({ ...position(), restoration: restoration() });
        const scrollTo = (requested, behavior, operationName) => {
            window.scrollTo({ left: requested.x, top: requested.y, behavior });
            return { operation: operationName, requested, observed: position() };
        };
        const requested = (reaction, result) => {
            reaction.observe(Object.freeze({ ...reaction.observation, ...result.observed }));
            reaction.emit("requestResult", result);
        };
        const projectorOf = (reaction) => ({
            get observation() {
                return reaction.observation;
            },
            to: (target, behavior) => reaction.perform("to", { ...target, ...(behavior === undefined ? {} : { behavior }) }),
            toTop: () => reaction.perform("toTop", null),
            query: reaction.query
        });
        const { listen, started } = projectionTreatments(this.constructor.name, this.projections, projectorOf);
        return {
            read,
            initial: (reading) => reading,
            ...(started === undefined ? {} : { started }),
            refresh: {
                react: (reading, reaction) => reaction.observe(reading),
                refreshed: (reading) => reading
            },
            events: { scrolled: true, requestResult: true },
            notifications: {
                scroll: notification({
                    target: "window",
                    type: "scroll",
                    origin: "unknown",
                    coalesce: "frame",
                    capture: position,
                    react: (now, reaction, classification, coalesced) => {
                        reaction.observe(Object.freeze({ ...reaction.observation, ...now }));
                        reaction.emit("scrolled", { ...now, coalesced, classification });
                    }
                })
            },
            operations: {
                to: operation({
                    // An absent coordinate keeps the observed one; a non-finite one is refused here (G7).
                    prepare: (payload) => {
                        for (const axis of ["x", "y"]) {
                            if (payload[axis] !== undefined && !Number.isFinite(payload[axis])) {
                                throw new Error(`the ${axis} of a scrolling must be a finite number`);
                            }
                        }
                        return payload;
                    },
                    effect: ({ x, y, behavior = "auto" }) => {
                        const current = position();
                        return scrollTo({ x: finite(x, current.x), y: finite(y, current.y) }, behavior, "to");
                    },
                    react: (result, reaction) => requested(reaction, result)
                }),
                toTop: operation({
                    effect: () => scrollTo({ x: 0, y: 0 }, "auto", "toTop"),
                    react: (result, reaction) => requested(reaction, result)
                }),
                restore: operation({
                    prepare: (payload) => {
                        if (payload.restoration !== "auto" && payload.restoration !== "manual") {
                            throw new Error(`the restoration of the scrolling is "auto" or "manual"`);
                        }
                        return payload;
                    },
                    effect: ({ restoration: mode }) => {
                        window.history.scrollRestoration = mode;
                        return mode;
                    },
                    react: (mode, reaction) => {
                        reaction.observe(Object.freeze({ ...reaction.observation, restoration: mode }));
                        reaction.emit("requestResult", { operation: "restore", restoration: mode });
                    }
                })
            },
            queries: {
                position: ({ x, y }) => Object.freeze({ x, y }),
                restoration: (observation) => observation.restoration
            },
            listen
        };
    }
}
ScrollAdapter.category = "scroll";
ScrollAdapter.part = "interface";
ScrollAdapter.perHost = true;
ScrollAdapter.channel = Object
    .freeze({
    namespace: "scroll",
    part: "interface"
});
/** Declares the projections of the scrolling, with their types inferred (ADR-38). */
function scrollProjections(projections) {
    return projections;
}
builtin(ScrollAdapter);

/** What is known of a raw value of the host. */
const parse = (raw) => {
    try {
        return Object.freeze({ state: "present", value: JSON.parse(raw) });
    }
    catch {
        return Object.freeze({ state: "unavailable", reason: "the stored value is not JSON" });
    }
};
/** The observation with some entries replaced or removed (`undefined`). */
const withEntries = (observation, changes) => {
    const entries = { ...observation.entries };
    for (const [key, state] of Object.entries(changes)) {
        if (state === undefined)
            delete entries[key];
        else
            entries[key] = state;
    }
    return Object.freeze({ entries: Object.freeze(entries), unavailable: observation.unavailable });
};
/**
 * StorageAdapter — the common base of the local and session storage adapters
 * (sheets `docs/adaptateurs/stockage-local.md` and `docs/adaptateurs/stockage-session.md`, ADR-37).
 *
 * An adapter of the domain with several instances, one per key prefix, whose
 * perimeters never extend one another (B.3). It exchanges JSON values: it
 * serializes on writing, parses on reading, and keeps what it knows of each
 * entry — present, known to be absent, or unavailable.
 *
 *   - Commands `<ns>:set|remove|clear|refresh`, engaged after validation (C.3).
 *   - Queries `<ns>:get|keys`, on the integrated observation only (C.5).
 *   - Events `<ns>:changed|changedElsewhere|refreshed|failed`.
 *
 * A change made by another document reaches it as a `storage` notification of
 * unknown antecedent: it is integrated and announced, and grants no right to
 * command (D18). The source is fixed by the class (`area`), never by the
 * application (B.4).
 *
 * Known limits: a `clear` interrupted by the host has removed some entries and
 * is announced by `failed`, the observation unchanged (a `refresh` reads the
 * host again); `get` returns the union of the value types of the entries.
 */
class StorageAdapter extends ScopedAdapter {
    /** The perimeter of an instance is its key prefix (B.3). */
    static perimeter(params) {
        return params.prefix;
    }
    /**
     * Types the entries of the instances declared next (ADR-37):
     * `LocalStorageAdapter.entries<TCartEntries>().scope("cartStorage", { prefix: "cart:" })`.
     * Types only: nothing is checked at runtime.
     */
    static entries() {
        // eslint-disable-next-line @typescript-eslint/no-this-alias
        const category = this;
        return Object.freeze({
            scope: (namespace, params) => category.scope.call(category, namespace, params
            // The scope of the erased base is retyped with the entries of this category.
            )
        });
    }
    get dependencies() {
        return {};
    }
    describe(host) {
        const { window } = host;
        const { prefix } = host.params;
        const area = this.constructor.area;
        const storage = () => window[area];
        const ownKeys = () => {
            const keys = [];
            const source = storage();
            for (let index = 0; index < source.length; index++) {
                const key = source.key(index);
                if (key !== null && key.startsWith(prefix))
                    keys.push(key);
            }
            return keys;
        };
        const read = () => {
            try {
                const entries = {};
                for (const key of ownKeys()) {
                    // Listed just above, in the same synchronous read: the entry is present.
                    entries[key.slice(prefix.length)] = parse(storage().getItem(key));
                }
                return Object.freeze({ entries: Object.freeze(entries), unavailable: null });
            }
            catch (error) {
                return Object.freeze({ entries: Object.freeze({}), unavailable: reasonOf(error) });
            }
        };
        const announce = (reaction, operation, keys) => reaction.emit("changed", { operation, keys: Object.freeze(keys) });
        return {
            read,
            initial: (observation) => observation,
            refresh: {
                react: (observation, reaction) => reaction.observe(observation),
                refreshed: (observation) => ({ count: Object.keys(observation.entries).length })
            },
            events: { changed: true, changedElsewhere: true },
            notifications: {
                // Only another document changes a storage behind this one: never correlatable (C.4).
                storage: notification({
                    target: "window",
                    type: "storage",
                    origin: "unknown",
                    admits: (event) => {
                        const { key, storageArea } = event;
                        try {
                            return storageArea === storage() && (key === null || key.startsWith(prefix));
                        }
                        catch {
                            return false;
                        }
                    },
                    capture: (event) => {
                        const { key, newValue } = event;
                        return { key: key === null ? null : key.slice(prefix.length), raw: newValue };
                    },
                    react: ({ key, raw }, reaction, classification) => {
                        const previous = reaction.observation;
                        // A key of null: the whole storage was cleared elsewhere.
                        const keys = key === null ? Object.keys(previous.entries) : [key];
                        const changes = {};
                        for (const own of keys) {
                            changes[own] = key === null || raw === null
                                ? undefined
                                : parse(raw);
                        }
                        reaction.observe(withEntries(previous, changes));
                        reaction.emit("changedElsewhere", { keys: Object.freeze(keys), classification });
                    }
                })
            },
            operations: {
                set: operation({
                    prepare: ({ key, value }) => {
                        if (typeof key !== "string" || key === "") {
                            throw new Error("a storage entry needs a key");
                        }
                        const json = JSON.stringify(value);
                        if (json === undefined)
                            throw new Error(`the value of "${key}" is not JSON`);
                        return { key, value: JSON.parse(json) };
                    },
                    effect: ({ key, value }) => {
                        storage().setItem(prefix + key, JSON.stringify(value));
                        return { key, value };
                    },
                    react: ({ key, value }, reaction) => {
                        reaction.observe(withEntries(reaction.observation, {
                            [key]: Object.freeze({ state: "present", value })
                        }));
                        announce(reaction, "set", [key]);
                    }
                }),
                remove: operation({
                    prepare: ({ key }) => {
                        if (typeof key !== "string" || key === "") {
                            throw new Error("a storage entry needs a key");
                        }
                        return { key };
                    },
                    effect: ({ key }) => {
                        storage().removeItem(prefix + key);
                        return key;
                    },
                    react: (key, reaction) => {
                        reaction.observe(withEntries(reaction.observation, { [key]: undefined }));
                        announce(reaction, "remove", [key]);
                    }
                }),
                clear: operation({
                    effect: () => {
                        const removed = ownKeys();
                        for (const key of removed)
                            storage().removeItem(key);
                        return removed.map((key) => key.slice(prefix.length));
                    },
                    react: (keys, reaction) => {
                        reaction.observe(Object.freeze({
                            entries: Object.freeze({}),
                            unavailable: reaction.observation.unavailable
                        }));
                        announce(reaction, "clear", keys);
                    }
                })
            },
            queries: {
                get: (observation, { key }) => {
                    if (observation.unavailable !== null) {
                        return { state: "unavailable", reason: observation.unavailable };
                    }
                    return observation.entries[key] ?? { state: "absent" };
                },
                keys: (observation) => Object.freeze(Object.keys(observation.entries).sort())
            }
        };
    }
}
StorageAdapter.part = "domain";

/**
 * LocalStorageAdapter — the local storage of the host, one instance per key
 * prefix (sheet `docs/adaptateurs/stockage-local.md`, ADR-37). Shared by the documents of the
 * same origin, kept after the window is closed.
 *
 * ```ts
 * export const cartStorage = LocalStorageAdapter.entries<TCartEntries>()
 *   .scope("cartStorage", { prefix: "cart:" });
 * ```
 */
class LocalStorageAdapter extends StorageAdapter {
}
LocalStorageAdapter.category = "localStorage";
LocalStorageAdapter.area = "localStorage";
/**
 * SessionStorageAdapter — the session storage of the host, one instance per
 * key prefix (sheet `docs/adaptateurs/stockage-session.md`, ADR-37). Kept for the session of
 * the window only.
 */
class SessionStorageAdapter extends StorageAdapter {
}
SessionStorageAdapter.category = "sessionStorage";
SessionStorageAdapter.area = "sessionStorage";
builtin(LocalStorageAdapter);
builtin(SessionStorageAdapter);

const PREFERENCES = {
    dark: "(prefers-color-scheme: dark)",
    reducedMotion: "(prefers-reduced-motion: reduce)"
};
/**
 * The breakpoints, ordered by minimal width.
 *
 * @throws BonsaiError `INVALID_BREAKPOINTS` — a width that is not a finite
 *   number at least 0, or two breakpoints at the same width.
 */
const orderBreakpoints = (declared) => {
    const ordered = Object.entries(declared).sort(([, a], [, b]) => a - b);
    for (const [index, [name, width]] of ordered.entries()) {
        if (!Number.isFinite(width) || width < 0) {
            throw new BonsaiError("INVALID_BREAKPOINTS", `The breakpoint "${name}" needs a minimal width of at least 0`);
        }
        const previous = ordered[index - 1];
        if (previous !== undefined && previous[1] === width) {
            throw new BonsaiError("INVALID_BREAKPOINTS", `The breakpoints "${previous[0]}" and "${name}" have the same minimal width (${width})`);
        }
    }
    return ordered;
};
/**
 * ViewportAdapter — dimensions, breakpoints, orientation, preferences of the
 * user and declared media queries (sheet `docs/adaptateurs/viewport.md`, ADR-38).
 *
 * An adapter of the domain, one per root, which changes nothing of the host.
 * Its notifications are of unknown antecedent (C.4): a Feature may integrate
 * them, never treat them as a decision of the user. `resized` is coalesced to
 * one per frame of display (D19).
 */
class ViewportAdapter extends Adapter {
    get dependencies() {
        return {};
    }
    describe(host) {
        const { window } = host;
        const breakpoints = orderBreakpoints(host.params.breakpoints ?? {});
        const declaredMedia = host.params.media ?? {};
        const matches = (query) => typeof window.matchMedia === "function" ? window.matchMedia(query).matches : null;
        const sizeOf = () => Object.freeze({
            width: window.innerWidth,
            height: window.innerHeight,
            devicePixelRatio: window.devicePixelRatio
        });
        const breakpointOf = (width) => {
            let current = null;
            for (const [name, minimal] of breakpoints)
                if (width >= minimal)
                    current = name;
            return current;
        };
        const orientationOf = ({ width, height }) => height >= width ? "portrait" : "landscape";
        const read = () => {
            const size = sizeOf();
            return Object.freeze({
                ...size,
                orientation: orientationOf(size),
                breakpoint: breakpointOf(size.width),
                prefersDark: matches(PREFERENCES.dark),
                prefersReducedMotion: matches(PREFERENCES.reducedMotion),
                media: Object.freeze(Object.fromEntries(Object.entries(declaredMedia).map(([name, query]) => [name, matches(query)])))
            });
        };
        /** A change of a media query: its new state, captured from the event of its list. */
        const mediaNotification = (query, react) => notification({
            target: { media: query },
            type: "change",
            origin: "unknown",
            capture: (event) => event.matches,
            react
        });
        const preference = (name) => mediaNotification(PREFERENCES[name], (now, reaction, classification) => {
            const key = name === "dark" ? "prefersDark" : "prefersReducedMotion";
            reaction.observe(Object.freeze({ ...reaction.observation, [key]: now }));
            reaction.emit("preferenceChanged", { preference: name, matches: now, classification });
        });
        // Each notification is typed by its own capture; the record holds them
        // side by side, hence `as never` on each entry (the engine reads them erased).
        const notifications = {
            resize: notification({
                target: "window",
                type: "resize",
                origin: "unknown",
                coalesce: "frame",
                capture: sizeOf,
                react: (size, reaction, classification, coalesced) => {
                    const previous = reaction.observation;
                    const orientation = orientationOf(size);
                    const breakpoint = breakpointOf(size.width);
                    reaction.observe(Object.freeze({ ...previous, ...size, orientation, breakpoint }));
                    reaction.emit("resized", { ...size, coalesced, classification });
                    if (breakpoint !== previous.breakpoint) {
                        reaction.emit("breakpointChanged", {
                            breakpoint,
                            previous: previous.breakpoint,
                            classification
                        });
                    }
                    if (orientation !== previous.orientation) {
                        reaction.emit("orientationChanged", { orientation, classification });
                    }
                }
            }),
            "preference.dark": preference("dark"),
            "preference.reducedMotion": preference("reducedMotion")
        };
        for (const [name, query] of Object.entries(declaredMedia)) {
            notifications[`media.${name}`] = mediaNotification(query, (now, reaction, classification) => {
                reaction.observe(Object.freeze({
                    ...reaction.observation,
                    media: Object.freeze({ ...reaction.observation.media, [name]: now })
                }));
                reaction.emit("mediaChanged", { name, matches: now, classification });
            });
        }
        return {
            read,
            initial: (reading) => reading,
            refresh: {
                react: (reading, reaction) => reaction.observe(reading),
                refreshed: (reading) => reading
            },
            events: {
                resized: true,
                breakpointChanged: true,
                orientationChanged: true,
                preferenceChanged: true,
                mediaChanged: true
            },
            notifications,
            operations: {},
            queries: {
                size: ({ width, height, devicePixelRatio }) => Object.freeze({ width, height, devicePixelRatio }),
                orientation: (observation) => observation.orientation,
                breakpoint: (observation) => observation.breakpoint,
                prefersDark: (observation) => observation.prefersDark,
                prefersReducedMotion: (observation) => observation.prefersReducedMotion,
                media: (observation, { name }) => observation.media[name] ?? null
            }
        };
    }
}
ViewportAdapter.category = "viewport";
ViewportAdapter.part = "domain";
ViewportAdapter.channel = Object
    .freeze({
    namespace: "viewport",
    part: "domain"
});
builtin(ViewportAdapter);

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

const stable = (value) => JSON.stringify(value ?? null, (_key, nested) => nested !== null && typeof nested === "object" && !Array.isArray(nested)
    ? Object.fromEntries(Object.entries(nested).sort(([left], [right]) => (left < right ? -1 : 1)))
    : nested);
/**
 * Composer — the pure decider of a slot (D12): from the state of the domain,
 * it resolves which Views the slot holds, under which keys and with which
 * parameters, and the kernel reconciles them by key (T3).
 */
class Composer {
    /**
     * Adapters of the host it listens to and queries (ADR-36), same shape as
     * `features`, no `triggers` (D12). None by default.
     */
    get adapters() {
        return {};
    }
    /** @internal Description given to the kernel by the creator (Foundation or View). */
    [DESCRIBE]() {
        const features = mergeConsumedChannels(this.features, this.adapters, this.constructor.name);
        const views = this.views;
        // Views present in the slot, by key — structural bookkeeping, rolled back with the unit (G7).
        const present = new Map();
        const reconcile = (context) => {
            const slot = context.resolve(context.designation());
            const composition = this.resolve({
                cause: context.cause,
                query: ((key, params) => {
                    const separatorIndex = key.indexOf(":");
                    return context.query(key.slice(0, separatorIndex), key.slice(separatorIndex + 1), params);
                })
            });
            // One description per View to create, read once (I81): its root is checked, then it is created.
            const described = new Map();
            const describe = (entry) => {
                const known = described.get(entry.key);
                if (known !== undefined)
                    return known;
                const ViewClass = views[entry.view];
                const declaration = describeComponent(new ViewClass());
                described.set(entry.key, declaration);
                return declaration;
            };
            const declaredRoot = (entry) => {
                const current = present.get(entry.key);
                return current?.view === entry.view ? current.declaredRoot : describe(entry).root;
            };
            const keys = new Set();
            for (const entry of composition) {
                if (keys.has(entry.key)) {
                    throw new BonsaiError("DUPLICATE_KEY", `duplicate key "${entry.key}" in a composition (T3)`);
                }
                keys.add(entry.key);
                if (views[entry.view] === undefined) {
                    throw new BonsaiError("UNKNOWN_VIEW", `View "${entry.view}" is not in the catalogue of ${this.constructor.name}`);
                }
            }
            checkRoots({ composition, declaredRoot, composer: this.constructor.name });
            // Destroy what disappeared or changed (T3); the previous Views stay until the unit validates.
            const kept = new Set();
            for (const [key, current] of [...present]) {
                const wanted = composition.find((composed) => composed.key === key);
                if (wanted !== undefined && wanted.view === current.view &&
                    stable(wanted.params) === current.params && wanted.root === current.root) {
                    kept.add(key);
                    continue;
                }
                context.destroy(current.handle);
                present.delete(key);
                context.journal(() => {
                    present.set(key, current);
                });
            }
            // Create what is new, placing each View before the next one that already stays (explicit order).
            composition.forEach((entry, index) => {
                if (kept.has(entry.key))
                    return;
                const next = composition.slice(index + 1).find((composed) => kept.has(composed.key));
                const declaration = describe(entry);
                const handle = context.create(declaration, {
                    params: entry.params,
                    part: {
                        resource: slot,
                        portion: entry.key,
                        ...(next === undefined ? {} : { before: next.key }),
                        ...(entry.root === undefined ? {} : { root: entry.root })
                    }
                });
                const created = {
                    handle,
                    view: entry.view,
                    params: stable(entry.params),
                    root: entry.root,
                    declaredRoot: declaration.root,
                    materialize: `materialize ${slot.label}/${entry.key}`,
                    createdBy: context.cause.id
                };
                present.set(entry.key, created);
                context.journal(() => {
                    present.delete(entry.key);
                });
            });
            return keys;
        };
        // ADR-39: at the first composition, the parts the server rendered under a key
        // that is not composed are removed from the slot; the composed ones are adopted (H1).
        const pruneServerParts = (context, composed) => {
            context.project(context.resolve(context.designation()), "prune server parts", (slot) => {
                for (const child of Array.from(slot.children)) {
                    const key = child.getAttribute("data-bonsai-part");
                    if (key !== null && !composed.has(key))
                        child.remove();
                }
            });
        };
        const listens = [];
        for (const [namespace, entry] of Object.entries(features)) {
            for (const event of entry.listens) {
                listens.push({
                    namespace,
                    event,
                    handler: (_payload, context) => {
                        reconcile(context);
                    }
                });
            }
        }
        // C.3, D12: a View whose element was not created is destroyed logically, with its
        // descendants. Only the instance this report is about: a View recreated since
        // under the same key belongs to a later unit, hence to a later report.
        const engaged = (lines, context) => {
            for (const line of lines) {
                if (line.outcome === "engaged")
                    continue;
                for (const [key, current] of [...present]) {
                    if (current.materialize !== line.label || current.createdBy !== context.cause.parentId) {
                        continue;
                    }
                    context.destroy(current.handle);
                    present.delete(key);
                    context.journal(() => {
                        present.set(key, current);
                    });
                }
            }
        };
        return {
            name: this.constructor.name,
            // 11.1: a Composer belongs to the user interface, so it may listen to and
            // query the adapters of the interface (A4.b). It addresses no Command (D12).
            ui: true,
            // P2, D16: only the Channels whose `queries` is not empty may be queried.
            queriedNamespaces: Object.entries(features)
                .filter(([, entry]) => entry.queries.length > 0)
                .map(([namespace]) => namespace),
            listens,
            locals: { $effects: engaged },
            init: (context) => pruneServerParts(context, reconcile(context))
        };
    }
}
/**
 * ADR-46 — the `root` of the entries: only for a View that declares
 * `uiElements.root`, and required on each entry of such a View composed
 * several times, since one selector would then match several elements.
 */
function checkRoots(parameters) {
    const { composition, declaredRoot, composer } = parameters;
    const counts = new Map();
    for (const entry of composition)
        counts.set(entry.view, (counts.get(entry.view) ?? 0) + 1);
    for (const entry of composition) {
        const declared = declaredRoot(entry);
        if (entry.root !== undefined && declared === undefined) {
            throw new BonsaiError("INVALID_ROOT", `entry "${entry.key}" of ${composer} gives a root to View "${entry.view}", which declares no uiElements.root (ADR-46)`, { component: composer });
        }
        if (declared !== undefined && entry.root === undefined && counts.get(entry.view) > 1) {
            throw new BonsaiError("AMBIGUOUS_ROOT", `View "${entry.view}" is composed ${counts.get(entry.view)} times by ${composer}; ` +
                `entry "${entry.key}" has no root to identify its element (ADR-46)`, { component: composer, suggestion: "Give each entry of this View its own root." });
        }
    }
}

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

const isInstance = (adapter) => "adapter" in adapter;
const isScoped = (adapter) => adapter.prototype instanceof ScopedAdapter;
/**
 * Resolves the declared adapters and checks the host as a whole.
 *
 * @throws BonsaiError `NOT_AN_ADAPTER` — a class that does not extend the base of `@bonsai/host`
 * @throws BonsaiError `SCOPE_REQUIRED` — a category of several instances listed without `scope`
 * @throws BonsaiError `DUPLICATE_ADAPTER` — two instances of a category of single instance (A5.d, D7)
 * @throws BonsaiError `DUPLICATE_NAMESPACE` — two adapters with the same namespace
 * @throws BonsaiError `OVERLAPPING_PERIMETERS` — a perimeter extends another of its category (A1)
 */
function resolveAdapters(adapters) {
    const resolved = adapters.map((declared) => {
        const adapter = isInstance(declared) ? declared.adapter : declared;
        if (!(adapter.prototype instanceof AdapterBase)) {
            throw new BonsaiError("NOT_AN_ADAPTER", `${adapter.name ?? "this class"} is not an adapter of the host (ADR-36)`);
        }
        const scoped = isScoped(adapter);
        if (scoped && !isInstance(declared)) {
            throw new BonsaiError("SCOPE_REQUIRED", `the adapters of the category "${adapter.category}" have several instances`, { suggestion: `Declare each with \`${adapter.name}.scope(namespace, params)\`.` });
        }
        return {
            instance: new adapter(),
            category: adapter.category,
            namespace: isInstance(declared)
                ? declared.namespace
                : adapter.channel.namespace,
            params: isInstance(declared) ? declared.params : {},
            scoped
        };
    });
    const categories = new Set();
    const namespaces = new Set();
    const perimeters = new Map();
    for (const { instance, category, namespace, params, scoped } of resolved) {
        if (!scoped && categories.has(category)) {
            throw new BonsaiError("DUPLICATE_ADAPTER", `two adapters of the category "${category}": a source of the host is admitted by one instance only (A5.d, D7)`);
        }
        categories.add(category);
        if (namespaces.has(namespace)) {
            throw new BonsaiError("DUPLICATE_NAMESPACE", `two adapters are declared under the namespace "${namespace}"`);
        }
        namespaces.add(namespace);
        if (!scoped)
            continue;
        const perimeter = instance.constructor.perimeter(params);
        const known = perimeters.get(category) ?? [];
        const overlapping = known.find((other) => other.perimeter.startsWith(perimeter) || perimeter.startsWith(other.perimeter));
        if (overlapping !== undefined) {
            throw new BonsaiError("OVERLAPPING_PERIMETERS", `the perimeters "${overlapping.perimeter}" (${overlapping.namespace}) and "${perimeter}" (${namespace}) ` +
                `of the category "${category}" overlap: no prefix may extend another (A1)`);
        }
        perimeters.set(category, [...known, { namespace, perimeter }]);
    }
    return resolved.map(({ instance, category, namespace, params }) => ({
        instance,
        category,
        namespace,
        params
    }));
}
/**
 * B.2, B.3, ADR-37 — what a root reserves on its host for its adapters: the
 * categories of one instance per host, and the perimeters of its instances.
 */
function hostClaims(adapters) {
    return adapters.map(({ instance, category, namespace, params }) => {
        const adapter = instance.constructor;
        return {
            category,
            namespace,
            perHost: adapter.perHost,
            perimeter: isScoped(adapter)
                ? adapter.perimeter(params)
                : null
        };
    });
}
/**
 * I70 — every dependency of an adapter names a Channel of the root.
 *
 * @throws BonsaiNamespaceError `NAMESPACE_UNKNOWN_REFERENCE`
 */
function checkAdapterDependencies(adapters, known) {
    for (const { instance, namespace } of adapters) {
        const { listens = [], queries = [], triggers = [] } = instance
            .dependencies;
        for (const token of [...listens, ...queries, ...triggers]) {
            if (!known.has(token.namespace)) {
                throw new BonsaiNamespaceError("NAMESPACE_UNKNOWN_REFERENCE", `Adapter "${namespace}" declares unknown channel "${token.namespace}". ` +
                    `Known namespaces: ${[...known].join(", ")}`);
            }
        }
    }
}
/**
 * ADR-36, A4.b — a Feature reaches adapters only under `adapters`, and only
 * adapters of the domain; a Feature's Channel is never under `adapters`.
 * Rechecked here: a cast could defeat the types (I66).
 *
 * @throws BonsaiError `ADAPTER_OUTSIDE_ADAPTERS`, `NOT_A_DOMAIN_ADAPTER`
 */
function checkFeatureAdapterReferences(feature, dependencies, adapters) {
    const parts = new Map(adapters.map(({ instance, namespace }) => [namespace, instance.constructor.part]));
    const { listens = [], queries = [], adapters: declared = {} } = dependencies;
    for (const token of [...listens, ...queries]) {
        if (parts.has(token.namespace)) {
            throw new BonsaiError("ADAPTER_OUTSIDE_ADAPTERS", `Feature "${feature}" declares the adapter "${token.namespace}" outside \`adapters\`.`, { component: feature });
        }
    }
    const { listens: heard = [], queries: asked = [], triggers = [] } = declared;
    for (const token of [...heard, ...asked, ...triggers]) {
        const part = parts.get(token.namespace);
        if (part !== undefined && part !== "domain") {
            throw new BonsaiError("NOT_A_DOMAIN_ADAPTER", `Feature "${feature}" declares "${token.namespace}", an adapter of the user interface. ` +
                `A Feature reaches only the adapters of the domain (A4.b).`);
        }
        if (part === undefined) {
            throw new BonsaiError("NOT_A_DOMAIN_ADAPTER", `Feature "${feature}" declares "${token.namespace}" under \`adapters\`, which is not an adapter of this application.`);
        }
    }
}

/** Creates the DevTools of an Application, reading its root once started (ADR-40). */
function createDevTools(rootOf) {
    const listeners = new Set();
    const started = () => {
        const root = rootOf();
        if (root === null) {
            throw new BonsaiError("NOT_STARTED", "the DevTools need a started Application");
        }
        return root;
    };
    const refuse = (reason, cause) => {
        throw new BonsaiError("INVALID_SNAPSHOT", `the snapshot cannot be restored: ${reason}`, { cause });
    };
    const devTools = Object.freeze({
        onTrace: (listener) => {
            listeners.add(listener);
            return () => {
                listeners.delete(listener);
            };
        },
        getChannelRegistry: () => started().inspect().channels(),
        getCausalChain: (contextId) => {
            const chain = new Set([contextId]);
            return started().trace.filter((entry) => {
                if (!("context" in entry))
                    return false;
                const { id, parentId } = entry.context;
                if (chain.has(id) || (parentId !== null && chain.has(parentId))) {
                    chain.add(id);
                    return true;
                }
                return false;
            });
        },
        getErrors: (code) => started().trace.filter((entry) => entry.type === "unit-failed" &&
            (code === undefined || entry.error?.code === code)),
        getSnapshot: () => Object.freeze({ entities: Object.freeze(started().inspect().entities()) }),
        restoreSnapshot: (snapshot) => {
            const root = started();
            const inspection = root.inspect();
            const entities = snapshot?.entities;
            if (entities === null || typeof entities !== "object")
                refuse("it has no `entities`");
            const living = inspection.entities();
            const restorations = Object.entries(entities).map(([namespace, state]) => {
                const owner = inspection.ownerOf(namespace);
                if (owner === null || !(namespace in living)) {
                    refuse(`"${namespace}" names no Entity of this root`);
                }
                let json;
                try {
                    json = JSON.stringify(state);
                }
                catch (error) {
                    refuse(`the state of "${namespace}" is not JSON`, error);
                }
                if (json === undefined)
                    refuse(`the state of "${namespace}" is not JSON`);
                const failure = inspection.checkEntity(namespace, state);
                if (failure !== null) {
                    refuse(`the state of "${namespace}" breaks its Entity`, failure.error);
                }
                return { owner: owner, state: JSON.parse(json) };
            });
            // Checked whole: now admitted, each in the unit of its Feature (G7).
            for (const { owner, state } of restorations) {
                root.admit(owner, {
                    local: RESTORE_ENTITY,
                    payload: state,
                    admission: { kind: "unknown" }
                });
            }
        }
    });
    const sink = (entry) => {
        for (const listener of listeners) {
            try {
                listener(entry);
            }
            catch {
                // A listener is technical: its failure changes nothing in the model (O2).
            }
        }
    };
    return { devTools, sink };
}

var _Application_instances, _Application_manifest, _Application_components, _Application_causalBound, _Application_onTrace, _Application_foundation, _Application_document, _Application_anchor, _Application_router, _Application_adapters, _Application_stop, _Application_release, _Application_started, _Application_root, _Application_featureInstances, _Application_serverState, _Application_traceLimit, _Application_devTools, _Application_startRoot, _Application_traceSink, _Application_validateManifest;
/**
 * The Application: the single entry point of a Bonsai program. It takes the
 * Manifest of the Features and the Foundation, starts the root (§2.5, C.1),
 * adopts the state rendered by the server (ADR-24), and stops everything.
 */
class Application {
    constructor(options) {
        _Application_instances.add(this);
        _Application_manifest.set(this, void 0);
        _Application_components.set(this, void 0);
        _Application_causalBound.set(this, void 0);
        _Application_onTrace.set(this, void 0);
        _Application_foundation.set(this, void 0);
        _Application_document.set(this, void 0);
        _Application_anchor.set(this, void 0);
        _Application_router.set(this, void 0);
        _Application_adapters.set(this, void 0);
        _Application_stop.set(this, new AbortController());
        /** Releases what this root reserved on its host (B.2, B.3); nothing before start(). */
        _Application_release.set(this, () => undefined);
        _Application_started.set(this, false);
        _Application_root.set(this, null);
        _Application_featureInstances.set(this, []);
        /** The state rendered by the server, by namespace (ADR-24 H5); only during start(). */
        _Application_serverState.set(this, null);
        _Application_traceLimit.set(this, void 0);
        /** The DevTools and the sink of their listeners, if enabled (ADR-40). */
        _Application_devTools.set(this, void 0);
        __classPrivateFieldSet(this, _Application_manifest, options?.features ?? {}, "f");
        __classPrivateFieldSet(this, _Application_components, options?.components ?? [], "f");
        __classPrivateFieldSet(this, _Application_causalBound, options?.causalBound ?? 50, "f");
        __classPrivateFieldSet(this, _Application_onTrace, options?.onTrace === undefined
            ? ((entry) => reportToConsole(entry) )
            : options.onTrace, "f");
        __classPrivateFieldSet(this, _Application_traceLimit, options?.traceLimit, "f");
        __classPrivateFieldSet(this, _Application_devTools, options?.devTools === true ? createDevTools(() => __classPrivateFieldGet(this, _Application_root, "f")) : null, "f");
        __classPrivateFieldSet(this, _Application_foundation, options?.foundation ?? null, "f");
        __classPrivateFieldSet(this, _Application_document, options?.document, "f");
        __classPrivateFieldSet(this, _Application_anchor, options?.anchor, "f");
        __classPrivateFieldSet(this, _Application_router, options?.router ?? false, "f");
        __classPrivateFieldSet(this, _Application_adapters, resolveAdapters(options?.adapters ?? []), "f");
        if (__classPrivateFieldGet(this, _Application_foundation, "f") !== null && __classPrivateFieldGet(this, _Application_document, "f") === undefined) {
            throw new BonsaiError("MISSING_DOCUMENT", "a `foundation` needs the host `document` it renders in");
        }
        if (__classPrivateFieldGet(this, _Application_adapters, "f").length > 0 && __classPrivateFieldGet(this, _Application_document, "f") === undefined) {
            throw new BonsaiError("MISSING_DOCUMENT", "`adapters` need the host `document` they observe");
        }
    }
    // ─── Public API ────────────────────────────────────────────────────────
    /**
     * Phased bootstrap (ADR-07, ADR-09). Can only be called once.
     *
     * @throws when called twice (no re-bootstrap)
     * @throws `BonsaiNamespaceError` when the manifest breaks the invariants
     *   (runtime safety net — compile time should already have caught it
     *   through `StrictManifest<TManifest>`).
     * @throws `ManifestError` when the initial Query dependencies are cyclic (C.1).
     * @throws `StartupError` when a Feature fails during startup: the model
     *   under construction is abandoned (§2.5).
     */
    start(options = {}) {
        if (__classPrivateFieldGet(this, _Application_started, "f")) {
            throw new BonsaiError("ALREADY_STARTED", "Cannot start() — already started");
        }
        __classPrivateFieldSet(this, _Application_serverState, options.serverState ?? null, "f");
        // ── Phase 0a — format + channel validation (ADR-08 — I70/I71/I73) ───
        __classPrivateFieldGet(this, _Application_instances, "m", _Application_validateManifest).call(this);
        __classPrivateFieldSet(this, _Application_started, true, "f");
        const entries = Object.entries(__classPrivateFieldGet(this, _Application_manifest, "f"));
        // ── Phase 0b — pure instantiation ───────────────────────────────────
        // The Feature ctor is inert (I94): assertValidNamespace + #namespace.
        for (const [namespace, FeatureClass] of entries) {
            __classPrivateFieldGet(this, _Application_featureInstances, "f").push(new FeatureClass(namespace));
        }
        // ── Phase 0c — cross-reference validation from the instances (I70) ───
        const known = new Set(entries.map(([namespace]) => namespace));
        if (__classPrivateFieldGet(this, _Application_router, "f"))
            known.add("router");
        for (const { namespace } of __classPrivateFieldGet(this, _Application_adapters, "f"))
            known.add(namespace);
        checkAdapterDependencies(__classPrivateFieldGet(this, _Application_adapters, "f"), known);
        for (const [index, [ownNamespace]] of entries.entries()) {
            const dependencies = __classPrivateFieldGet(this, _Application_featureInstances, "f")[index].dependencies;
            const { listens = [], queries = [], dependsOn = [], adapters = {} } = dependencies;
            checkFeatureAdapterReferences(ownNamespace, dependencies, __classPrivateFieldGet(this, _Application_adapters, "f"));
            // C.1, ADR-37: a Feature may wait for a queried Feature or a queried adapter of the domain.
            const queried = new Set([...queries, ...(adapters.queries ?? [])].map((token) => token.namespace));
            for (const dependency of dependsOn) {
                // C.1: an initial dependency is a Query made at startup, so it must be a declared one.
                if (!queried.has(dependency.namespace)) {
                    throw new BonsaiNamespaceError("FEATURE_DEPENDENCY_NOT_QUERIED", `Feature "${ownNamespace}" depends on "${dependency.namespace}" for its startup but does not declare it in \`queries\` or \`adapters.queries\`.`);
                }
            }
            const references = [
                ...listens,
                ...queries,
                ...dependsOn,
                ...(adapters.listens ?? []),
                ...(adapters.queries ?? []),
                ...(adapters.triggers ?? [])
            ].map((token) => token.namespace);
            for (const reference of references) {
                if (!known.has(reference)) {
                    throw new BonsaiNamespaceError("NAMESPACE_UNKNOWN_REFERENCE", `Feature "${ownNamespace}" declares unknown channel "${reference}". ` +
                        `Known namespaces: ${[...known].join(", ")}`);
                }
            }
        }
        // The Feature of navigation is provided by the framework, outside the manifest (D15, I71).
        const framework = __classPrivateFieldGet(this, _Application_router, "f") ? [new RouterFeature("router")] : [];
        // ADR-39: a state for a namespace that names no Feature is a mistake, not a silent no-op.
        if (__classPrivateFieldGet(this, _Application_serverState, "f") !== null) {
            const known = new Set([...__classPrivateFieldGet(this, _Application_featureInstances, "f"), ...framework].map((instance) => instance.namespace));
            const unknown = Object.keys(__classPrivateFieldGet(this, _Application_serverState, "f")).filter((namespace) => !known.has(namespace));
            if (unknown.length > 0) {
                throw new BonsaiError("UNKNOWN_SERVER_STATE", `serverState names no Feature: ${unknown.map((name) => `"${name}"`).join(", ")} (ADR-24 H5)`);
            }
        }
        // B.2, B.3, ADR-37: the categories of one instance per host and the perimeters
        // are reserved against the other roots of the host, before any effect.
        if (__classPrivateFieldGet(this, _Application_document, "f") !== undefined && __classPrivateFieldGet(this, _Application_adapters, "f").length > 0) {
            __classPrivateFieldSet(this, _Application_release, claimHost(__classPrivateFieldGet(this, _Application_document, "f"), this, hostClaims(__classPrivateFieldGet(this, _Application_adapters, "f"))), "f");
        }
        try {
            __classPrivateFieldGet(this, _Application_instances, "m", _Application_startRoot).call(this, framework);
        }
        catch (error) {
            __classPrivateFieldGet(this, _Application_release, "f").call(this); // a root abandoned at startup reserves nothing (§2.5)
            throw error;
        }
    }
    /** The communication root (one per Application, G6); `null` before start(). */
    get root() {
        return __classPrivateFieldGet(this, _Application_root, "f");
    }
    /** The DevTools (ADR-40): with the option `devTools`, `null` otherwise. */
    get devTools() {
        return __classPrivateFieldGet(this, _Application_devTools, "f")?.devTools ?? null;
    }
    /**
     * Removes the observers that Bonsai registered on the host (B.2). The model
     * is not destroyed: this is the only part of a stop that exists yet.
     */
    stop() {
        __classPrivateFieldGet(this, _Application_stop, "f").abort();
        __classPrivateFieldGet(this, _Application_release, "f").call(this);
    }
    /** Whether the application has started. */
    get started() {
        return __classPrivateFieldGet(this, _Application_started, "f");
    }
}
_Application_manifest = new WeakMap(), _Application_components = new WeakMap(), _Application_causalBound = new WeakMap(), _Application_onTrace = new WeakMap(), _Application_foundation = new WeakMap(), _Application_document = new WeakMap(), _Application_anchor = new WeakMap(), _Application_router = new WeakMap(), _Application_adapters = new WeakMap(), _Application_stop = new WeakMap(), _Application_release = new WeakMap(), _Application_started = new WeakMap(), _Application_root = new WeakMap(), _Application_featureInstances = new WeakMap(), _Application_serverState = new WeakMap(), _Application_traceLimit = new WeakMap(), _Application_devTools = new WeakMap(), _Application_instances = new WeakSet(), _Application_startRoot = function _Application_startRoot(framework) {
    __classPrivateFieldSet(this, _Application_root, new Root({
        causalBound: __classPrivateFieldGet(this, _Application_causalBound, "f"),
        ...__classPrivateFieldGet(this, _Application_instances, "m", _Application_traceSink).call(this),
        ...(__classPrivateFieldGet(this, _Application_traceLimit, "f") === undefined ? {} : { traceLimit: __classPrivateFieldGet(this, _Application_traceLimit, "f") }),
        ...(__classPrivateFieldGet(this, _Application_document, "f") === undefined ? {} : { document: __classPrivateFieldGet(this, _Application_document, "f") })
    }), "f");
    // Features first (I56), then the adapters of the host, then the Foundation, then the other components.
    const adapters = __classPrivateFieldGet(this, _Application_adapters, "f").map(({ instance, namespace, params }) => describeComponent(instance, {
        namespace,
        params,
        root: __classPrivateFieldGet(this, _Application_root, "f"),
        document: __classPrivateFieldGet(this, _Application_document, "f"),
        signal: __classPrivateFieldGet(this, _Application_stop, "f").signal
    }));
    const foundation = __classPrivateFieldGet(this, _Application_foundation, "f") === null
        ? []
        : [describeComponent(new (__classPrivateFieldGet(this, _Application_foundation, "f"))(), { anchor: __classPrivateFieldGet(this, _Application_anchor, "f") })];
    __classPrivateFieldGet(this, _Application_root, "f").startFromManifest([
        ...[...__classPrivateFieldGet(this, _Application_featureInstances, "f"), ...framework].map((instance) => {
            const serverState = __classPrivateFieldGet(this, _Application_serverState, "f");
            return serverState !== null &&
                Object.prototype.hasOwnProperty.call(serverState, instance.namespace)
                ? describeFeature(instance, { state: serverState[instance.namespace] })
                : describeFeature(instance);
        }),
        ...adapters,
        ...foundation,
        ...__classPrivateFieldGet(this, _Application_components, "f")
    ]);
}, _Application_traceSink = function _Application_traceSink() {
    const own = __classPrivateFieldGet(this, _Application_onTrace, "f");
    const devTools = __classPrivateFieldGet(this, _Application_devTools, "f")?.sink ?? null;
    if (devTools === null)
        return own === null ? {} : { onTrace: own };
    return {
        onTrace: (entry) => {
            try {
                own?.(entry);
            }
            finally {
                devTools(entry);
            }
        }
    };
}, _Application_validateManifest = function _Application_validateManifest() {
    const namespaces = Object.keys(__classPrivateFieldGet(this, _Application_manifest, "f"));
    // I21/I57/I71 — delegates to assertValidNamespace
    for (const namespace of namespaces) {
        assertValidNamespace(namespace);
    }
    for (const [ownNamespace, FeatureClass] of Object.entries(__classPrivateFieldGet(this, _Application_manifest, "f"))) {
        const featureClass = FeatureClass;
        const token = featureClass.channel;
        if (token === undefined ||
            token === null ||
            typeof token !== "object" ||
            typeof token.namespace !== "string") {
            throw new BonsaiNamespaceError("FEATURE_MISSING_CHANNEL", `Feature "${ownNamespace}" does not declare \`static readonly channel: ` +
                `TChannelToken<TChannel, "${ownNamespace}">\` (I73 — ADR-14)`, {
                suggestion: `Add \`static readonly channel = { namespace: "${ownNamespace}" }\` to the class.`
            });
        }
        if (token.namespace !== ownNamespace) {
            throw new BonsaiNamespaceError("FEATURE_CHANNEL_NAMESPACE_MISMATCH", `Feature registered under "${ownNamespace}" declares ` +
                `channel.namespace="${token.namespace}" — must match the manifest ` +
                `key (I22, I73). The channel token namespace and the manifest key ` +
                `are the authoritative identity of the Feature.`);
        }
    }
};

export { Adapter, AdapterBase, Application, Behavior, BonsaiError, BonsaiNamespaceError, Composer, ConnectivityAdapter, DocumentAdapter, ERROR_CATALOGUE, Entity, EnvironmentAdapter, Feature, Foundation, HistoryAdapter, immer$1 as Immer, LifecycleAdapter, LocalStorageAdapter, ProjectionList, ProjectionSwitch, RESERVED_NAMESPACES, RESTORE_ENTITY, index$1 as RXJS, RouteEntity, RouterFeature, ScopedAdapter, ScrollAdapter, SessionStorageAdapter, StorageAdapter, index as Valibot, View, ViewportAdapter, assertValidNamespace, bind, bindEntityState, bindLocal, canonicalLocation, claimHost, describeEntity, describeFeature, documentProjections, hardInvariant, invariant, isCamelCaseNamespace, isDev, isReservedNamespace, mergeConsumedChannels, notification, operation, parseLocation, reasonOf, scrollProjections, serializeRoute, ui, warning };

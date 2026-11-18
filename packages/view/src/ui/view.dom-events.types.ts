/**
 * @bonsai/view — DOM event categories, Bonsai semantic layer (ADR-15)
 *
 * Names the host events a UI key may declare, grouped by category, and maps
 * each HTMLElement subtype to the events that make sense for it.
 * Types only: nothing here exists at runtime.
 *
 * Invariants:
 *   I89–I91 — events belong to TEventsFor<TElement> ⊆ keyof HTMLElementEventMap (ADR-15)
 */


/**
 * Pointer events: mouse, touch, pointer API, wheel.
 * Universal — available on every interactive HTMLElement.
 */
export type TUIPointerEvents =
  | "auxclick"
  | "click"
  | "contextmenu"
  | "dblclick"
  | "mousedown"
  | "mouseenter"
  | "mouseleave"
  | "mousemove"
  | "mouseout"
  | "mouseover"
  | "mouseup"
  | "gotpointercapture"
  | "lostpointercapture"
  | "pointercancel"
  | "pointerdown"
  | "pointerenter"
  | "pointerleave"
  | "pointermove"
  | "pointerout"
  | "pointerover"
  | "pointerup"
  | "touchcancel"
  | "touchend"
  | "touchmove"
  | "touchstart"
  | "wheel";

/** Focus events: focusable elements (buttons, inputs, links, tabindex). */
export type TUIFocusEvents = "blur" | "focus" | "focusin" | "focusout";

/** Keyboard events: elements receiving text or shortcuts. */
export type TUIKeyboardEvents =
  | "beforeinput"
  | "compositionend"
  | "compositionstart"
  | "compositionupdate"
  | "keydown"
  | "keypress"
  | "keyup";

/** Clipboard events. */
export type TUIClipboardEvents = "copy" | "cut" | "paste";

/** Events drag & drop. */
export type TUIDragEvents =
  | "drag"
  | "dragend"
  | "dragenter"
  | "dragleave"
  | "dragover"
  | "dragstart"
  | "drop";

/** CSS animation and CSS transition events. */
export type TUIAnimationEvents =
  | "animationcancel"
  | "animationend"
  | "animationiteration"
  | "animationstart"
  | "transitioncancel"
  | "transitionend"
  | "transitionrun"
  | "transitionstart";

/**
 * Universal base: events available on EVERY HTMLElement.
 * Union of all non-specialised categories.
 */
export type TUIBaseEvents =
  | TUIPointerEvents
  | TUIFocusEvents
  | TUIKeyboardEvents
  | TUIClipboardEvents
  | TUIDragEvents
  | TUIAnimationEvents;

/**
 * Value events: elements carrying an editable value.
 * Specific to HTMLInputElement, HTMLTextAreaElement, HTMLSelectElement.
 */
export type TUIFormValueEvents =
  | "change"
  | "input"
  | "invalid"
  | "select"
  | "selectionchange"
  | "selectstart";

/** Form-container events: HTMLFormElement only. */
export type TUIFormContainerEvents = "formdata" | "reset" | "submit";

/**
 * Scroll events: elements with overflow scrolling.
 * NOT part of TUIBaseEvents — a button does not scroll.
 */
export type TUIScrollEvents = "scroll" | "scrollend";

/** Media events: audio and video. */
export type TUIMediaEvents =
  | "abort"
  | "canplay"
  | "canplaythrough"
  | "cuechange"
  | "durationchange"
  | "emptied"
  | "ended"
  | "error"
  | "loadeddata"
  | "loadedmetadata"
  | "loadstart"
  | "pause"
  | "play"
  | "playing"
  | "progress"
  | "ratechange"
  | "seeked"
  | "seeking"
  | "stalled"
  | "suspend"
  | "timeupdate"
  | "volumechange"
  | "waiting";

/** Toggle events: details, dialog. */
export type TUIToggleEvents = "beforetoggle" | "cancel" | "close" | "toggle";

/**
 * Semantic mapping: HTMLElement subtype → allowed DOM events. (ADR-15)
 *
 * - Known elements: positive list of semantically consistent events.
 * - Generic HTMLElement fallback: broad union (all categories).
 *
 * Known gap (ADR-15): the "scrollable containers" branch includes
 * `HTMLElement`, so every unlisted element (HTMLElement itself included)
 * gets base + scroll events and the broad fallback is never reached.
 *
 * Deliberately stricter than lib.dom.d.ts for known elements.
 * `TEventsFor<TElement>` is a subtype of `keyof HTMLElementEventMap` (I89).
 *
 * @see ADR-15
 */
export type TEventsFor<TElement extends HTMLElement> =
  // ── Value elements ────────────────────────────────────────────────────────
  TElement extends HTMLInputElement | HTMLTextAreaElement
    ? TUIBaseEvents | TUIFormValueEvents
    : TElement extends HTMLSelectElement
      ? TUIBaseEvents | "change" | "input" | "invalid"
      : // ── Form container ───────────────────────────────────────────────────
        TElement extends HTMLFormElement
        ? TUIBaseEvents | TUIFormValueEvents | TUIFormContainerEvents
        : // ── Interactive elements without a value ─────────────────────────
          TElement extends HTMLButtonElement | HTMLAnchorElement
          ? TUIBaseEvents
          : // ── Media elements ───────────────────────────────────────────────
            TElement extends HTMLVideoElement
            ?
                | TUIBaseEvents
                | TUIMediaEvents
                | TUIScrollEvents
                | "enterpictureinpicture"
                | "leavepictureinpicture"
            : TElement extends HTMLAudioElement
              ? TUIBaseEvents | TUIMediaEvents
              : // ── Toggle elements ───────────────────────────────────────────
                TElement extends HTMLDetailsElement
                ? TUIBaseEvents | "toggle" | "beforetoggle"
                : TElement extends HTMLDialogElement
                  ? TUIBaseEvents | TUIToggleEvents
                  : // ── Known scrollable containers ───────────────────────────
                    TElement extends
                        | HTMLDivElement
                        | HTMLElement // matches every element — makes the fallback below unreachable (ADR-15)
                        | HTMLUListElement
                        | HTMLOListElement
                        | HTMLTableElement
                    ? TUIBaseEvents | TUIScrollEvents
                    : // ── Fallback: generic HTMLElement — broad union ────────────
                        | TUIBaseEvents
                        | TUIFormValueEvents
                        | TUIFormContainerEvents
                        | TUIScrollEvents
                        | TUIMediaEvents
                        | TUIToggleEvents;

/**
 * Walk of the Pug nodes of a block: text runs, buffered code, and dispatch
 * of tags, conditionals, lists and mixins to their own steps.
 */
import type { TNode } from "../pug-compiler.representation.types";
import type { TPugAnyNode } from "../pug/pug.types";
import { conditional, list } from "./pug-compiler.representation-control-flow";
import { element } from "./pug-compiler.representation-element";
import { mixinCall } from "./pug-compiler.representation-mixins";
import type {
  TContext,
  TPending,
  TPugLoc,
  TRepresentationState
} from "./pug-compiler.representation-state";

const ENTITIES: Readonly<Record<string, string>> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: "\"",
  apos: "'",
  nbsp: "\u00a0"
};

const decode = (
  state: TRepresentationState,
  { text, at }: { text: string; at: TPugLoc }
): string => {
  if (/<[A-Za-z!/]/.test(text)) {
    state.fail(
      "INLINE_HTML",
      "Raw HTML in text is not supported: write the tag in Pug, e.g. #[em text].",
      at
    );
  }
  return text.replace(/&(#x[0-9a-fA-F]+|#\d+|[A-Za-z]+);/g, (whole, name: string) => {
    if (name.startsWith("#x")) return String.fromCodePoint(parseInt(name.slice(2), 16));
    if (name.startsWith("#")) return String.fromCodePoint(parseInt(name.slice(1), 10));
    const value = ENTITIES[name];
    return value ?? state.fail(
      "ENTITY",
      `Unknown HTML entity ${whole}: write the character itself.`,
      at
    );
  });
};

/** Turns the pending text run into a text node, or a dynamic text node reading a slot. */
export const flush = (
  out: TNode[],
  pending: TPending,
  context: TContext
): void => {
  const parts = pending.parts;
  pending.parts = [];
  if (parts.length === 0) return;
  if (parts.every((part) => "text" in part)) {
    const value = parts.map((part) => (part as { text: string }).text).join("");
    if (value !== "") out.push({ kind: "text", value });
    return;
  }
  const code = parts.map((
    part
  ) => ("text" in part ? JSON.stringify(part.text) : `$text(${part.expression})`)).join(" + ");
  out.push({ kind: "dyntext", slot: context.state.addSlot(context, { code, fields: new Set() }) });
};

const describe = (node: TPugAnyNode): string => {
  switch (node.type) {
    case "Case":
    case "When":
      return "case/when";
    case "While":
      return "while";
    case "InterpolatedTag":
      return "An interpolated tag name (#{…})";
    case "Include":
    case "FileReference":
      return "include";
    default:
      return `Node "${(node as { type: string }).type}"`;
  }
};

export const walk = (
  nodes: readonly TPugAnyNode[],
  context: TContext,
  out: TNode[],
  pending: TPending
): void => {
  const { state } = context;
  for (const node of nodes) {
    switch (node.type) {
      case "Text":
        pending.parts.push({ text: decode(state, { text: node.val, at: node }) });
        break;
      case "Code": {
        if (!node.buffer) {
          state.fail(
            "CODE",
            "Unbuffered code (- …) is not supported: compute values in select (ADR-26).",
            node
          );
        }
        if (!node.mustEscape) {
          state.fail(
            "UNESCAPED",
            "Unescaped output (!= or !{}) is not supported: a template projects text, never HTML.",
            node
          );
        }
        const compiled = state.compile(
          node.val,
          context,
          node
        );
        for (const field of compiled.fields) context.fragment.fields.add(field);
        pending.parts.push({ expression: compiled.code });
        break;
      }
      case "Tag":
        flush(
          out,
          pending,
          context
        );
        out.push(element(node, context));
        break;
      case "Conditional": {
        flush(
          out,
          pending,
          context
        );
        out.push(conditional(node, context));
        break;
      }
      case "Each": {
        flush(
          out,
          pending,
          context
        );
        out.push(list(node, context));
        break;
      }
      case "Mixin":
        if (!node.call) {
          if (
            context.mixins.length > 0 || context.fragment.kind !== "root" ||
            !state.definitions.has(node.name) || state.definitions.get(node.name) !== node
          ) {
            state.fail(
              "NESTED_MIXIN",
              `Mixin "${node.name}" must be defined at the top level of the template.`,
              node
            );
          }
          break;
        }
        mixinCall(
          node,
          context,
          out,
          pending
        );
        break;
      case "MixinBlock": {
        // The parser refuses `block` outside a mixin definition: a caller exists.
        const caller = context.caller!;
        if (caller.block !== null) {
          walk(
            caller.block.nodes,
            { ...context, environment: caller.environment, caller: caller.outer },
            out,
            pending
          );
        }
        break;
      }
      case "Block":
        walk(
          node.nodes,
          context,
          out,
          pending
        );
        break;
      case "Comment":
      case "BlockComment":
        break;
      default:
        state.fail(
          "UNSUPPORTED",
          `${
            describe(node)
          } is not supported in a Bonsai template (supported: tags, text, =, #{}, if/else, unless, each, mixins).`,
          node as TPugLoc
        );
    }
  }
};

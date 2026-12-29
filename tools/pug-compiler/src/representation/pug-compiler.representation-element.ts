/**
 * A Pug tag → an element of the representation: static and dynamic
 * attributes, then its text or its children.
 */
import { staticValue } from "../pug-compiler.expression";
import type { TElement, TList, TNode } from "../pug-compiler.representation.types";
import type { TPugAttribute, TPugTagNode } from "../pug/pug.types";
import type { TContext, TPending, TRepresentationState } from "./pug-compiler.representation-state";
import { flush, walk } from "./pug-compiler.representation-walk";

const ATTRIBUTE_NAME = /^[A-Za-z_][-A-Za-z0-9_.:]*$/;
const TAG_NAME = /^[A-Za-z][-A-Za-z0-9]*$/;
/** Keywords of Pug template inheritance, lexed as tags by the fork: refused rather than rendered. */
const INHERITANCE = new Set(["block", "extends", "append", "prepend"]);

/** A list owns the children of its container: it must be its only content. */
export const checkLists = (state: TRepresentationState, children: readonly TNode[]): void => {
  if (children.length <= 1) return;
  const lone = children.find((candidate): candidate is TList => candidate.kind === "list");
  if (lone !== undefined) {
    state.fail(
      "EACH_NOT_ALONE",
      "An each must be the only content of its parent element: wrap it, or move its siblings out.",
      lone
    );
  }
};

export const element = (node: TPugTagNode, context: TContext): TElement => {
  const { state } = context;
  if (INHERITANCE.has(node.name)) {
    state.fail(
      "UNSUPPORTED",
      `Template inheritance (${node.name}) is not supported in a Bonsai template: use mixins.`,
      node
    );
  }
  if (node.name === "svg" || node.name === "math") {
    state.fail(
      "UNSUPPORTED",
      `<${node.name}> needs its XML namespace, which the compiler does not create yet: keep it out of the template.`,
      node
    );
  }
  if (!TAG_NAME.test(node.name)) {
    state.fail(
      "TAG_NAME",
      `Invalid tag name "${node.name}".`,
      node
    );
  }
  const elementNode: TElement = {
    kind: "element",
    tag: node.name,
    attributes: [],
    dynamicAttributes: [],
    key: null,
    text: null,
    children: [],
    line: node.line
  };
  const classes: string[] = [];
  const seen = new Set<string>();
  for (const attribute of node.attrs as TPugAttribute[]) {
    const value = staticValue(attribute.val as string | boolean);
    if (attribute.name === "class") {
      if (typeof value !== "string") {
        state.fail(
          "DYNAMIC_CLASS",
          "A class is a stable role, never a state: use a data-* attribute for what changes (data-state=…).",
          attribute
        );
      }
      if (value !== "") classes.push(value as string);
      continue;
    }
    if (!ATTRIBUTE_NAME.test(attribute.name)) {
      state.fail(
        "ATTRIBUTE_NAME",
        `Invalid attribute name "${attribute.name}".`,
        attribute
      );
    }
    if (seen.has(attribute.name)) {
      state.fail(
        "DUPLICATE_ATTRIBUTE",
        `Attribute "${attribute.name}" is declared twice.`,
        attribute
      );
    }
    seen.add(attribute.name);
    if (value === undefined) {
      const compiled = state.compile(
        attribute.val,
        context,
        attribute
      );
      elementNode.dynamicAttributes.push({
        name: attribute.name,
        slot: state.addSlot(context, compiled)
      });
    } else if (value !== false) {
      elementNode.attributes.push({ name: attribute.name, value: value === true ? true : value });
    }
  }
  if (classes.length > 0) {
    elementNode.attributes.unshift({ name: "class", value: classes.join(" ") });
  }

  const children: TNode[] = [];
  const pending: TPending = { parts: [] };
  walk(
    node.block.nodes,
    context,
    children,
    pending
  );
  flush(
    children,
    pending,
    context
  );
  const only = children.length === 1 ? children[0]! : null;
  if (only !== null && only.kind === "text") elementNode.text = { value: only.value };
  else if (only !== null && only.kind === "dyntext") elementNode.text = { slot: only.slot };
  else {
    checkLists(state, children);
    elementNode.children.push(...children);
  }
  return elementNode;
};

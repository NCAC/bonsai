/**
 * `$cF`, the create function of each fragment: builds its DOM from the
 * values of its evaluator.
 */
import type {
  TElement,
  TFragment,
  TList,
  TNode,
  TTemplateRepresentation
} from "../pug-compiler.representation.types";
import type { CodeWriter } from "./pug-compiler.code-writer.class";
import {
  branchCreate,
  evaluatorArguments,
  inherited,
  signature,
  stringLiteral
} from "./pug-compiler.generate-calls";

export function generateCreates(
  representation: TTemplateRepresentation,
  writer: CodeWriter
): void {
  /** Appends the creation of `nodes` to `parent`, inside the create of `fragment`. */
  const createNodes = (
    fragment: TFragment,
    nodes: readonly TNode[],
    parent: string
  ): void => {
    for (const node of nodes) {
      switch (node.kind) {
        case "text":
          writer.line(`${parent}.append(document.createTextNode(${stringLiteral(node.value)}));`);
          break;
        case "dyntext":
          writer.line(`${parent}.append(document.createTextNode($v.${node.slot}));`);
          break;
        case "element":
          writer.line(`${parent}.append(${createElement(fragment, node)});`);
          break;
        case "switch":
          writer.line(`${parent}.append(ProjectionSwitch.create($v.${node.slot}, ${
            branchCreate(
              fragment,
              node,
              `$v.${node.slot}`
            )
          }));`);
          break;
        case "list":
          writer.line(`${parent}.append(...${listItems(fragment, node)});`);
          break;
      }
    }
  };
  const listItems = (fragment: TFragment, node: TList): string =>
    `$v.${node.slot}.map(($it, $i) => $c${node.body.index}(${
      [...inherited(fragment, node.body), "$it", "$i"].join(", ")
    }))`;
  /** Declares the element and its content; returns its variable. */
  const createElement = (fragment: TFragment, element: TElement): string => {
    const variable = writer.fresh("$n");
    writer.line(`const ${variable} = document.createElement(${stringLiteral(element.tag)});`);
    for (const attribute of element.attributes) {
      writer.line(
        `${variable}.setAttribute(${stringLiteral(attribute.name)}, ${
          stringLiteral(attribute.value === true ? "" : attribute.value)
        });`
      );
    }
    for (
      const attribute of element.key === null
        ? element.dynamicAttributes
        : [element.key, ...element.dynamicAttributes]
    ) {
      writer.line(`$attr(${variable}, ${stringLiteral(attribute.name)}, $v.${attribute.slot});`);
    }
    if (element.text !== null) {
      writer.line(
        `${variable}.textContent = ${
          "value" in element.text ? stringLiteral(element.text.value) : `$v.${element.text.slot}`
        };`
      );
    } else {
      createNodes(
        fragment,
        element.children,
        variable
      );
    }
    return variable;
  };
  for (const fragment of representation.fragments) {
    const returns = fragment.kind === "item" ? "HTMLElement" : "DocumentFragment";
    writer.line();
    writer.open(`function $c${fragment.index}(${signature(fragment)}): ${returns} {`);
    writer.line(`const $v = $e${fragment.index}(${evaluatorArguments(fragment)});`);
    writer.resetNames();
    if (fragment.kind === "item") {
      const root = createElement(fragment, fragment.nodes[0] as TElement);
      writer.line(`return ${root};`);
    } else {
      writer.line("const $f = document.createDocumentFragment();");
      createNodes(
        fragment,
        fragment.nodes,
        "$f"
      );
      writer.line("return $f;");
    }
    writer.close();
  }
}

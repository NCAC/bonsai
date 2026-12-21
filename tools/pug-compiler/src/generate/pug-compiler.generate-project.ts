/**
 * `$pF`, the project function of each fragment: guarded mutations of the
 * nodes its setup located.
 */
import type {
  TElement,
  TFragment,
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
import { needsSetup } from "./pug-compiler.generate-setup";

export function generateProjects(
  representation: TTemplateRepresentation,
  { writer, referenceOf }: { writer: CodeWriter; referenceOf: ReadonlyMap<TNode, string> }
): void {
  const projectNodes = (fragment: TFragment, nodes: readonly TNode[]): void => {
    for (const node of nodes) {
      switch (node.kind) {
        case "text":
          break;
        case "dyntext": {
          const reference = referenceOf.get(node)!;
          writer.line(
            `if ($n.${reference}.data !== $v.${node.slot}) $n.${reference}.data = $v.${node.slot};`
          );
          break;
        }
        case "element":
          projectElement(fragment, node);
          break;
        case "switch": {
          const suffix = node.id.slice(1);
          writer.line(`const $b${suffix} = $v.${node.slot};`);
          writer.line(
            `const $m${suffix} = $n.${node.id}.project($b${suffix}, ($b) => ${
              branchCreate(
                fragment,
                node,
                "$b"
              )
            }, $w${suffix});`
          );
          node.branches.forEach((branch, index) => {
            const args = inherited(fragment, branch).join(", ");
            writer.line(
              `${
                index === 0 ? "if" : "else if"
              } ($b${suffix} === ${index}) $p${branch.index}($m${suffix} as ReturnType<typeof $s${branch.index}>, ${args});`
            );
          });
          break;
        }
        case "list":
          writer.line(`$n.${node.id}.$ = [${inherited(fragment, node.body).join(", ")}];`);
          writer.line(`$n.${node.id}.list.reconcile($v.${node.slot});`);
          break;
      }
    }
  };
  const projectElement = (fragment: TFragment, element: TElement): void => {
    if (!needsSetup(element)) return;
    const name = referenceOf.get(element);
    if (name !== undefined) {
      for (const attribute of element.dynamicAttributes) {
        writer.line(`$attr($n.${name}, ${stringLiteral(attribute.name)}, $v.${attribute.slot});`);
      }
      if (element.text !== null && "slot" in element.text) {
        writer.line(
          `if ($n.${name}.textContent !== $v.${element.text.slot}) $n.${name}.textContent = $v.${element.text.slot};`
        );
      }
    }
    if (element.text === null) projectNodes(fragment, element.children);
  };
  for (const fragment of representation.fragments) {
    writer.line();
    writer.open(
      `function $p${fragment.index}($n: ReturnType<typeof $s${fragment.index}>, ${
        signature(fragment)
      }): void {`
    );
    writer.line(`const $v = $e${fragment.index}(${evaluatorArguments(fragment)});`);
    projectNodes(fragment, fragment.nodes);
    writer.close();
  }
}

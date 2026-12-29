/**
 * `$sF`, the setup function of each fragment: locates its dynamic nodes in
 * an existing DOM; and `$wF`, the setup dispatcher of each switch.
 */
import type {
  TElement,
  TList,
  TNode,
  TSwitch,
  TTemplateRepresentation
} from "../pug-compiler.representation.types";
import type { CodeWriter } from "./pug-compiler.code-writer.class";
import { inheritedTypes, stringLiteral } from "./pug-compiler.generate-calls";

/** An element is located when it carries a dynamic attribute or text. */
const needsReference = (element: TElement): boolean =>
  element.dynamicAttributes.length > 0 || (element.text !== null && "slot" in element.text);

/** A node needs setup when it, or a node inside it, is dynamic. */
export const needsSetup = (node: TNode): boolean => {
  switch (node.kind) {
    case "text":
      return false;
    case "element":
      return needsReference(node) || node.children.some(needsSetup);
    default:
      return true;
  }
};

/**
 * Writes the setup functions and the switch dispatchers.
 * Returns the property of each located node, read by the project functions.
 */
export function generateSetups(
  representation: TTemplateRepresentation,
  writer: CodeWriter
): Map<TNode, string> {
  /** Located refs of the fragment being set up: property → local variable. */
  let references: [string, string][] = [];
  /** Property of each located node in the nodes of its fragment, for project. */
  const referenceOf = new Map<TNode, string>();
  const setupSequence = (nodes: readonly TNode[], first: string): void => {
    const last = nodes.reduce((
      accumulator,
      item,
      index
    ) => (needsSetup(item) ? index : accumulator), -1);
    if (last < 0) return;
    const cursor = writer.fresh("$c");
    writer.line(`let ${cursor}: ChildNode | null = ${first};`);
    nodes.forEach((node, index) => {
      if (index > last) return;
      const advance = index < last;
      switch (node.kind) {
        case "text":
          break;
        case "dyntext": {
          const temporary = writer.fresh("$t");
          writer.line(`const ${temporary} = ${cursor} as Text;`);
          references.push([temporary.slice(1), temporary]);
          referenceOf.set(node, temporary.slice(1));
          break;
        }
        case "element":
          if (needsSetup(node)) {
            const variable = writer.fresh("$n");
            writer.line(`const ${variable} = ${cursor} as HTMLElement;`);
            setupElement(node, variable);
          }
          break;
        case "switch": {
          writer.line(
            `const $${node.id} = new ProjectionSwitch<${switchNodes(node)}>(${cursor}, $w${
              node.id.slice(1)
            });`
          );
          references.push([node.id, `$${node.id}`]);
          if (advance) writer.line(`${cursor} = $${node.id}.end.nextSibling;`);
          return;
        }
        case "list":
          throw new Error("unreachable: a list is the only child of its container");
      }
      if (advance) writer.line(`${cursor} = ${cursor}!.nextSibling;`);
    });
  };
  const setupElement = (element: TElement, variable: string): void => {
    if (needsReference(element)) {
      references.push([variable.slice(1), variable]);
      referenceOf.set(element, variable.slice(1));
    }
    if (element.text !== null) return;
    const only = element.children[0];
    if (element.children.length === 1 && only !== undefined && only.kind === "list") {
      setupList(only, variable);
    } else setupSequence(element.children, `${variable}.firstChild`);
  };
  const setupList = (node: TList, container: string): void => {
    const body = node.body;
    const holder = `$${node.id}`;
    const item = body.params[body.params.length - 2]!.type;
    writer.line(
      `const ${holder} = { $: undefined as unknown as ${
        inheritedTypes(body)
      }, list: undefined as unknown as ProjectionList<${item}, ReturnType<typeof $s${body.index}>> };`
    );
    writer.open(
      `${holder}.list = new ProjectionList<${item}, ReturnType<typeof $s${body.index}>>(${container}, {`
    )
      .line(`keyAttribute: ${stringLiteral(body.key!.attribute)},`)
      .line(`key: ($it) => $k${body.index}(...${holder}.$, $it),`)
      .line(`create: ($it, $i) => $c${body.index}(...${holder}.$, $it, $i),`)
      .line(`setup: $s${body.index},`)
      .line(`update: ($n, $it, $i) => $p${body.index}($n, ...${holder}.$, $it, $i)`)
      .close("});");
    references.push([node.id, holder]);
  };
  const switchNodes = (node: TSwitch): string =>
    [...node.branches.map((branch) => `ReturnType<typeof $s${branch.index}>`), "undefined"].join(
      " | "
    );
  const returnReferences = (): void => {
    if (references.length === 0) writer.line("return {};");
    else {
      writer.line(
        `return { ${
          references.map(([key, variable]) => (key === variable ? key : `${key}: ${variable}`))
            .join(", ")
        } };`
      );
    }
  };

  // Branch setup dispatchers, one per switch.
  const switches: TSwitch[] = [];
  const collect = (nodes: readonly TNode[]): void => {
    for (const node of nodes) {
      if (node.kind === "switch") switches.push(node);
      if (node.kind === "element") collect(node.children);
    }
  };
  for (const fragment of representation.fragments) collect(fragment.nodes);

  for (const fragment of representation.fragments) {
    writer.line();
    references = [];
    writer.resetNames();
    if (fragment.kind === "root") {
      writer.open(`function $s${fragment.index}($container: HTMLElement) {`);
      const only = fragment.nodes[0];
      if (fragment.nodes.length === 1 && only !== undefined && only.kind === "list") {
        setupList(only, "$container");
      } else setupSequence(fragment.nodes, "$container.firstChild");
    } else if (fragment.kind === "item") {
      writer.open(`function $s${fragment.index}($el: HTMLElement) {`);
      setupElement(fragment.nodes[0] as TElement, "$el");
    } else {
      writer.open(`function $s${fragment.index}($first: ChildNode | null) {`);
      setupSequence(fragment.nodes, "$first");
    }
    returnReferences();
    writer.close();
  }
  for (const switchNode of switches) {
    const suffix = switchNode.id.slice(1);
    let code = "undefined";
    for (let index = switchNode.branches.length - 1; index >= 0; index--) {
      code = `$b === ${index} ? $s${switchNode.branches[index]!.index}($f) : ${code}`;
    }
    writer.line(`const $w${suffix} = ($b: number, $f: ChildNode | null) => ${code};`);
  }
  return referenceOf;
}

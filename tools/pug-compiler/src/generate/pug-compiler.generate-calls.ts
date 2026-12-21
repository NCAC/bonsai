/**
 * Calls between the functions of fragments: their parameters, and the
 * arguments a parent passes to a child for the variables it inherits.
 */
import type { TFragment, TSwitch } from "../pug-compiler.representation.types";

export const stringLiteral = (value: string): string => JSON.stringify(value);

/** Parameter declarations of a fragment. */
export const signature = (fragment: TFragment): string =>
  ["$data: TData", ...fragment.params.map((parameter) => `${parameter.id}: ${parameter.type}`)]
    .join(", ");

/** Arguments a parent (evaluated as `$v`) passes to a child for the variables it inherits. */
export const inherited = (parent: TFragment, child: TFragment): string[] => {
  const ownParameters = child.kind === "item" ? child.params.slice(0, -2) : child.params;
  return [
    "$data",
    ...ownParameters.map((parameter) => (parent.locals.some((local) => local.id === parameter.id)
      ? `$v[${stringLiteral(parameter.id)}]`
      : parameter.id)
    )
  ];
};

/** Tuple type of the inherited arguments of a child. */
export const inheritedTypes = (child: TFragment): string =>
  `[${
    [
      "TData",
      ...(child.kind === "item" ? child.params.slice(0, -2) : child.params).map((parameter) =>
        parameter.type
      )
    ].join(", ")
  }]`;

/** Expression creating the branch `branch` of a switch, or `null`. */
export const branchCreate = (
  fragment: TFragment,
  node: TSwitch,
  branch: string
): string => {
  let code = "null";
  for (let index = node.branches.length - 1; index >= 0; index--) {
    const switchBranch = node.branches[index]!;
    code = `${branch} === ${index} ? $c${switchBranch.index}(${
      inherited(fragment, switchBranch).join(", ")
    }) : ${code}`;
  }
  return code;
};

/** Arguments of the evaluator of a fragment, from its own parameters. */
export const evaluatorArguments = (fragment: TFragment): string =>
  [
    "$data",
    ...fragment.params.map((parameter) => parameter.id)
  ].join(", ");

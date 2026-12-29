/**
 * Mixin calls, inlined: the parameters become locals of the calling
 * fragment under unique names, and the body is walked in their environment.
 */
import typescript from "typescript";
import type { TNode } from "../pug-compiler.representation.types";
import type { TPugMixinNode } from "../pug/pug.types";
import type { TContext, TPending, TRepresentationState } from "./pug-compiler.representation-state";
import { walk } from "./pug-compiler.representation-walk";

export const mixinCall = (
  node: TPugMixinNode,
  context: TContext,
  out: TNode[],
  pending: TPending
): void => {
  const { state } = context;
  const definition = state.definitions.get(node.name);
  if (definition === undefined) {
    return state.fail(
      "UNKNOWN_MIXIN",
      `Unknown mixin "${node.name}".`,
      node
    );
  }
  if (context.mixins.includes(node.name)) {
    state.fail(
      "RECURSIVE_MIXIN",
      `Mixin "${node.name}" calls itself: recursion is not supported.`,
      node
    );
  }
  if (node.attrs.length > 0) {
    state.fail(
      "MIXIN_ATTRIBUTES",
      "Attributes on a mixin call (+m()(…)) are not supported: pass them as arguments.",
      node
    );
  }
  const params = mixinParams(state, definition);
  const args = mixinArguments(state, node);
  if (args.length > params.length) {
    state.fail(
      "MIXIN_ARGUMENTS",
      `Mixin "${node.name}" takes ${params.length} argument(s), ${args.length} given.`,
      node
    );
  }
  const environment = new Map<string, string>();
  const available = [...context.available];
  params.forEach((parameter, index) => {
    const argument = args[index];
    const compiled = argument === undefined
      ? { code: "undefined", references: new Set<string>(), fields: new Set<string>() }
      : state.compile(
        argument,
        context,
        node
      );
    const id = state.unique(parameter);
    context.fragment.locals.push({
      id,
      code: compiled.code,
      references: compiled.references,
      fields: compiled.fields
    });
    for (const field of compiled.fields) context.fragment.fields.add(field);
    environment.set(parameter, id);
    available.push({ id, type: `ReturnType<typeof $e${context.fragment.index}>["${id}"]` });
  });
  const inner: TContext = {
    state,
    fragment: context.fragment,
    environment: environment,
    available,
    mixins: [...context.mixins, node.name],
    caller: { block: node.block ?? null, environment: context.environment, outer: context.caller }
  };
  walk(
    definition.block.nodes,
    inner,
    out,
    pending
  );
};

const mixinParams = (state: TRepresentationState, definition: TPugMixinNode): string[] => {
  const raw = (definition.args ?? "").trim();
  if (raw === "") return [];
  const names = raw.split(",").map((entry) => entry.trim());
  for (const name of names) {
    if (!/^[A-Za-z_$][\w$]*$/.test(name)) {
      state.fail(
        "MIXIN_PARAMS",
        `Mixin "${definition.name}": parameters must be plain names (no default, no rest): "${name}".`,
        definition
      );
    }
  }
  return names;
};

const mixinArguments = (state: TRepresentationState, node: TPugMixinNode): string[] => {
  const raw = (node.args ?? "").trim();
  if (raw === "") return [];
  const call = splitArguments(raw);
  if (call === null) {
    return state.fail(
      "EXPRESSION",
      `Invalid mixin arguments: ${raw}`,
      node
    );
  }
  return call;
};

/** Arguments of a call `f(<raw>)`, as source texts; `null` if it does not parse. */
function splitArguments(raw: string): string[] | null {
  const text = `f(${raw}\n);`;
  const file = typescript.createSourceFile(
    "args.ts",
    text,
    typescript.ScriptTarget.Latest,
    true,
    typescript.ScriptKind.TS
  );
  const diagnostics =
    (file as unknown as { parseDiagnostics: readonly typescript.Diagnostic[] }).parseDiagnostics;
  const statement = file.statements[0];
  if (
    diagnostics.length > 0 || file.statements.length !== 1 || statement === undefined ||
    !typescript.isExpressionStatement(statement)
  ) return null;
  const call = statement.expression;
  if (!typescript.isCallExpression(call)) return null;
  return call.arguments.map((argument) => text.slice(argument.getStart(), argument.getEnd()));
}

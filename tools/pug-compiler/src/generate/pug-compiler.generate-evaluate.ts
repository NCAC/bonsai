/**
 * `$eF`, the evaluator of each fragment (every dynamic value from its
 * parameters), and `$kF`, the key of an item computed without the index.
 */
import type { TLocal, TTemplateRepresentation } from "../pug-compiler.representation.types";
import type { CodeWriter } from "./pug-compiler.code-writer.class";
import { signature, stringLiteral } from "./pug-compiler.generate-calls";

export function generateEvaluators(
  representation: TTemplateRepresentation,
  writer: CodeWriter
): void {
  const declareFields = (fields: ReadonlySet<string>): void => {
    if (fields.size > 0) writer.line(`const { ${[...fields].sort().join(", ")} } = $data;`);
  };
  const declareLocals = (locals: readonly TLocal[]): void => {
    for (const local of locals) writer.line(`const ${local.id} = ${local.code};`);
  };
  for (const fragment of representation.fragments) {
    writer.line();
    writer.open(`const $e${fragment.index} = (${signature(fragment)}) => {`);
    const fields = new Set(fragment.fields);
    for (const local of fragment.locals) for (const field of local.fields) fields.add(field);
    declareFields(fields);
    declareLocals(fragment.locals);
    const entries = [
      ...fragment.slots.map((slot) => `${slot.id}: ${slot.code}`),
      ...fragment.locals.map((local) => `${stringLiteral(local.id)}: ${local.id}`)
    ];
    if (entries.length === 0) writer.line("return {};");
    else {
      writer.open("return {");
      entries.forEach((entry, index) =>
        writer.line(entry + (index < entries.length - 1 ? "," : ""))
      );
      writer.close("};");
    }
    writer.close("};");
    if (fragment.key !== null) {
      const params = fragment.params.slice(0, -1);
      writer.open(
        `const $k${fragment.index} = (${
          [
            "$data: TData",
            ...params.map((parameter) => `${parameter.id}: ${parameter.type}`)
          ].join(", ")
        }): string => {`
      );
      declareFields(fragment.key.fields);
      declareLocals(fragment.key.locals);
      writer.line(`return $text(${fragment.key.code});`);
      writer.close("};");
    }
  }
}

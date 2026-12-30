/** Types de l'API d'analyse de `@rocss/rocs`, publiée sans déclarations. */
declare module "@rocss/rocs" {
  export type TRocsIssue = {
    readonly rule: string;
    readonly severity: "error" | "warning";
    readonly message: string;
    readonly line: number;
    readonly context: string;
  };
  export function analyzeHtml(content: string, filePath: string): TRocsIssue[];
  export function analyzeScss(content: string, filePath: string): TRocsIssue[];
}

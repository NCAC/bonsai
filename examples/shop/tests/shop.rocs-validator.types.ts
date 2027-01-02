/** Types of the analysis API of `@rocss/rocs`, published without declarations. */
declare module "@rocss/rocs" {
  /** A problem found by the validator, with its rule and its place. */
  export type TRocsIssue = {
    readonly rule: string;
    readonly severity: "error" | "warning";
    readonly message: string;
    readonly line: number;
    readonly context: string;
  };
  /** Checks an HTML document against the rules R01 to R09. */
  export function analyzeHtml(content: string, filePath: string): TRocsIssue[];
  /** Checks a stylesheet against the same rules. */
  export function analyzeScss(content: string, filePath: string): TRocsIssue[];
}

import { MODES, NATURES, STATES } from "./invariants.constants";

export type TPrinciple = {
  id: string;
  titre: string;
  enonce: string;
  meta?: boolean;
  "question-ouverte"?: string;
};

export type TLine = {
  id: string;
  nature: (typeof NATURES)[number];
  parents: string[];
  roles?: string[];
  alias?: string[];
  enonce: string;
  why?: string;
  mode: (typeof MODES)[number] | null;
  state: (typeof STATES)[number] | null;
  proofs?: string[];
};

/**
 * Shape of a record as written in `P*.yaml`. The YAML keys stay in French
 * (they are part of the documented format, see docs/guides/INVARIANTS.md);
 * the script works on `TLine`. The mapping is explicit so that a rename on
 * either side cannot silently turn a field into `undefined`.
 */
export type TRawLine = {
  id: string;
  nature: TLine["nature"];
  parents: string[];
  roles?: string[];
  alias?: string[];
  enonce: string;
  pourquoi?: string;
  mode: TLine["mode"];
  etat: TLine["state"];
  preuves?: string[];
};

/** The registry read from `docs/invariants/`. */
export type TRegistry = {
  principles: TPrinciple[];
  /** Branch files `P<n>.yaml`, in principle order. */
  branches: string[];
  lines: TLine[];
  /** YAML comments attached to each line (indented `#` lines inside its entry). */
  remarks: Map<string, string[]>;
};

/** Test files citing a line, split by kind of test. */
export type TCitation = { typeTests: Set<string>; runtimeTests: Set<string> };

/** Problems found along the run; any error fails it. */
export type TReport = { errors: string[]; warnings: string[] };

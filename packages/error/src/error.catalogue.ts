import { DOMAIN_ERRORS } from "./catalogue/error.catalogue-domain";
import { HOST_ERRORS } from "./catalogue/error.catalogue-host";
import { KERNEL_ERRORS } from "./catalogue/error.catalogue-kernel";
import { VIEW_ERRORS } from "./catalogue/error.catalogue-view";
import type { TErrorEntry } from "./error.catalogue.types";

/**
 * Catalogue of the errors of the framework (ADR-42): every code a
 * `BonsaiError` may carry, with its rule and its remedy. The reference page
 * `docs/spec/reference/erreurs.md` is generated from it (`pnpm errors`).
 */
export const ERROR_CATALOGUE = {
  ...KERNEL_ERRORS,
  ...DOMAIN_ERRORS,
  ...HOST_ERRORS,
  ...VIEW_ERRORS
} as const satisfies Record<string, TErrorEntry>;

/** A code of the catalogue: a `BonsaiError` carries no other. */
export type TBonsaiErrorCode = keyof typeof ERROR_CATALOGUE;

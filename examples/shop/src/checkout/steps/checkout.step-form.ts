/** Ce que partagent les formulaires des étapes : leur contrat d'interface et leurs champs. */
import { type TUIContract, ui } from "@bonsai/core";

/**
 * Un formulaire d'étape : une clé pour tous ses champs (`data-field`), sa soumission, ses erreurs.
 */
export const formUi = {
  field: ui<HTMLInputElement>()(["input"], { data: ["field"], capture: ["value"] }),
  form: ui<HTMLFormElement>()(["submit"], { cancelDefault: ["submit"] }),
  errors: ui<HTMLElement>()([])
} satisfies TUIContract;
/** Les éléments d'un formulaire, désignés par les classes ROCS de son Bloc. */
export const formElements = (block: string) => ({
  field: `.${block}-input`,
  form: `.${block}`,
  errors: `.${block}-errors`
});

/**
 * Un champ : son libellé (`Bloc-field`) et sa saisie (`Bloc-input`) ;
 * `data-field` est une prise JavaScript.
 */
export const input = (
  block: string,
  field: string,
  label: string
): string =>
  `<label class="${block}-field">${label} ` +
  `<input class="${block}-input" type="text" name="${field}" data-field="${field}"></label>`;

/** A single ASCII letter. */
type TLetter =
  | "a"
  | "b"
  | "c"
  | "d"
  | "e"
  | "f"
  | "g"
  | "h"
  | "i"
  | "j"
  | "k"
  | "l"
  | "m"
  | "n"
  | "o"
  | "p"
  | "q"
  | "r"
  | "s"
  | "t"
  | "u"
  | "v"
  | "w"
  | "x"
  | "y"
  | "z"
  | "A"
  | "B"
  | "C"
  | "D"
  | "E"
  | "F"
  | "G"
  | "H"
  | "I"
  | "J"
  | "K"
  | "L"
  | "M"
  | "N"
  | "O"
  | "P"
  | "Q"
  | "R"
  | "S"
  | "T"
  | "U"
  | "V"
  | "W"
  | "X"
  | "Y"
  | "Z";

/** A single lowercase ASCII letter. */
type TLowercaseLetter = Lowercase<TLetter>;

/**
 * True if `TText` consists only of letters (a–z or A–Z).
 * `""` is considered valid (terminal case of the recursion).
 */
type AllLetters<TText extends string> = TText extends "" ? true
  : TText extends `${infer Head}${infer Tail}` ? Head extends TLetter ? AllLetters<Tail>
    : false
  : false;

/**
 * Flat camelCase — lowercase first letter, letters only afterwards.
 *
 * Returns `TName` if it is camelCase, `never` otherwise. Designed for use in a
 * mapped type to reject non-conforming keys at compile time (typically the
 * keys of an application manifest, ADR-08).
 *
 * | Input           | Result          |
 * | --------------- | --------------- |
 * | `"cart"`        | `"cart"`        |
 * | `"userProfile"` | `"userProfile"` |
 * | `"Cart"`        | `never`         |
 * | `"my-cart"`     | `never`         |
 * | `"my_cart"`     | `never`         |
 * | `"cart2"`       | `never`         |
 * | `""`            | `never`         |
 *
 * If digits after the first letter ever need to be allowed, add a new
 * variant (`CamelCaseAlphanumeric<TName>`) rather than widening this type, to
 * keep the "letters only" guarantee for existing callers.
 */
export type CamelCase<TName extends string> = TName extends `${infer First}${infer Rest}`
  ? First extends TLowercaseLetter ? AllLetters<Rest> extends true ? TName
    : never
  : never
  : never;

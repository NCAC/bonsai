/**
 * Test — navigation and history adapter on the kernel (lot M6.3a)
 *
 * The probe of `drive` plays the user interface: a Command it addresses is a
 * reaction to an independent fact, so it has the right to command (D18).
 *
 * @jest-environment jsdom
 */

import { canonicalLocation, parseLocation, serializeRoute } from "@bonsai/router";
import { describe, expect, it } from "@jest/globals";

describe("Locations", () => {
  it("parse and serialize in one canonical form", () => {
    expect(parseLocation("/products/42?tab=2&x=1#top")).toEqual({
      path: "/products/42",
      query: { tab: "2", x: "1" },
      hash: "#top"
    });
    expect(serializeRoute({ path: "/a", query: {}, hash: "" })).toBe("/a");
    expect(canonicalLocation("/a?b=1#")).toBe("/a?b=1");
  });
  it("refuses what is not a location of the application", () => {
    for (const bad of ["products", "//evil.example/x", "https://evil.example/", ""]) {
      expect(() => parseLocation(bad)).toThrow(/not a location/);
    }
  });
});

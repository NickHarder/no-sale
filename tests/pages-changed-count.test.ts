/** The guard on the stored count: anything but a whole, non-negative number reads as none. */
import { describe, expect, it } from "vitest";

import { pagesChangedCountFrom } from "../src/pages-changed-count.ts";

describe("pagesChangedCountFrom", () => {
  it("reads a stored whole count as it is", () => {
    expect(pagesChangedCountFrom(12)).toBe(12);
  });

  it("reads nothing stored as none", () => {
    expect(pagesChangedCountFrom(undefined)).toBe(0);
  });

  it("reads a value that is not a count as none, rather than adding to it", () => {
    for (const notACount of ["12", -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, null, {}]) {
      expect(pagesChangedCountFrom(notACount)).toBe(0);
    }
  });
});

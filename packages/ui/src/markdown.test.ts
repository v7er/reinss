import { describe, expect, it } from "vitest";
import { stripDuplicateHeading } from "./markdown.js";

describe("stripDuplicateHeading", () => {
  it("drops an h1 that repeats the title", () => {
    expect(stripDuplicateHeading("# Refunds\n\nRefunds write first.", "Refunds")).toBe(
      "Refunds write first.",
    );
  });

  it("keeps an h1 that differs from the title", () => {
    const body = "# Context\n\nRefunds write first.";
    expect(stripDuplicateHeading(body, "Refunds")).toBe(body);
  });

  it("handles a body that is only the h1", () => {
    expect(stripDuplicateHeading("# Refunds", "Refunds")).toBe("");
  });
});

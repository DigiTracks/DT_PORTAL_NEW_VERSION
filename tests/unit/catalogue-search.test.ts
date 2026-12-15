import { describe, expect, it } from "vitest";
import { catalogueSearchTokens, matchesCatalogueQuery } from "../../packages/ui/src/lib/catalogue-search.ts";

const mindone = "mindone MIND ONE Free, focused interview practice /products/mindone/ Education Web";
const vertex = "vertex Vertex Project and procurement management /products/vertex/ Procurement Self-hosted";

describe("catalogue search", () => {
  it("finds a product by id when the display name contains a space", () => {
    expect(matchesCatalogueQuery("mindone", mindone)).toBe(true);
    expect(matchesCatalogueQuery("MIND ONE", mindone)).toBe(true);
  });

  it("matches words from a product route and hyphenated names", () => {
    expect(matchesCatalogueQuery("products mindone", mindone)).toBe(true);
    expect(matchesCatalogueQuery("selfhosted", "self-hosted")).toBe(true);
  });

  it("requires every meaningful token", () => {
    expect(matchesCatalogueQuery("procurement software", vertex)).toBe(true);
    expect(matchesCatalogueQuery("procurement software", "vertex sourcing")).toBe(false);
  });

  it("drops generic catalogue nouns when a specific term is present", () => {
    expect(catalogueSearchTokens("procurement software")).toEqual(["procurement"]);
    expect(matchesCatalogueQuery("software", "anything")).toBe(true);
  });

  it("returns every product for an empty query and nothing for an unknown term", () => {
    expect(matchesCatalogueQuery("", mindone)).toBe(true);
    expect(matchesCatalogueQuery("zzzz", mindone)).toBe(false);
  });
});

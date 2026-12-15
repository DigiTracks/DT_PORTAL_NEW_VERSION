const genericCatalogueTerms = new Set([
  "app",
  "apps",
  "platform",
  "platforms",
  "product",
  "products",
  "service",
  "services",
  "software",
  "solution",
  "solutions",
  "system",
  "systems",
  "tool",
  "tools"
]);

export function normaliseCatalogueSearch(value: string) {
  return value.toLowerCase().replace(/[\s/_-]+/g, " ").trim();
}

export function catalogueSearchTokens(query: string) {
  const tokens = normaliseCatalogueSearch(query).split(" ").filter(Boolean);
  const specificTokens = tokens.filter((token) => !genericCatalogueTerms.has(token));
  return [...new Set(specificTokens.length > 0 ? specificTokens : tokens)];
}

export function matchesCatalogueQuery(query: string, searchable: string) {
  const tokens = catalogueSearchTokens(query);
  if (tokens.length === 0 || tokens.every((token) => genericCatalogueTerms.has(token))) return true;
  const haystack = normaliseCatalogueSearch(searchable);
  const compactHaystack = haystack.replaceAll(" ", "");
  return tokens.every((token) => haystack.includes(token) || compactHaystack.includes(token));
}

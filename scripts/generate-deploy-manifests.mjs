import fs from "node:fs";
import path from "node:path";
import { origins, validateRouteRegistry } from "../packages/seo/src/routes.ts";
import { routeRegistry } from "../packages/seo/src/index.ts";
import { validateRedirects } from "../packages/seo/src/redirects.ts";

const root = path.resolve(import.meta.dirname, "..");
const routeErrors = validateRouteRegistry(routeRegistry);
if (routeErrors.length > 0) {
  throw new Error(`Invalid route registry:\n${routeErrors.join("\n")}`);
}

function hasFileExtension(pathname) {
  return /\.[a-z0-9]{1,16}$/i.test(pathname.replace(/\/$/, ""));
}

function isTechnicalPath(pathname) {
  return pathname === "/api"
    || pathname.startsWith("/api/")
    || pathname.startsWith("/_")
    || hasFileExtension(pathname);
}

const routeRules = routeRegistry
  .filter((route) => route.redirectTo && !route.hashRoute && !isTechnicalPath(route.path))
  .map((route) => ({
    origin: route.origin,
    from: route.path,
    to: route.redirectTo,
    permanent: true
  }));

for (const rule of routeRules) {
  if (hasFileExtension(rule.from) || rule.from === "/api" || rule.from.startsWith("/api/")) {
    throw new Error(`Refusing to shadow a file or API path with a redirect: ${rule.origin} ${rule.from}`);
  }
}

const technicalSlashRules = origins.flatMap((origin) =>
  ["/favicon.ico", "/sitemap.xml", "/robots.txt"].map((pathname) => ({
    origin: origin.id,
    from: `${pathname}/`,
    to: `${origin.origin}${pathname}`,
    permanent: true
  }))
);
const rules = [...routeRules, ...technicalSlashRules];

const redirectErrors = validateRedirects(rules);
if (redirectErrors.length > 0) {
  throw new Error(`Invalid redirects:\n${redirectErrors.join("\n")}`);
}

const artifactDirectory = path.join(root, "artifacts", "deploy-manifests");
fs.mkdirSync(artifactDirectory, { recursive: true });

const manifest = {
  format: "cloudflare-pages-redirects-v1",
  generatedAt: new Date().toISOString(),
  ruleCount: rules.length,
  origins: origins.map((origin) => ({
    id: origin.id,
    origin: origin.origin,
    trailingSlash: origin.trailingSlash,
    file: `apps/${origin.id}/public/_redirects`,
    rules: rules.filter((rule) => rule.origin === origin.id)
  }))
};

for (const origin of manifest.origins) {
  const destination = path.join(root, origin.file);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  const lines = origin.rules
    .slice()
    .sort((left, right) => right.from.length - left.from.length || left.from.localeCompare(right.from))
    .map((rule) => `${rule.from} ${rule.to} 301`);
  fs.writeFileSync(destination, `${lines.join("\n")}\n`);
}

fs.writeFileSync(path.join(artifactDirectory, "redirects.json"), `${JSON.stringify(manifest, null, 2)}\n`);
fs.writeFileSync(path.join(root, "inventories", "deploy-manifests.json"), `${JSON.stringify(manifest, null, 2)}\n`);

console.log(JSON.stringify({
  ruleCount: manifest.ruleCount,
  perOrigin: Object.fromEntries(manifest.origins.map((origin) => [origin.id, origin.rules.length]))
}, null, 2));

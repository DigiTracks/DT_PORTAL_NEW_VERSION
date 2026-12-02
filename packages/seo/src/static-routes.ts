import type { OriginId, RouteRecord } from "./routes.ts";

export function isFileRoute(route: RouteRecord): boolean {
  const pathname = route.path.replace(/\/$/, "");
  return /\.[a-z0-9]{1,16}$/i.test(pathname)
    || pathname === "/api"
    || pathname.startsWith("/api/");
}

const handAuthoredPages = new Set([
  "portal:/resources/",
  "learn:/privacy/",
  "learn:/terms/"
]);

export function staticPageRoutes(origin: OriginId, routes: readonly RouteRecord[]): RouteRecord[] {
  return routes.filter((route) => route.origin === origin
    && route.path !== "/"
    && !route.redirectTo
    && !route.hashRoute
    && (route.routeClass === "public-seo" || route.routeClass === "public-utility")
    && !isFileRoute(route)
    && !handAuthoredPages.has(`${origin}:${route.path}`));
}

export function originRedirects(origin: OriginId, routes: readonly RouteRecord[]): Record<string, string> {
  return Object.fromEntries(routes
    .filter((route) => route.origin === origin && route.redirectTo && !route.hashRoute)
    .map((route) => [route.path, route.redirectTo!]));
}

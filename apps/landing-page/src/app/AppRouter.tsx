import { BrowserRouter, useRoutes } from "react-router";
import { BASE_URL } from "../lib/urls";
import { routes } from "../routes";

/**
 * GitHub Pages has no SPA rewrite, so `index.html`, `today/index.html` and
 * `ramadan/index.html` stay real static entries — a cold hit on any of them must return a genuine 200,
 * not a 404-then-redirect flash in front of a push notification or a PWA
 * launch. All load this same router; `basename` is Vite's `base` so routes
 * in routes.tsx can match plain paths.
 */
function RouteTree() {
  return useRoutes(routes);
}

export function AppRouter() {
  return (
    <BrowserRouter basename={BASE_URL}>
      <RouteTree />
    </BrowserRouter>
  );
}

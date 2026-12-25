import type { RouteObject } from "react-router";
import { RootLayout } from "./app/RootLayout";
import { LandingPage } from "./pages/landing/LandingPage";
import { RamadanPage } from "./pages/ramadan/RamadanPage";
import { TodayPage } from "./pages/today/TodayPage";

/**
 * Paths relative to the router's basename — for <Link to>, not <a href>.
 * The others keep the trailing slash so they match the canonical URLs used
 * everywhere outside this router: the sitemap, OG tags, the manifest's
 * start_url, and the push notification's click target.
 */
export const HOME_ROUTE = "/";
export const TODAY_ROUTE = "/today/";
export const RAMADAN_ROUTE = "/ramadan/";

/**
 * The one place a page is registered. Every route is eagerly imported rather
 * than lazy — the static HTML entries (index.html, today/index.html,
 * ramadan/index.html) all load this same module, so Vite emits one shared chunk and there is no route
 * left to defer without adding a round trip to whichever page loaded first.
 */
export const routes: RouteObject[] = [
  {
    element: <RootLayout />,
    children: [
      { path: HOME_ROUTE, element: <LandingPage /> },
      { path: TODAY_ROUTE, element: <TodayPage /> },
      { path: RAMADAN_ROUTE, element: <RamadanPage /> },
    ],
  },
];

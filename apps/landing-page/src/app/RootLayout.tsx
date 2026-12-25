import { useLayoutEffect } from "react";
import { Outlet, useLocation, useNavigationType } from "react-router";

/**
 * Every page carries its own document title and meta through
 * `useDocumentLocale` — see LandingPage and TodayPage — because each has its
 * own title, description, and OG copy. This layout holds only what a browser
 * does for separate pages: a followed link opens at the top. Going back is left
 * to the browser, which returns to where the reader was.
 */
export function RootLayout() {
  const { key } = useLocation();
  const navigationType = useNavigationType();

  useLayoutEffect(() => {
    if (navigationType === "PUSH") window.scrollTo({ top: 0, behavior: "instant" });
  }, [key, navigationType]);

  return <Outlet />;
}

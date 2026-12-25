import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import "./index.css";
import "./i18n";
import { AppRouter } from "./app/AppRouter";
import { queryClient } from "./app/queryClient";
import { nameSavedPlace } from "./lib/place-names";

const root = document.getElementById("root");
if (!root) throw new Error("Missing application root");

// index.html and the index.html in each page's folder load this same entry, so
// the pages share one router, one Query client, and one JS chunk — see
// AppRouter's comment for why the HTML files still exist as static entries.
createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AppRouter />
    </QueryClientProvider>
  </StrictMode>
);

void nameSavedPlace();

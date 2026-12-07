"use client";

import { useEffect } from "react";

/**
 * Gives a view change inside a page (a list, a project) its own history entry,
 * so the browser's back button (or the phone's) returns to the previous view.
 */
export function pushViewUrl(path: string, search: string) {
  const { pathname, search: current } = window.location;
  if (pathname.startsWith(path) && current !== search) window.history.pushState(null, "", path + search);
}

/**
 * Keeps a page's view and its URL query in step. On arrival, a query in the URL
 * (reload, shared link) wins; otherwise the URL takes the view last shown.
 * Back / forward re-read it. `apply` and `currentSearch` must be stable.
 */
export function useViewUrl(path: string, apply: (search: string) => void, currentSearch: () => string) {
  useEffect(() => {
    if (window.location.search) apply(window.location.search);
    else window.history.replaceState(null, "", path + currentSearch());

    const onPop = () => {
      if (window.location.pathname.startsWith(path)) apply(window.location.search);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [path, apply, currentSearch]);
}

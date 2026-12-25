"use client";

import { useEffect } from "react";

/** For a page that streams in: on arrival from a link such as /services/x#book, the #book part is not there yet, so nothing scrolls to it. */
export function ScrollToHash() {
  useEffect(() => {
    if (window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, []);
  return null;
}

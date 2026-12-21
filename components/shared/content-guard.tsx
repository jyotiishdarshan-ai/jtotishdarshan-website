"use client";

import { ShieldAlert } from "lucide-react";
import { useEffect, useState } from "react";

const isField = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName));

/** Blocked shortcuts: F12, view source, save, print, and every DevTools panel shortcut on Windows, Linux and Mac. */
function isBlockedKey(e: KeyboardEvent) {
  const key = e.key.toLowerCase();
  const mod = e.ctrlKey || e.metaKey;
  if (key === "f12") return true;
  if (mod && (e.shiftKey || e.altKey) && ["i", "j", "c", "k", "e", "m"].includes(key)) return true;
  if (mod && ["u", "s", "p"].includes(key)) return true;
  return false;
}

/**
 * Makes course pages hard to inspect or copy: no right-click menu, no text selection or dragging,
 * DevTools shortcuts do nothing, and when docked DevTools are detected the page is hidden and
 * videos pause. A determined person can still get around this in the browser, so it deters,
 * it does not guarantee: the real protection is that videos are only sent to enrolled students.
 */
export function ContentGuard({ children }: { children: React.ReactNode }) {
  const [devtools, setDevtools] = useState(false);

  useEffect(() => {
    const block = (e: Event) => {
      if (!isField(e.target)) e.preventDefault();
    };
    const onKey = (e: KeyboardEvent) => {
      if (isBlockedKey(e)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    document.addEventListener("contextmenu", block);
    document.addEventListener("copy", block);
    document.addEventListener("cut", block);
    document.addEventListener("dragstart", block);
    document.addEventListener("selectstart", block);
    window.addEventListener("keydown", onKey, true);

    // Docked DevTools take space from one side of the window only. Zooming changes both sides, so it is not mistaken for DevTools.
    const touch = window.matchMedia("(pointer: coarse)").matches;
    const check = () => {
      if (touch) return;
      const wide = window.outerWidth - window.innerWidth > 160;
      const tall = window.outerHeight - window.innerHeight > 200;
      const open = wide !== tall && document.visibilityState === "visible";
      setDevtools((was) => {
        if (was !== open) window.dispatchEvent(new CustomEvent("content-guard", { detail: open }));
        return open;
      });
    };
    check();
    const timer = setInterval(check, 1000);
    window.addEventListener("resize", check);

    return () => {
      document.removeEventListener("contextmenu", block);
      document.removeEventListener("copy", block);
      document.removeEventListener("cut", block);
      document.removeEventListener("dragstart", block);
      document.removeEventListener("selectstart", block);
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("resize", check);
      clearInterval(timer);
    };
  }, []);

  return (
    <>
      <div className="select-none [-webkit-touch-callout:none]" style={devtools ? { visibility: "hidden" } : undefined}>{children}</div>
      {devtools && (
        <div role="alertdialog" aria-label="Developer tools are open" className="fixed inset-0 z-[100] flex items-center justify-center bg-background p-6 text-center">
          <div className="max-w-md">
            <ShieldAlert className="mx-auto size-12 text-primary" strokeWidth={1.5} aria-hidden="true" />
            <h2 className="mt-4 text-2xl">Please close developer tools</h2>
            <p className="mt-2 text-muted-foreground">Course content is protected. Close the developer tools panel to continue watching.</p>
          </div>
        </div>
      )}
    </>
  );
}

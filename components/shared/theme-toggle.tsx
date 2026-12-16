"use client";

import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Both icons are in the page and CSS picks one, so nothing flickers while the page loads. */
export function ThemeToggle({ className }: { className?: string }) {
  function toggle() {
    const dark = document.documentElement.classList.toggle("dark");
    try {
      localStorage.theme = dark ? "dark" : "light";
    } catch {
      // Private browsing: the choice lasts for this page only
    }
  }
  return (
    <Button type="button" variant="ghost" size="icon" onClick={toggle} aria-label="Switch between light and dark theme" className={className}>
      <Moon className="dark:hidden" />
      <Sun className="hidden dark:block" />
    </Button>
  );
}

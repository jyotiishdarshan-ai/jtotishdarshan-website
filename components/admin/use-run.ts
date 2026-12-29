"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { actionError } from "@/lib/action-error";
import type { ActionResult } from "@/types";

/** Runs a server action from a button and reports the result in a toast. */
export function useRun() {
  const [busy, start] = useTransition();
  const run = (action: () => Promise<ActionResult<unknown>>, after?: () => void) =>
    start(async () => {
      const result = await action().catch((error: unknown) => ({ ok: false as const, error: actionError(error) }));
      if (!result.ok) return void toast.error(result.error);
      toast.success(result.message);
      after?.();
    });
  return { busy, run };
}

import "server-only";
import type { ZodType } from "zod";
import { assertAdmin, NotAllowedError } from "@/lib/session";
import type { ActionResult } from "@/types";

type Failure = { ok: false; error: string; fieldErrors?: Record<string, string> };
export const fail = (error: string, fieldErrors?: Record<string, string>): Failure => ({ ok: false, error, fieldErrors });
export const done = <T>(data: T, message?: string): ActionResult<T> => ({ ok: true, data, message });

/** Validates input from the browser. Field errors use dotted paths, which React Hook Form understands. */
export function parseInput<T>(schema: ZodType<T>, input: unknown): { ok: true; data: T } | Failure {
  const result = schema.safeParse(input);
  if (result.success) return { ok: true, data: result.data };
  const fieldErrors: Record<string, string> = {};
  for (const issue of result.error.issues) fieldErrors[issue.path.join(".")] ??= issue.message;
  return fail("Some fields need attention.", fieldErrors);
}

type MongoError = { code?: number; keyPattern?: Record<string, unknown> };
const isDuplicate = (e: unknown): e is MongoError => (e as MongoError)?.code === 11000;

/** Every admin action goes through here: role check first, then errors become readable messages. */
export async function adminAction<T>(run: () => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  try {
    await assertAdmin();
    return await run();
  } catch (error) {
    if (error instanceof NotAllowedError) return fail(error.message);
    if (isDuplicate(error)) {
      const field = Object.keys(error.keyPattern ?? {}).pop() ?? "slug";
      const message = field === "email" ? "An account with this email already exists." : "Another item already uses this URL slug.";
      return fail(message, { [field]: message });
    }
    console.error("[admin action]", error);
    return fail("Something went wrong on the server. Nothing was saved. Please try again.");
  }
}

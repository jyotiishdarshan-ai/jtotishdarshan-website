"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type DefaultValues, type FieldValues, type Path, type Resolver } from "react-hook-form";
import { toast } from "sonner";
import type { ZodType } from "zod";
import { actionError } from "@/lib/action-error";
import type { ActionResult } from "@/types";

/** React Hook Form + Zod, sending valid data to a server action and showing its errors on the right fields. */
export function useActionForm<T extends FieldValues, R>({ schema, defaults, action, onDone, inlineErrors = false }: {
  schema: ZodType<T>;
  defaults: T;
  action: (data: T) => Promise<ActionResult<R>>;
  onDone: (data: R, message?: string) => void | Promise<void>;
  /** Keeps errors in the form, for <FormError /> to show, instead of a toast that disappears. */
  inlineErrors?: boolean;
}) {
  const form = useForm<T>({ resolver: zodResolver(schema as never) as unknown as Resolver<T>, defaultValues: defaults as DefaultValues<T> });
  const showError = (message: string) => void (inlineErrors ? form.setError("root", { message }) : toast.error(message));
  const submit = form.handleSubmit(
    async (data) => {
      let result: ActionResult<R>;
      try {
        result = await action(data);
      } catch (error) {
        showError(actionError(error));
        return;
      }
      if (result.ok) return onDone(result.data, result.message);
      showError(result.error);
      for (const [name, message] of Object.entries(result.fieldErrors ?? {})) form.setError(name as Path<T>, { message });
    },
    () => { if (!inlineErrors) toast.error("Some fields need attention."); },
  );
  return { form, submit, busy: form.formState.isSubmitting };
}

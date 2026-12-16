"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormProvider } from "react-hook-form";
import { toast } from "sonner";
import { createStudent, enrollStudent, resetStudentPassword, setStudentActive, unenrollStudent } from "@/actions/admin/people";
import { TextField, type Option } from "@/components/forms/fields";
import { useActionForm } from "@/components/forms/use-action-form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { resetPasswordSchema, studentSchema } from "@/lib/validations/forms";
import { Confirm } from "./confirm";
import { useRun } from "./use-run";

export function AddStudent() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { form, submit, busy } = useActionForm({
    schema: studentSchema,
    defaults: { name: "", email: "", phone: "", password: "" },
    action: createStudent,
    onDone: ({ id }, message) => { toast.success(message); setOpen(false); router.push(`/jyotish-admin/students/${id}`); },
  });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button><Plus /> Add student</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Add student</DialogTitle><DialogDescription>Choose a first password and share it with them. They can change it in their account.</DialogDescription></DialogHeader>
        <FormProvider {...form}>
          <form onSubmit={submit} noValidate className="grid gap-4">
            <TextField name="name" label="Name" required />
            <TextField name="email" label="Email" type="email" autoComplete="off" required />
            <TextField name="phone" label="Phone" type="tel" required />
            <TextField name="password" label="First password" autoComplete="off" hint="At least 8 characters" required />
            <Button type="submit" disabled={busy}>{busy ? "Adding…" : "Add student"}</Button>
          </form>
        </FormProvider>
      </DialogContent>
    </Dialog>
  );
}

export function EnrollIn({ student, courses }: { student: string; courses: Option[] }) {
  const [course, setCourse] = useState("");
  const { busy, run } = useRun();
  if (!courses.length) return <p className="text-muted-foreground">Already enrolled in every course.</p>;
  return (
    <div className="flex flex-wrap gap-2">
      <Select value={course} onValueChange={setCourse}>
        <SelectTrigger aria-label="Course" className="w-full sm:w-80"><SelectValue placeholder="Choose a course" /></SelectTrigger>
        <SelectContent>{courses.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}</SelectContent>
      </Select>
      <Button type="button" disabled={!course || busy} onClick={() => run(() => enrollStudent(student, course), () => setCourse(""))}>Enroll</Button>
    </div>
  );
}

export function Unenroll({ enrollment, course }: { enrollment: string; course: string }) {
  const { busy, run } = useRun();
  return (
    <Confirm title="Remove access?" text={`The student can no longer open "${course}". Their progress is kept in case you enroll them again.`} action="Remove access" onConfirm={() => run(() => unenrollStudent(enrollment))}>
      <Button type="button" variant="outline" size="sm" disabled={busy}>Remove</Button>
    </Confirm>
  );
}

export function ActiveToggle({ student, active }: { student: string; active: boolean }) {
  const { busy, run } = useRun();
  if (!active) return <Button type="button" variant="outline" disabled={busy} onClick={() => run(() => setStudentActive(student, true))}>Enable account</Button>;
  return (
    <Confirm title="Disable this account?" text="The student is logged out and cannot log in until you enable the account again." action="Disable account" onConfirm={() => run(() => setStudentActive(student, false))}>
      <Button type="button" variant="outline" disabled={busy}>Disable account</Button>
    </Confirm>
  );
}

export function ResetPassword({ student }: { student: string }) {
  const { form, submit, busy } = useActionForm({
    schema: resetPasswordSchema,
    defaults: { password: "" },
    action: (data) => resetStudentPassword(student, data),
    onDone: (_, message) => { toast.success(message); form.reset(); },
  });
  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid max-w-md gap-4">
        <TextField name="password" label="New password" autoComplete="off" hint="At least 8 characters" required />
        <Button type="submit" disabled={busy} className="w-fit">{busy ? "Saving…" : "Set password"}</Button>
      </form>
    </FormProvider>
  );
}

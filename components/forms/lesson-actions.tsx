"use client";

import { Check, Undo2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { markLesson } from "@/actions/learning";
import { Button } from "@/components/ui/button";

export function LessonActions({ courseId, lessonKey, done, nextHref }: { courseId: string; lessonKey: string; done: boolean; nextHref: string | null }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const mark = (complete: boolean) =>
    start(async () => {
      const result = await markLesson(courseId, lessonKey, complete);
      if (!result.ok) return void toast.error(result.error);
      if (complete && nextHref) router.push(nextHref);
      else if (complete) toast.success("Lesson done. You have reached the end of the course.");
      router.refresh();
    });
  return done ? (
    <Button variant="ghost" className="max-sm:w-full" disabled={busy} onClick={() => mark(false)}><Undo2 /> Mark as not done</Button>
  ) : (
    <Button variant="cta" size="lg" className="max-sm:w-full" disabled={busy} onClick={() => mark(true)}><Check /> {nextHref ? "Done, next lesson" : "Mark as done"}</Button>
  );
}

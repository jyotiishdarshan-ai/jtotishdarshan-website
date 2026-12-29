"use client";

import { ChevronDown, CirclePlay, Eye, FileText, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useFieldArray, useFormContext, useWatch } from "react-hook-form";
import { NumberField, SelectField, SwitchField, TextField } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { blankLesson } from "@/lib/blank";
import { formatMinutes, plural } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Lesson } from "@/lib/validations/content";
import { Confirm } from "./confirm";
import { MediaField } from "./media-field";
import { MonthField, MonthOverview, usePlanMonths } from "./month-plan-fields";
import { RichTextField } from "./rich-text-field";
import { SortableItem, SortableList } from "./sortable";

const VIDEO_SOURCES = [{ value: "none", label: "No video" }, { value: "link", label: "YouTube link (unlisted)" }, { value: "upload", label: "Upload a video" }];

function LessonDialog({ path, onClose }: { path: string; onClose: () => void }) {
  const { trigger } = useFormContext();
  const source = useWatch({ name: `${path}.videoSource` });
  const close = async () => { if (await trigger(path)) onClose(); };
  return (
    <Dialog open onOpenChange={(open) => !open && void close()}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader><DialogTitle>Lesson</DialogTitle><DialogDescription>Changes are kept when you close this window, and go live when you save the course.</DialogDescription></DialogHeader>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField name={`${path}.title`} label="Lesson title" required className="sm:col-span-2" />
          <NumberField name={`${path}.durationMinutes`} label="Length in minutes" step={1} />
          <SelectField name={`${path}.videoSource`} label="Video" options={VIDEO_SOURCES} />
          {source === "link" && <TextField name={`${path}.videoUrl`} label="YouTube link" placeholder="https://youtu.be/..." hint="Paste the link of an Unlisted YouTube video. Students watch it in a locked player: the YouTube link, logo and share buttons are hidden, and only enrolled students (or anyone, for a free preview) can load it." className="sm:col-span-2" />}
          {source === "upload" && <MediaField name={`${path}.video`} label="Video file" kind="video" isPrivate className="sm:col-span-2" />}
          <MediaField name={`${path}.pdf`} label="PDF notes" kind="pdf" isPrivate className="sm:col-span-2" />
          <RichTextField name={`${path}.content`} label="Text" compact className="sm:col-span-2" />
          <SwitchField name={`${path}.isPreview`} label="Free preview" hint="Anyone can open this lesson before enrolling." className="sm:col-span-2" />
        </div>
        <DialogFooter><Button type="button" onClick={() => void close()}>Done</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function LessonRow({ path, index, onEdit, onRemove }: { path: string; index: number; onEdit: () => void; onRemove: () => void }) {
  const lesson = useWatch({ name: path }) as Lesson | undefined;
  const { getFieldState, formState } = useFormContext();
  if (!lesson) return null;
  const invalid = getFieldState(path, formState).invalid;
  const title = lesson.title || "Untitled lesson";
  return (
    <div className="flex items-center gap-1">
      <button type="button" onClick={onEdit} className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-lg px-1 text-left hover:text-primary">
        <span className={cn("truncate", invalid && "text-destructive")}>{index + 1}. {title}</span>
        <span className="flex shrink-0 items-center gap-1.5 text-muted-foreground">
          {lesson.videoSource !== "none" && <CirclePlay className="size-3.5" aria-label="Has video" />}
          {lesson.pdf && <FileText className="size-3.5" aria-label="Has PDF" />}
          {lesson.isPreview && <Eye className="size-3.5" aria-label="Free preview" />}
          <span className="hidden text-xs sm:inline">{formatMinutes(lesson.durationMinutes)}</span>
        </span>
      </button>
      <Button type="button" variant="ghost" size="icon" aria-label={`Edit ${title}`} onClick={onEdit}><Pencil /></Button>
      <Confirm title="Delete this lesson?" text={`"${title}" will be removed when you save the course. Students lose their progress on it.`} action="Delete lesson" onConfirm={onRemove}>
        <Button type="button" variant="ghost" size="icon" aria-label={`Delete ${title}`}><Trash2 /></Button>
      </Confirm>
    </div>
  );
}

function ModuleCard({ path, index, months, onRemove }: { path: string; index: number; /** 0 without a monthly plan. */ months: number; onRemove: () => void }) {
  const { control, getFieldState, formState } = useFormContext();
  const { fields, append, remove, move } = useFieldArray({ control, name: `${path}.lessons`, keyName: "_row" });
  const title = useWatch({ name: `${path}.title` }) as string;
  const [open, setOpen] = useState(true);
  const [editing, setEditing] = useState<number | null>(null);
  const lessonsInvalid = getFieldState(`${path}.lessons`, formState).invalid;
  return (
    <div>
      <div className="flex items-start gap-1">
        <div className="grid min-w-0 flex-1 gap-3 sm:flex">
          <TextField name={`${path}.title`} label={`Chapter ${index + 1}`} placeholder="Chapter title" className="sm:flex-1" />
          {months > 0 && <MonthField name={`${path}.month`} months={months} className="sm:w-36" />}
        </div>
        <div className="flex pt-5.5">
          <Button type="button" variant="ghost" size="icon" aria-expanded={open} aria-label={`${open ? "Hide" : "Show"} lessons of chapter ${index + 1}`} onClick={() => setOpen(!open)}><ChevronDown className={cn("transition-transform", !open && "-rotate-90")} /></Button>
          <Confirm title="Delete this chapter?" text={`"${title || "Untitled chapter"}" and its ${plural(fields.length, "lesson")} will be removed when you save the course.`} action="Delete chapter" onConfirm={onRemove}>
            <Button type="button" variant="ghost" size="icon" aria-label={`Delete chapter ${index + 1}`}><Trash2 /></Button>
          </Confirm>
        </div>
      </div>
      {lessonsInvalid && <p className="mt-2 text-sm text-destructive">A lesson in this chapter needs attention.</p>}
      {open && (
        <div className="mt-3 grid gap-1.5">
          <SortableList ids={fields.map((f) => f._row)} onMove={move}>
            {fields.map((f, i) => (
              <SortableItem key={f._row} id={f._row} label={`lesson ${i + 1}`} className="rounded-lg border bg-background">
                <LessonRow path={`${path}.lessons.${i}`} index={i} onEdit={() => setEditing(i)} onRemove={() => remove(i)} />
              </SortableItem>
            ))}
          </SortableList>
          <Button type="button" variant="outline" size="sm" className="mt-1 w-fit" onClick={() => { append(blankLesson()); setEditing(fields.length); }}><Plus /> Add lesson</Button>
        </div>
      )}
      {editing !== null && <LessonDialog path={`${path}.lessons.${editing}`} onClose={() => setEditing(null)} />}
    </div>
  );
}

export function CurriculumField() {
  const { control, getValues } = useFormContext();
  const { fields, append, remove, move } = useFieldArray({ control, name: "modules", keyName: "_row" });
  const months = usePlanMonths();
  // A new chapter most likely belongs to the same month as the one before it.
  const addChapter = () => append({ key: crypto.randomUUID(), title: "", month: getValues(`modules.${fields.length - 1}.month`) ?? 1, lessons: [] });
  return (
    <div className="grid gap-3">
      <p className="text-sm text-muted-foreground">Group lessons into chapters. Open a chapter and use Add lesson to add lessons inside it. Drag the handle to change the order.{months > 0 && " When you save, chapters are put in month order."}</p>
      {months > 0 && <MonthOverview months={months} />}
      <SortableList ids={fields.map((f) => f._row)} onMove={move}>
        {fields.map((f, i) => (
          <SortableItem key={f._row} id={f._row} label={`chapter ${i + 1}`} className="rounded-xl border bg-card p-3">
            <ModuleCard path={`modules.${i}`} index={i} months={months} onRemove={() => remove(i)} />
          </SortableItem>
        ))}
      </SortableList>
      <Button type="button" variant="outline" className="w-fit" onClick={addChapter}><Plus /> Add chapter</Button>
    </div>
  );
}

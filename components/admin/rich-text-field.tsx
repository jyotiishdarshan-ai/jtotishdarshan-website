"use client";

import Image from "@tiptap/extension-image";
import TextAlign from "@tiptap/extension-text-align";
import Youtube from "@tiptap/extension-youtube";
import { Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  AlignCenter, AlignLeft, Bold, Heading2, Heading3, ImagePlus, Italic, Link as LinkIcon, List, ListOrdered, Minus, Quote, Redo2, SquarePlay, Underline, Undo2, type LucideIcon,
} from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";
import { FieldShell, useField } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { embedUrl } from "@/lib/format";
import { UPLOAD_RULES } from "@/lib/upload-rules";
import { cn } from "@/lib/utils";
import { useUpload } from "./use-upload";

function Tool({ Icon, label, active, onClick, disabled }: { Icon: LucideIcon; label: string; active?: boolean; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" aria-label={label} title={label} aria-pressed={active} disabled={disabled} onMouseDown={(e) => e.preventDefault()} onClick={onClick}
      className="grid size-10 shrink-0 place-items-center rounded-md outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-40 aria-pressed:bg-secondary aria-pressed:text-primary">
      <Icon className="size-4" />
    </button>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  const file = useRef<HTMLInputElement>(null);
  const [asking, setAsking] = useState<"link" | "video" | null>(null);
  const [url, setUrl] = useState("");
  const { upload, progress } = useUpload("image");
  const on = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"), italic: e.isActive("italic"), underline: e.isActive("underline"), h2: e.isActive("heading", { level: 2 }), h3: e.isActive("heading", { level: 3 }),
      ul: e.isActive("bulletList"), ol: e.isActive("orderedList"), quote: e.isActive("blockquote"), link: e.isActive("link"), center: e.isActive({ textAlign: "center" }),
      undo: e.can().undo(), redo: e.can().redo(),
    }),
  });
  const run = () => editor.chain().focus();

  function apply() {
    const value = url.trim();
    if (asking === "link") {
      if (!value) run().extendMarkRange("link").unsetLink().run();
      else run().extendMarkRange("link").setLink({ href: /^(https?:|mailto:|tel:|\/|#)/i.test(value) ? value : `https://${value}` }).run();
    } else if (!embedUrl(value)?.includes("youtube")) return void toast.error("Paste a YouTube video link.");
    else editor.commands.setYoutubeVideo({ src: value });
    setAsking(null);
  }
  async function addImage(chosen: File | undefined) {
    if (!chosen) return;
    const result = await upload(chosen, chosen.name);
    if (!result.ok) return void toast.error(result.error);
    // Delivered resized and in the best format for each browser
    run().setImage({ src: result.data.url.replace("/upload/", "/upload/c_limit,w_1400,f_auto,q_auto/"), alt: "" }).run();
  }

  return (
    <div className="sticky top-14 z-10 rounded-t-lg border-b bg-card lg:top-0">
      <div role="toolbar" aria-label="Text formatting" className="flex flex-wrap p-1">
        <Tool Icon={Heading2} label="Heading" active={on.h2} onClick={() => run().toggleHeading({ level: 2 }).run()} />
        <Tool Icon={Heading3} label="Small heading" active={on.h3} onClick={() => run().toggleHeading({ level: 3 }).run()} />
        <Tool Icon={Bold} label="Bold" active={on.bold} onClick={() => run().toggleBold().run()} />
        <Tool Icon={Italic} label="Italic" active={on.italic} onClick={() => run().toggleItalic().run()} />
        <Tool Icon={Underline} label="Underline" active={on.underline} onClick={() => run().toggleUnderline().run()} />
        <Tool Icon={List} label="Bullet list" active={on.ul} onClick={() => run().toggleBulletList().run()} />
        <Tool Icon={ListOrdered} label="Numbered list" active={on.ol} onClick={() => run().toggleOrderedList().run()} />
        <Tool Icon={Quote} label="Quote" active={on.quote} onClick={() => run().toggleBlockquote().run()} />
        <Tool Icon={on.center ? AlignLeft : AlignCenter} label={on.center ? "Align left" : "Align centre"} onClick={() => run().setTextAlign(on.center ? "left" : "center").run()} />
        <Tool Icon={LinkIcon} label="Link" active={on.link} onClick={() => { setUrl(editor.getAttributes("link").href ?? ""); setAsking("link"); }} />
        <Tool Icon={ImagePlus} label="Add image" disabled={progress !== null} onClick={() => file.current?.click()} />
        <Tool Icon={SquarePlay} label="Add YouTube video" onClick={() => { setUrl(""); setAsking("video"); }} />
        <Tool Icon={Minus} label="Divider" onClick={() => run().setHorizontalRule().run()} />
        <Tool Icon={Undo2} label="Undo" disabled={!on.undo} onClick={() => run().undo().run()} />
        <Tool Icon={Redo2} label="Redo" disabled={!on.redo} onClick={() => run().redo().run()} />
        <input ref={file} type="file" accept={UPLOAD_RULES.image.accept} className="sr-only" tabIndex={-1} aria-label="Choose an image" onChange={(e) => { void addImage(e.target.files?.[0]); e.target.value = ""; }} />
      </div>
      {progress !== null && <p className="px-3 pb-2 text-sm text-muted-foreground" role="status">Uploading image, {progress}%</p>}
      {asking && (
        <div className="flex gap-2 p-2 pt-0">
          <Input autoFocus aria-label={asking === "link" ? "Link address" : "YouTube link"} placeholder={asking === "link" ? "https:// or /page, empty to remove" : "https://www.youtube.com/watch?v="} value={url} onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); apply(); } if (e.key === "Escape") { e.stopPropagation(); setAsking(null); } }} />
          <Button type="button" onClick={apply}>Apply</Button>
        </div>
      )}
    </div>
  );
}

export function RichTextField({ name, label, hint, className, placeholder = "Write here", compact = false }: { name: string; label: string; hint?: string; className?: string; placeholder?: string; compact?: boolean }) {
  const id = useId();
  const { field, error } = useField(name);
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3, 4] }, link: { openOnClick: false, defaultProtocol: "https" } }),
      Image, Youtube.configure({ nocookie: true, width: 640, height: 360 }), TextAlign.configure({ types: ["heading", "paragraph"] }), Placeholder.configure({ placeholder }),
    ],
    content: field.value || "",
    editorProps: { attributes: { id, role: "textbox", "aria-multiline": "true", "aria-label": label, class: cn("rich-text px-4 py-3 outline-none", compact ? "min-h-32" : "min-h-64") } },
    onUpdate: ({ editor: e }) => field.onChange(e.isEmpty ? "" : e.getHTML()),
  });
  // Form reset after saving: show the stored version
  useEffect(() => {
    if (editor && !editor.isFocused && (field.value || "") !== (editor.isEmpty ? "" : editor.getHTML())) editor.commands.setContent(field.value || "", { emitUpdate: false });
  }, [editor, field.value]);
  return (
    <FieldShell id={id} label={label} hint={hint} error={error?.message} className={className}>
      <div className="rounded-lg border border-input bg-card focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
        {editor && <Toolbar editor={editor} />}
        <EditorContent editor={editor} />
        {!editor && <div className={compact ? "min-h-44" : "min-h-76"} />}
      </div>
    </FieldShell>
  );
}

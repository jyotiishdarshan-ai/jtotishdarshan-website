import { FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { playableUrl } from "@/lib/cloudinary";
import { embedUrl, youtubeId } from "@/lib/format";
import { isEmptyHtml } from "@/lib/html";
import type { Lesson } from "@/lib/validations/content";
import { ProtectedVideo } from "./protected-video";

/** Video, notes and PDF of one lesson. Only render this after checking that the visitor may see it. */
export function LessonContent({ lesson, courseSlug, watermark }: { lesson: Lesson; courseSlug: string; watermark?: string }) {
  // YouTube links play in the protected player, which asks the server for the video itself. Vimeo keeps a plain frame.
  const isYouTube = lesson.videoSource === "link" && Boolean(youtubeId(lesson.videoUrl));
  const embed = lesson.videoSource === "link" && !isYouTube ? embedUrl(lesson.videoUrl) : null;
  const video = lesson.videoSource === "upload" ? playableUrl(lesson.video) : null;
  const pdf = playableUrl(lesson.pdf);
  const hasText = !isEmptyHtml(lesson.content);
  return (
    <div className="grid gap-8">
      {isYouTube && <ProtectedVideo key={lesson.key} courseSlug={courseSlug} lessonKey={lesson.key} title={lesson.title} watermark={watermark} />}
      {embed && <iframe src={embed} title={lesson.title} allowFullScreen allow="fullscreen; picture-in-picture; encrypted-media" className="aspect-video w-full rounded-xl bg-black" />}
      {video && <video src={video} controls controlsList="nodownload" disablePictureInPicture preload="metadata" playsInline aria-label={lesson.title} className="aspect-video w-full rounded-xl bg-black" />}
      {pdf && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-card p-5">
          <p className="flex items-center gap-3"><FileText className="size-6 text-primary" strokeWidth={1.5} aria-hidden="true" /> PDF notes for this lesson</p>
          <Button asChild variant="outline"><a href={pdf} target="_blank" rel="noopener noreferrer">Open PDF</a></Button>
        </div>
      )}
      {hasText && <div className="rich-text text-lg" dangerouslySetInnerHTML={{ __html: lesson.content }} />}
      {!isYouTube && !embed && !video && !pdf && !hasText && <p className="rounded-xl border border-dashed p-8 text-center text-muted-foreground">This lesson is being prepared. Please check back soon.</p>}
    </div>
  );
}

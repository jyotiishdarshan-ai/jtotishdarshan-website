"use server";

import { randomUUID } from "node:crypto";
import { refreshSite } from "@/lib/refresh";
import { after } from "next/server";
import { z } from "zod";
import { adminAction, done, fail, parseInput } from "@/lib/action";
import { registry, type ContentKind } from "@/lib/content-registry";
import { connectDB, plain } from "@/lib/db";
import { plural } from "@/lib/format";
import { deleteOrphans } from "@/lib/media-cleanup";
import { objectIdSchema } from "@/lib/validations/common";
import type { CourseInput } from "@/lib/validations/content";
import { BlogPost, Course, Enrollment } from "@/models";

const kindSchema = z.enum(Object.keys(registry) as [ContentKind, ...ContentKind[]]);

export async function saveContent(kind: ContentKind, id: string | null, input: unknown) {
  return adminAction<{ id: string }>(async () => {
    const entry = registry[kindSchema.parse(kind)];
    const parsed = parseInput(entry.schema, input);
    if (!parsed.ok) return parsed;
    const data = entry.prepare ? entry.prepare(parsed.data as never) : parsed.data;
    await connectDB();

    if (id && kind === "course" && !(data as CourseInput).monthlyPlan) {
      const paying = await Enrollment.countDocuments({ course: objectIdSchema.parse(id), status: "active", paidMonths: { $gte: 0 } });
      if (paying) return fail(`${plural(paying, "student is", "students are")} paying month by month, so monthly payment cannot be turned off. Open the whole course for them under Students first.`);
    }

    if (!id) {
      const created = await entry.model.create(data as Record<string, unknown>);
      refreshSite(entry.tag);
      return done({ id: String(created._id) }, `${entry.label} added`);
    }
    const before = await entry.model.findByIdAndUpdate(objectIdSchema.parse(id), { $set: data }, { runValidators: true }).lean();
    if (!before) return fail("This item no longer exists. It may have been deleted.");
    refreshSite(entry.tag);
    after(() => deleteOrphans(before, data));
    return done({ id }, `${entry.label} saved`);
  });
}

export async function deleteContent(kind: ContentKind, id: string) {
  return adminAction(async () => {
    const entry = registry[kindSchema.parse(kind)];
    objectIdSchema.parse(id);
    await connectDB();
    if (kind === "course") {
      const students = await Enrollment.countDocuments({ course: id, status: "active" });
      if (students) return fail(`${students} enrolled ${students === 1 ? "student uses" : "students use"} this course. Set it to Draft to hide it, or unenroll them first.`);
    }
    const removed = await entry.model.findByIdAndDelete(id).lean();
    if (!removed) return fail("This item was already deleted.");
    if (kind === "category") await Promise.all([Course.updateMany({ category: id }, { category: null }), BlogPost.updateMany({ category: id }, { category: null })]);
    refreshSite(entry.tag);
    after(() => deleteOrphans(removed, null));
    return done(undefined, `${entry.label} deleted`);
  });
}

/** Saves the order shown on screen: first id gets 1, and so on. */
export async function reorderContent(kind: ContentKind, ids: string[]) {
  return adminAction(async () => {
    const entry = registry[kindSchema.parse(kind)];
    const list = z.array(objectIdSchema).max(1000).parse(ids);
    await connectDB();
    await entry.model.bulkWrite(list.map((_id, i) => ({ updateOne: { filter: { _id }, update: { $set: { order: i + 1 } } } })) as never);
    refreshSite(entry.tag);
    return done(undefined, "Order saved");
  });
}

const toggles: Partial<Record<ContentKind, readonly string[]>> = {
  course: ["featured", "status"], service: ["featured", "status"], post: ["status"], testimonial: ["visible"], faq: ["visible"], gallery: ["visible"], book: ["visible"],
};

/** Quick switches on list pages, without opening the full form. */
export async function toggleContent(kind: ContentKind, id: string, field: string, value: boolean) {
  return adminAction(async () => {
    if (!toggles[kindSchema.parse(kind)]?.includes(field)) return fail("That cannot be changed here.");
    const entry = registry[kind];
    await connectDB();
    const doc = await entry.model.findById(objectIdSchema.parse(id)).lean<Record<string, unknown>>();
    if (!doc) return fail("This item no longer exists.");
    if (field === "status" && value && !(doc.shortDescription || doc.excerpt)) return fail("Add a short description before publishing.");
    const set: Record<string, unknown> = { [field]: field === "status" ? (value ? "published" : "draft") : Boolean(value) };
    if (kind === "post" && value && !doc.publishedAt) set.publishedAt = new Date();
    await entry.model.updateOne({ _id: id }, { $set: set });
    refreshSite(entry.tag);
    return done(undefined, "Saved");
  });
}

export async function duplicateCourse(id: string) {
  return adminAction<{ id: string }>(async () => {
    await connectDB();
    const source = await Course.findById(objectIdSchema.parse(id)).lean();
    if (!source) return fail("This course no longer exists.");
    const copy = plain<CourseInput & Record<string, unknown>>(source);
    for (const key of ["_id", "createdAt", "updatedAt", "__v"]) delete copy[key];
    let slug = `${copy.slug}-copy`;
    for (let n = 2; await Course.exists({ slug }); n++) slug = `${copy.slug}-copy-${n}`;
    const created = await Course.create({
      ...copy,
      title: `${copy.title} (copy)`,
      slug,
      status: "draft",
      featured: false,
      // New keys, so progress in the copy is tracked separately
      modules: copy.modules.map((mod) => ({ ...mod, key: randomUUID(), lessons: mod.lessons.map((l) => ({ ...l, key: randomUUID() })) })),
    });
    refreshSite("courses");
    return done({ id: String(created._id) }, "Course duplicated as a draft");
  });
}

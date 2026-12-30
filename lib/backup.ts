import "server-only";
import { promisify } from "node:util";
import { gunzip, gzip } from "node:zlib";
import mongoose, { type Model } from "mongoose";
import { BACKUP_FILES_KEPT, type BackupRow } from "@/lib/backup-rules";
import { connectDB } from "@/lib/db";
import { plural } from "@/lib/format";
import { cleanHtml } from "@/lib/html";
import { settingsSchemas } from "@/lib/validations/settings";
import {
  Backup, BlogPost, Book, BookOrder, Booking, Category, Course, Enquiry, Enrollment, FAQ, GalleryItem, Payment, PaymentProof, Service, SiteSettingsModel, Testimonial, User,
  type BackupDoc,
} from "@/models";

const { EJSON, ObjectId } = mongoose.mongo.BSON;
const APP = "jyotish-darshan";
const VERSION = 1;
const MAX_FILE = 15 * 1024 * 1024; // a MongoDB document holds 16 MB
const MAX_UNPACKED = 200 * 1024 * 1024;

type Row = Record<string, unknown>;
type Collections = Partial<Record<CollectionKey, Row[]>>;
type Snapshot = { takenAt: Date; collections: Collections };

/**
 * Everything the website stores, except the Razorpay keys, email codes, rate limits, the backups themselves, and admin accounts.
 * Leaving admins out means a restore can never lock you out, and a file can never add an admin.
 */
const COLLECTIONS = {
  students: User, categories: Category, courses: Course, services: Service, posts: BlogPost, testimonials: Testimonial, faqs: FAQ, gallery: GalleryItem, books: Book,
  enquiries: Enquiry, bookings: Booking, enrollments: Enrollment, payments: Payment, paymentProofs: PaymentProof, bookOrders: BookOrder, settings: SiteSettingsModel,
} as unknown as Record<CollectionKey, Model<Row>>;
type CollectionKey =
  | "students" | "categories" | "courses" | "services" | "posts" | "testimonials" | "faqs" | "gallery" | "books"
  | "enquiries" | "bookings" | "enrollments" | "payments" | "paymentProofs" | "bookOrders" | "settings";
const KEYS = Object.keys(COLLECTIONS) as CollectionKey[];
const filterFor = (key: CollectionKey) => (key === "students" ? { role: { $ne: "admin" } } : {});

/** A problem the admin can understand and act on. */
export class BackupError extends Error {}

const countRows = (c: Collections) => Object.fromEntries(KEYS.map((key) => [key, c[key]?.length ?? 0]));

function summarize(counts: Record<string, number>) {
  const n = (key: CollectionKey) => counts[key] ?? 0;
  return [
    plural(n("students"), "student"), plural(n("courses"), "course"), plural(n("services"), "service"),
    plural(n("posts"), "article"), plural(n("bookings"), "booking"), plural(n("enquiries"), "enquiry", "enquiries"),
  ].join(", ");
}

/* ---------- File format ---------- */
async function pack({ takenAt, collections }: Snapshot) {
  const text = EJSON.stringify({ app: APP, version: VERSION, takenAt: takenAt.toISOString(), collections }, { relaxed: false });
  const data = await promisify(gzip)(text);
  if (data.length > MAX_FILE) throw new BackupError("The website's data is too large to back up here. Use the backups of your MongoDB host instead.");
  return data;
}

async function unpack(data: Buffer): Promise<Snapshot> {
  const wrong = new BackupError("This is not a backup file from this website, or it is damaged.");
  let file: Row;
  try {
    file = EJSON.parse((await promisify(gunzip)(data, { maxOutputLength: MAX_UNPACKED })).toString("utf8"), { relaxed: false }) as Row;
  } catch {
    throw wrong;
  }
  const takenAt = new Date(String(file?.takenAt));
  const source = file?.collections as Record<string, unknown> | undefined;
  if (file?.app !== APP || !source || typeof source !== "object" || Number.isNaN(takenAt.getTime())) throw wrong;
  if (Number(file.version) > VERSION) throw new BackupError("This backup was made by a newer version of the website.");
  const collections: Collections = {};
  for (const key of KEYS) {
    const rows = source[key];
    if (rows === undefined) continue; // made before this kind of data existed: a restore leaves it alone
    if (!Array.isArray(rows) || !rows.every((r) => r && typeof r === "object" && r._id instanceof ObjectId)) throw wrong;
    collections[key] = rows;
  }
  if (!collections.settings || !collections.students) throw wrong;
  return { takenAt, collections };
}

/** Rich text is shown on the website as it is stored, so text from an uploaded file is cleaned like text from the editor. */
function cleanUpload({ collections: c }: Snapshot) {
  const clean = (row: unknown, ...fields: string[]) => {
    if (!row || typeof row !== "object") return;
    for (const f of fields) {
      const holder = row as Row;
      if (f in holder) holder[f] = cleanHtml(String(holder[f] ?? ""));
    }
  };
  const list = (v: unknown) => (Array.isArray(v) ? (v as Row[]) : []);
  for (const course of c.courses ?? []) {
    clean(course, "description");
    for (const part of list(course.modules)) for (const lesson of list(part?.lessons)) clean(lesson, "content");
  }
  c.services?.forEach((s) => clean(s, "description"));
  c.posts?.forEach((p) => clean(p, "content"));
  for (const s of c.settings ?? []) {
    clean(s.about, "bio");
    clean(s.legal, "privacy", "terms", "refund");
    // The theme is written into the page's CSS.
    if (s.theme && !settingsSchemas.theme.safeParse(s.theme).success) throw new BackupError("The theme settings in this file are not valid.");
  }
}

/* ---------- Backup ---------- */
async function store(kind: BackupDoc["kind"], by: string, snapshot: Snapshot) {
  const data = await pack(snapshot);
  await Backup.create({ kind, by, takenAt: snapshot.takenAt, counts: countRows(snapshot.collections), bytes: data.length, hasFile: true, data });
  const old = await Backup.find({ hasFile: true }).sort({ createdAt: -1 }).skip(BACKUP_FILES_KEPT).select("_id").lean();
  if (old.length) await Backup.updateMany({ _id: { $in: old.map((b) => b._id) } }, { $set: { hasFile: false, data: null } });
}

export async function createBackup(kind: "manual" | "safety", by: string) {
  await connectDB();
  const takenAt = new Date();
  // Read through the driver, so fields the current schema does not know are kept too.
  const rows = await Promise.all(KEYS.map((key) => COLLECTIONS[key].collection.find(filterFor(key), { promoteValues: true }).toArray()));
  await store(kind, by, { takenAt, collections: Object.fromEntries(KEYS.map((key, i) => [key, rows[i]])) });
}

/** Checks a file from the admin's computer and adds it to the history. Nothing on the website changes yet. */
export async function addUploadedBackup(file: Buffer, by: string) {
  const snapshot = await unpack(file);
  cleanUpload(snapshot);
  await connectDB();
  await store("upload", by, snapshot);
}

export async function readBackupFile(id: string) {
  await connectDB();
  const doc = await Backup.findOne({ _id: id, hasFile: true }).select("+data").lean();
  if (!doc?.data) return null;
  // lean() gives the driver's Binary, which wraps the bytes.
  const raw = doc.data as unknown as { buffer: Uint8Array } | Buffer;
  return { takenAt: doc.takenAt, data: Buffer.isBuffer(raw) ? raw : Buffer.from(raw.buffer) };
}

export async function listBackups(): Promise<BackupRow[]> {
  await connectDB();
  const docs = await Backup.find().sort({ createdAt: -1 }).lean();
  return docs.map((d) => ({
    id: String(d._id), kind: d.kind, ok: d.ok, by: d.by, createdAt: d.createdAt.toISOString(), takenAt: d.takenAt.toISOString(),
    bytes: d.bytes, hasFile: d.hasFile, summary: summarize(d.counts ?? {}),
  }));
}

/* ---------- Restore ---------- */
/** A replica set, which Atlas always is, can undo a half-finished restore. A plain local MongoDB cannot. */
async function canUseTransactions() {
  const hello = await mongoose.connection.db!.admin().command({ hello: 1 });
  return Boolean(hello.setName) || hello.msg === "isdbgrid";
}

async function replaceAll(collections: Collections, session?: mongoose.ClientSession) {
  const admins = await User.collection.find({ role: "admin" }, { session, projection: { email: 1 } }).toArray();
  const taken = new Set(admins.flatMap((a) => [String(a._id), a.email]));
  for (const key of KEYS) {
    let rows = collections[key];
    if (!rows) continue;
    if (key === "students") rows = rows.filter((u) => u.role === "student" && !taken.has(String(u._id)) && !taken.has(String(u.email)));
    const { collection } = COLLECTIONS[key];
    await collection.deleteMany(filterFor(key), { session });
    if (rows.length) await collection.insertMany(rows as never[], { session });
  }
}

/** Puts the website back to a saved backup. The present state is saved first, so a restore can itself be undone. */
export async function restoreBackup(id: string, by: string) {
  const file = await readBackupFile(id);
  if (!file) throw new BackupError("This backup's file is no longer kept.");
  const { takenAt, collections } = await unpack(file.data);
  await createBackup("safety", by);

  const log = (ok: boolean) => Backup.create({ kind: "restore", ok, by, takenAt, counts: countRows(collections) });
  const atomic = await canUseTransactions();
  try {
    if (atomic) await mongoose.connection.transaction((session) => replaceAll(collections, session));
    else await replaceAll(collections);
  } catch (error) {
    console.error("[restore]", error);
    await log(false).catch(() => {});
    throw new BackupError(atomic
      ? "The restore did not work, and nothing was changed. Please try again."
      : "The restore stopped partway. Restore the newest \"Saved before a restore\" entry to go back.");
  }
  await log(true);
}

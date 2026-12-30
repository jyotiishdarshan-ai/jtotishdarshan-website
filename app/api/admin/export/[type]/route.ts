import type { NextRequest } from "next/server";
import { bookingFilter, bookingView } from "@/lib/booking-view";
import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { Booking, Enquiry } from "@/models";

const COLUMNS = {
  enquiries: ["createdAt", "status", "name", "phone", "email", "subject", "message", "source", "reference"],
  bookings: [
    "createdAt", "status", "paymentStatus", "serviceTitle", "name", "phone", "email", "mode", "preferredDate", "preferredTime",
    "birthDate", "birthTime", "birthPlace", "amount", "currency", "message",
  ],
} as const;

/** Quotes every cell. Text starting with = + - @ gets an apostrophe, so a spreadsheet never runs it as a formula. */
function cell(value: unknown) {
  const text = value instanceof Date ? value.toISOString() : String(value ?? "");
  const isPhone = /^\+?[\d\s()]+$/.test(text);
  const safe = /^[=+\-@\t\r]/.test(text) && !isPhone ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET(request: NextRequest, { params }: RouteContext<"/api/admin/export/[type]">) {
  const user = await getCurrentUser();
  if (user?.role !== "admin") return new Response("Admins only", { status: 403 });
  const { type } = await params;
  if (type !== "enquiries" && type !== "bookings") return new Response("Not found", { status: 404 });

  await connectDB();
  const status = request.nextUrl.searchParams.get("status");
  const filter = (status && status !== "all" ? { status } : {}) as object;
  const rows = type === "enquiries" ? await Enquiry.find(filter).sort({ createdAt: -1 }).lean() : await Booking.find(bookingFilter(bookingView(status))).sort({ createdAt: -1 }).lean();
  const columns = COLUMNS[type];
  const csv = [columns.map(cell).join(","), ...rows.map((r) => columns.map((c) => cell((r as unknown as Record<string, unknown>)[c])).join(","))].join("\r\n");
  const date = new Date().toISOString().slice(0, 10);
  // The byte-order mark makes Excel read Hindi text correctly.
  return new Response(`﻿${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${type}-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

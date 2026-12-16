import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageTitle } from "@/components/admin/page-title";
import { Pager } from "@/components/admin/pager";
import { AddStudent } from "@/components/admin/student-forms";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { connectDB } from "@/lib/db";
import { formatDate, plural } from "@/lib/format";
import { PAGE_SIZE, pageNumber, searchRegex } from "@/lib/paging";
import { requireAdminPage } from "@/lib/session";
import { Enrollment, User } from "@/models";

export const metadata: Metadata = { title: "Students" };

export default async function StudentsPage({ searchParams }: PageProps<"/jyotish-admin/students">) {
  await requireAdminPage();
  const query = await searchParams;
  const page = pageNumber(query.page);
  const word = searchRegex(query.q);
  const q = word ? String(query.q).trim() : "";
  await connectDB();
  const filter = { role: "student" as const, ...(word && { $or: [{ name: word }, { email: word }, { phone: word }] }) };
  const [students, total] = await Promise.all([
    User.find(filter).select("name email phone active createdAt").sort({ createdAt: -1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE).lean(),
    User.countDocuments(filter),
  ]);
  const counts = await Enrollment.aggregate<{ _id: unknown; n: number }>([{ $match: { status: "active", user: { $in: students.map((s) => s._id) } } }, { $group: { _id: "$user", n: { $sum: 1 } } }]);
  const enrolled = new Map(counts.map((c) => [String(c._id), c.n]));
  return (
    <>
      <PageTitle title="Students" intro="Open a student to enroll them, remove access or reset a password."><AddStudent /></PageTitle>
      <form action="/jyotish-admin/students" className="mb-5 flex max-w-md gap-2">
        <Input type="search" name="q" key={q} defaultValue={q} aria-label="Search students" placeholder="Name, phone or email" />
        <Button type="submit" variant="outline">Search</Button>
      </form>
      {students.length ? (
        <ul className="divide-y overflow-hidden rounded-xl border bg-card">
          {students.map((s) => (
            <li key={String(s._id)}>
              <Link href={`/jyotish-admin/students/${s._id}`} className="flex items-center gap-4 p-4 hover:bg-muted">
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2 font-medium">{s.name}{!s.active && <Badge variant="outline">Disabled</Badge>}</span>
                  <span className="block truncate text-sm text-muted-foreground">{s.email}</span>
                </span>
                <span className="shrink-0 text-right text-sm"><span className="block">{plural(enrolled.get(String(s._id)) ?? 0, "course")}</span><span className="text-muted-foreground max-sm:hidden">Joined {formatDate(s.createdAt.toISOString())}</span></span>
                <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      ) : <EmptyState title={q ? "No student matches" : "No students yet"} text={q ? "Try another name, phone or email." : "Students appear here when they create an account, or add one yourself."} />}
      <Pager path="/jyotish-admin/students" page={page} total={total} query={q ? { q } : {}} />
    </>
  );
}

import type { Metadata } from "next";
import { MyCourses } from "@/components/sections/my-courses";
import { getSettings } from "@/lib/data";
import { whatsappLink } from "@/lib/format";
import { requireUser } from "@/lib/session";
import { getMyCourses, getPendingPayments } from "@/lib/student";

export const metadata: Metadata = { title: "My Courses" };

export default async function MyCoursesPage() {
  const user = await requireUser("/learn");
  const [courses, pending, { contact, labels }] = await Promise.all([getMyCourses(user.id), getPendingPayments(user.id), getSettings()]);
  return (
    <MyCourses
      name={user.name} courses={courses} pending={pending} whatsappLabel={labels.whatsapp}
      whatsapp={whatsappLink(contact.whatsappNumber, "Namaste, I need help with my course.")}
    />
  );
}

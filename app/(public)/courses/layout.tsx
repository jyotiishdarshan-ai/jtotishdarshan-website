import { ContentGuard } from "@/components/shared/content-guard";

export default function CoursesLayout({ children }: LayoutProps<"/courses">) {
  return <ContentGuard>{children}</ContentGuard>;
}

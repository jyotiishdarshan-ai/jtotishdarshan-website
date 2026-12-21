import { ContentGuard } from "@/components/shared/content-guard";

export default function LearnLayout({ children }: LayoutProps<"/learn">) {
  return <ContentGuard>{children}</ContentGuard>;
}

import {
  BookOpen, BriefcaseBusiness, CalendarDays, Compass, Gem, Hand, HeartHandshake, House, MoonStar, Sparkles, Sun, Target, Hash, HeartPulse, type LucideIcon,
} from "lucide-react";
import type { SERVICE_ICONS } from "@/lib/validations/content";

const icons: Record<(typeof SERVICE_ICONS)[number], LucideIcon> = {
  chart: Target, rings: HeartHandshake, home: House, numbers: Hash, gem: Gem, calendar: CalendarDays, star: Sparkles, sun: Sun,
  moon: MoonStar, compass: Compass, hand: Hand, briefcase: BriefcaseBusiness, heart: HeartPulse, book: BookOpen,
};

export function ServiceIcon({ name, className }: { name: (typeof SERVICE_ICONS)[number]; className?: string }) {
  const Icon = icons[name] ?? Sparkles;
  return <Icon className={className} strokeWidth={1.5} aria-hidden="true" />;
}

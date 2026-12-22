import {
  CalendarDays,
  Gamepad2,
  GraduationCap,
  HandHeart,
  Info,
  Megaphone,
  Microscope,
  Newspaper,
  PartyPopper,
  TriangleAlert,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { AnnouncementIconName } from "@/lib/announcement";

const ICONS: Record<Exclude<AnnouncementIconName, "none">, LucideIcon> = {
  megaphone: Megaphone,
  users: Users,
  volunteer: HandHeart,
  study: Microscope,
  news: Newspaper,
  event: CalendarDays,
  education: GraduationCap,
  game: Gamepad2,
  celebration: PartyPopper,
  info: Info,
  warning: TriangleAlert,
};

export function AnnouncementIcon({
  name,
  className,
}: {
  name: AnnouncementIconName;
  className?: string;
}) {
  if (name === "none") return null;
  const Icon = ICONS[name];
  return <Icon aria-hidden="true" className={className} />;
}

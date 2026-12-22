import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AnnouncementIcon } from "@/components/AnnouncementIcon";
import { getTextColor, type Announcement } from "@/lib/announcement";
import type { Locale } from "@/lib/translations";

interface AnnouncementBarProps {
  announcement: Announcement;
  locale: Locale;
}

/** As animações (announcement-*) estão em globals.css: correm uma vez e param. */
export function AnnouncementBar({ announcement, locale }: AnnouncementBarProps) {
  const { text, link, color, textColor, icon } = announcement;
  const content = (
    <span className="announcement-content relative mx-auto flex min-h-12 max-w-6xl items-center justify-center gap-3 px-4 py-2 text-sm font-bold leading-snug sm:px-6 sm:text-base lg:px-8">
      <AnnouncementIcon name={icon} className="announcement-icon h-5 w-5 shrink-0" />
      <span className="min-w-0 break-words">
        {text[locale] || text.pt}
      </span>
      {link && (
        <ArrowRight
          aria-hidden="true"
          className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
        />
      )}
    </span>
  );

  return (
    <aside
      aria-label={locale === "en" ? "Announcement" : "Aviso"}
      className="announcement-bar relative w-full overflow-hidden"
      style={{ backgroundColor: color, color: textColor || getTextColor(color) }}
    >
      {link ? (
        // O link ocupa a barra toda, de uma ponta à outra do ecrã.
        <Link
          href={link}
          className="group block focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-current"
          {...(/^https?:/i.test(link) && {
            target: "_blank",
            rel: "noopener noreferrer",
          })}
        >
          {content}
        </Link>
      ) : (
        content
      )}
    </aside>
  );
}

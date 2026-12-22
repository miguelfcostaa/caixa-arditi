"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { ExternalLink, LogOut } from "lucide-react";

export function AdminNavbar() {
  const pathname = usePathname();
  const inAnnouncement = pathname.startsWith("/admin/aviso");
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/admin/auth", { method: "DELETE" });
      router.push("/admin/login");
      router.refresh();
    } catch {
      setLoggingOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#07213D]/15 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex h-full items-center gap-5 sm:gap-8">
        {/* Logo + Título */}
        <Link
          href="/admin"
          className="flex items-center gap-3 font-bold text-[#07213D] transition-opacity hover:opacity-80"
        >
          <Image src="/logo.ico" alt="C.A.I.X.A." width={57} height={48} className="h-12 w-auto" unoptimized loading="eager" />
          <h1 className="max-md:sr-only">Administração</h1>
        </Link>

        {/* Secções do painel */}
        <nav aria-label="Administração" className="flex h-full gap-5 sm:gap-7">
          {[
            { href: "/admin", label: "Notícias", active: !inAnnouncement },
            { href: "/admin/aviso", label: "Avisos", active: inAnnouncement },
          ].map(({ href, label, active }) => (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className="-mb-px inline-flex items-center border-b-2 border-transparent pt-0.5 text-sm font-semibold text-[#07213D]/65 transition-colors hover:text-[#07213D] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[#F85308] aria-[current=page]:border-[#F85308] aria-[current=page]:text-[#07213D]"
            >
              {label}
            </Link>
          ))}
        </nav>
        </div>

        {/* Ações */}
        <div className="flex items-center gap-1">
          <Link
            href="/noticias"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden h-10 items-center gap-1.5 rounded-sm px-3 text-sm font-semibold text-[#07213D]/75 transition-colors hover:bg-[#07213D]/5 hover:text-[#07213D] focus-visible:outline-2 focus-visible:outline-[#F85308] sm:inline-flex"
          >
            Ver website
            <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="-mr-3 inline-flex h-10 items-center gap-1.5 rounded-sm px-3 text-sm font-semibold text-[#07213D]/75 transition-colors hover:bg-[#07213D]/5 hover:text-[#07213D] focus-visible:outline-2 focus-visible:outline-[#F85308] disabled:opacity-50 cursor-pointer"
          >
            <LogOut aria-hidden="true" className="h-3.5 w-3.5" />
            <span>{loggingOut ? "A sair..." : "Sair"}</span>
          </button>
        </div>
      </div>
    </header>
  );
}

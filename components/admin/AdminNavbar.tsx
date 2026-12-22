"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogOut } from "lucide-react";

export function AdminNavbar() {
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
    <header className="sticky top-0 z-40 border-b border-slate-200/60 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo + Título */}
        <Link
          href="/admin"
          className="flex items-center gap-3 font-bold text-[#07213D] transition-opacity hover:opacity-80"
        >
          <Image src="/logo.ico" alt="C.A.I.X.A." width={57} height={48} className="h-12 w-auto" unoptimized loading="eager" />
          <h1>Administração</h1>
        </Link>

        {/* Ações */}
        <div className="flex items-center gap-3 sm:gap-5">
          <Link
            href="/noticias"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden text-xs font-semibold text-[#07213D]/60 transition-colors hover:text-[#F85308] sm:inline-flex sm:text-sm"
          >
            Ver website ↗
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#07213D] transition-colors hover:border-rose-300 hover:text-rose-600 disabled:opacity-50 cursor-pointer sm:px-4 sm:py-2 sm:text-sm"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{loggingOut ? "A sair..." : "Sair"}</span>
          </button>
        </div>
      </div>
    </header>
  );
}

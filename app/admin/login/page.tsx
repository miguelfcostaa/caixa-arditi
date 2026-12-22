"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Eye, EyeOff, ArrowRight, LoaderCircle, ShieldAlert } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      setError("Por favor, introduza a palavra-passe.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Palavra-passe incorreta.");
        setLoading(false);
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setError("Erro de ligação ao servidor. Tente novamente.");
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FCFAF9] px-4 py-14">
      {/* Logo + Identidade */}
      <Link href="/" className="mb-12 flex flex-col items-center transition-opacity hover:opacity-80">
        <Image src="/logo.ico" alt="Logo Projeto C.A.I.X.A." width={96} height={96} className="h-24 w-24 object-contain" loading="eager" />
      </Link>

      {/* Cartão de login */}
      <div className="w-full max-w-[516px]">
        {error && (
          <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="flex items-center gap-3">
            <div className="relative h-12 flex-1">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="block h-12 w-full rounded-xl border border-slate-200 bg-white px-5 pr-12 text-sm text-[#07213D] placeholder:text-[#07213D]/25 shadow-sm transition-colors focus:border-[#F85308] focus:outline-hidden focus:ring-2 focus:ring-[#F85308]/20"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-[#07213D]/30 transition-colors hover:text-[#07213D]/60 cursor-pointer"
                aria-label={showPassword ? "Ocultar palavra-passe" : "Mostrar palavra-passe"}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#07213D] text-white shadow-sm transition-all hover:bg-[#07213D]/90 focus:outline-hidden focus:ring-2 focus:ring-[#F85308] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              {loading ? (
                <LoaderCircle className="h-5 w-5 animate-spin" />
              ) : (
                <ArrowRight className="h-5 w-5" />
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

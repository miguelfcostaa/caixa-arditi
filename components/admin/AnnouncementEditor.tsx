"use client";

import { useState } from "react";
import { ChevronDown, Loader2, Megaphone } from "lucide-react";
import { AnnouncementBar } from "@/components/AnnouncementBar";
import { AnnouncementIcon } from "@/components/AnnouncementIcon";
import {
  ANNOUNCEMENT_ICONS,
  isValidColor,
  MAX_ANNOUNCEMENT_LENGTH,
  type Announcement,
  type AnnouncementIconName,
} from "@/lib/announcement";

const COLORS = [
  { name: "Azul-escuro", value: "#07213D" },
  { name: "Laranja", value: "#F85308" },
  { name: "Amarelo", value: "#FDB913" },
  { name: "Vermelho", value: "#C8102E" },
  { name: "Verde", value: "#15803D" },
  { name: "Azul", value: "#1D4ED8" },
];

const inputClass =
  "mt-2 w-full rounded-xl border border-slate-200 bg-[#FBFCFE] px-4 py-2.5 text-sm text-[#07213D] focus:border-[#F85308] focus:outline-none focus:ring-2 focus:ring-[#F85308]/20";

export function AnnouncementEditor({ initial }: { initial: Announcement }) {
  const [saved, setSaved] = useState(initial);
  const [draft, setDraft] = useState(initial);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);

  const update = (changes: Partial<Announcement>) => {
    setDraft((prev) => ({ ...prev, ...changes }));
    setMessage(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/aviso", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ ok: false, text: data.error || "Erro ao guardar o aviso." });
        return;
      }
      setSaved(data.announcement);
      setDraft(data.announcement);
      setMessage({
        ok: true,
        text: data.announcement.enabled
          ? "Guardado. O aviso está visível no website."
          : "Guardado. O aviso está desativado.",
      });
    } catch {
      setMessage({ ok: false, text: "Erro de ligação ao servidor." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="mb-10 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls="aviso-form"
        className="flex w-full items-center gap-3 px-5 py-4 text-left transition-colors hover:bg-slate-50/70 cursor-pointer"
      >
        <Megaphone className="h-5 w-5 shrink-0 text-[#F85308]" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold text-[#07213D]">Barra de avisos</span>
          <span className="block truncate text-xs text-[#07213D]/60">
            {saved.text.pt || "Sem texto"}
          </span>
        </span>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${
            saved.enabled ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
          }`}
        >
          {saved.enabled ? "Ativa" : "Desativada"}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#07213D]/50 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <form
          id="aviso-form"
          onSubmit={handleSave}
          className="space-y-5 border-t border-slate-100 px-5 py-5"
        >
          <label className="flex w-fit items-center gap-3 text-sm font-semibold text-[#07213D] cursor-pointer">
            <input
              type="checkbox"
              role="switch"
              checked={draft.enabled}
              onChange={(e) => update({ enabled: e.target.checked })}
              className="peer sr-only"
            />
            <span
              aria-hidden="true"
              className="relative h-6 w-11 rounded-full bg-slate-300 transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow-sm after:transition-transform peer-checked:bg-emerald-600 peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-[#F85308] peer-focus-visible:ring-offset-2"
            />
            Mostrar a barra no website
          </label>

          <div className="grid gap-5 md:grid-cols-2">
            {(["pt", "en"] as const).map((lang) => (
              <label key={lang} className="block text-sm font-semibold text-[#07213D]">
                <span className="flex justify-between gap-2">
                  {lang === "pt" ? "Texto em português" : "Texto em inglês"}
                  <span className="text-xs font-normal text-[#07213D]/60">
                    {draft.text[lang].length}/{MAX_ANNOUNCEMENT_LENGTH}
                  </span>
                </span>
                <input
                  type="text"
                  value={draft.text[lang]}
                  maxLength={MAX_ANNOUNCEMENT_LENGTH}
                  onChange={(e) =>
                    update({ text: { ...draft.text, [lang]: e.target.value } })
                  }
                  placeholder={
                    lang === "pt"
                      ? "Ex.: Estamos à procura de voluntários!"
                      : "Se ficar vazio, usa o português"
                  }
                  className={`${inputClass} font-normal`}
                />
              </label>
            ))}
          </div>

          <label className="block text-sm font-semibold text-[#07213D]">
            Para onde vai quem clica na barra (opcional)
            <input
              type="text"
              value={draft.link}
              onChange={(e) => update({ link: e.target.value })}
              placeholder="/noticias, https://site.pt ou email@exemplo.pt"
              className={`${inputClass} font-normal`}
            />
          </label>

          <fieldset>
            <legend className="text-sm font-semibold text-[#07213D]">Ícone</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {(Object.keys(ANNOUNCEMENT_ICONS) as AnnouncementIconName[]).map((name) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={draft.icon === name}
                  onClick={() => update({ icon: name })}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#07213D] transition-colors hover:border-slate-400 aria-pressed:border-[#07213D] aria-pressed:bg-[#07213D] aria-pressed:text-white cursor-pointer"
                >
                  <AnnouncementIcon name={name} className="h-4 w-4" />
                  {ANNOUNCEMENT_ICONS[name]}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-semibold text-[#07213D]">Cor da barra</legend>
            <div className="mt-2 flex flex-wrap items-center gap-2.5">
              {COLORS.map(({ name, value }) => (
                <button
                  key={value}
                  type="button"
                  title={name}
                  aria-label={name}
                  aria-pressed={draft.color.toUpperCase() === value}
                  onClick={() => update({ color: value })}
                  style={{ backgroundColor: value }}
                  className="h-9 w-9 rounded-full border border-black/10 ring-offset-2 aria-pressed:ring-2 aria-pressed:ring-[#07213D] cursor-pointer"
                />
              ))}
              <label className="ml-1 flex items-center gap-2 text-xs font-semibold text-[#07213D]/70 cursor-pointer">
                <input
                  type="color"
                  value={isValidColor(draft.color) ? draft.color : "#07213D"}
                  onChange={(e) => update({ color: e.target.value })}
                  className="h-9 w-12 rounded-lg border border-slate-200 bg-white p-1 cursor-pointer"
                />
                Outra cor
              </label>
            </div>
          </fieldset>

          <div>
            <p className="text-sm font-semibold text-[#07213D]">Pré-visualização</p>
            <div className="pointer-events-none mt-2 overflow-hidden rounded-xl" inert>
              <AnnouncementBar
                announcement={{
                  ...draft,
                  text: { ...draft.text, pt: draft.text.pt || "Escreva o texto do aviso" },
                }}
                locale="pt"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="submit"
              disabled={saving || !dirty}
              className="inline-flex items-center gap-2 rounded-xl bg-[#F85308] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#d64505] disabled:opacity-50 cursor-pointer disabled:cursor-default"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving ? "A guardar..." : "Guardar aviso"}
            </button>
            <p
              role="status"
              className={`text-sm font-medium ${message?.ok ? "text-emerald-700" : "text-rose-700"}`}
            >
              {message?.text}
            </p>
          </div>
        </form>
      )}
    </section>
  );
}

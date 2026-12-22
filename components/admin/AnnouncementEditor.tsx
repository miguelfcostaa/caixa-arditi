"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { AnnouncementBar } from "@/components/AnnouncementBar";
import { AnnouncementIcon } from "@/components/AnnouncementIcon";
import {
  ANNOUNCEMENT_ICONS,
  getContrast,
  getTextColor,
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

const TEXT_COLORS = [
  { name: "Branco", value: "#FFFFFF" },
  { name: "Azul-escuro", value: "#07213D" },
  { name: "Amarelo", value: "#FDB913" },
  { name: "Laranja", value: "#F85308" },
];

const swatchClass =
  "h-9 w-9 rounded-sm border border-[#07213D]/25 ring-offset-2 aria-pressed:ring-2 aria-pressed:ring-[#07213D] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F85308] cursor-pointer";

const inputClass =
  "mt-2 w-full rounded-sm border border-[#07213D]/25 bg-white px-3 py-2.5 text-sm text-[#07213D] focus:border-[#F85308] focus:outline-none focus:ring-2 focus:ring-[#F85308]/20";

export function AnnouncementEditor({ initial }: { initial: Announcement }) {
  const [saved, setSaved] = useState(initial);
  const [draft, setDraft] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);

  const hardToRead =
    isValidColor(draft.textColor) &&
    isValidColor(draft.color) &&
    getContrast(draft.textColor, draft.color) < 4.5;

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
    <form onSubmit={handleSave}>
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <h2 className="text-2xl font-extrabold text-[#07213D] sm:text-3xl">Barra de avisos</h2>
        <div className="flex items-center gap-6 max-sm:w-full max-sm:justify-between">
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
              className="relative h-6 w-11 rounded-sm bg-slate-300 transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-sm after:bg-white after:transition-transform peer-checked:bg-emerald-600 peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-[#F85308] peer-focus-visible:ring-offset-2"
            />
            Mostrar no website
          </label>
<button
          type="submit"
          disabled={saving || !dirty}
          className="inline-flex h-11 items-center gap-2 rounded-sm bg-[#F85308] px-5 text-sm font-bold text-white transition-colors hover:bg-[#d64505] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#07213D] disabled:bg-[#07213D]/10 disabled:text-[#07213D]/60 cursor-pointer disabled:cursor-default"
        >
          {saving && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
          {saving ? "A guardar..." : "Guardar"}
        </button>
        </div>
      </div>

      {/* A barra tal como fica no website, com a cor escolhida mesmo quando está desligada */}
      <div className="mt-6 flex flex-wrap justify-between gap-x-6 gap-y-1">
        <p className="text-sm font-semibold text-[#07213D]">Pré-visualização</p>
<p
          role="status"
          className={`text-sm font-semibold ${
            !message ? "text-[#07213D]/70" : message.ok ? "text-emerald-700" : "text-rose-700"
          }`}
        >
          {message?.text ?? (dirty ? "Há alterações por guardar." : "")}
        </p>
      </div>
      <div className="pointer-events-none mt-2 overflow-hidden rounded-sm" inert>
<AnnouncementBar
          announcement={{
            ...draft,
            text: { ...draft.text, pt: draft.text.pt || "Escreva o texto do aviso" },
          }}
          locale="pt"
        />
      </div>

      {/* À esquerda o que a barra diz, à direita o aspeto dela */}
      <div className="mt-10 grid gap-10 lg:grid-cols-2 lg:gap-0 lg:divide-x lg:divide-[#07213D]/15">
        <section aria-labelledby="aviso-conteudo" className="space-y-6 lg:pr-10">
          <h3 id="aviso-conteudo" className="text-xl font-extrabold text-[#07213D]">Conteúdo</h3>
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
        </section>

        <section aria-labelledby="aviso-aspeto" className="space-y-6 lg:pl-10">
          <h3 id="aviso-aspeto" className="text-xl font-extrabold text-[#07213D]">Aspeto</h3>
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
                  className={swatchClass}
                />
              ))}
              <label className="flex items-center gap-2 text-xs font-semibold text-[#07213D]/70 cursor-pointer">
                <input
                  type="color"
                  value={isValidColor(draft.color) ? draft.color : "#07213D"}
                  onChange={(e) => update({ color: e.target.value })}
                  className="h-9 w-12 rounded-sm border border-[#07213D]/25 bg-white p-1 cursor-pointer"
                />
                Outra cor
              </label>
            </div>
          </fieldset>
<fieldset>
            <legend className="text-sm font-semibold text-[#07213D]">Cor da letra</legend>
            <div className="mt-2 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                aria-pressed={!draft.textColor}
                onClick={() => update({ textColor: "" })}
                className="h-9 rounded-sm border border-[#07213D]/25 bg-white px-3 text-xs font-semibold text-[#07213D] transition-colors hover:border-slate-400 aria-pressed:border-[#07213D] aria-pressed:bg-[#07213D] aria-pressed:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F85308] cursor-pointer"
              >
                Automática
              </button>
              {TEXT_COLORS.map(({ name, value }) => (
                <button
                  key={value}
                  type="button"
                  title={name}
                  aria-label={name}
                  aria-pressed={draft.textColor.toUpperCase() === value}
                  onClick={() => update({ textColor: value })}
                  style={{ backgroundColor: value }}
                  className={swatchClass}
                />
              ))}
              <label className="flex items-center gap-2 text-xs font-semibold text-[#07213D]/70 cursor-pointer">
                <input
                  type="color"
                  value={isValidColor(draft.textColor) ? draft.textColor : getTextColor(draft.color)}
                  onChange={(e) => update({ textColor: e.target.value })}
                  className="h-9 w-12 rounded-sm border border-[#07213D]/25 bg-white p-1 cursor-pointer"
                />
                Outra cor
              </label>
            </div>
            <p role="status" className="mt-2 text-sm font-semibold text-amber-800 empty:hidden">
              {hardToRead && "Pouco contraste com a barra: pode ser difícil de ler."}
            </p>
          </fieldset>
<fieldset>
            <legend className="text-sm font-semibold text-[#07213D]">Ícone</legend>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
              {(Object.keys(ANNOUNCEMENT_ICONS) as AnnouncementIconName[]).map((name) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={draft.icon === name}
                  onClick={() => update({ icon: name })}
                  className="inline-flex items-center gap-1.5 rounded-sm border border-[#07213D]/25 bg-white px-3 py-2 text-xs font-semibold text-[#07213D] transition-colors hover:border-slate-400 aria-pressed:border-[#07213D] aria-pressed:bg-[#07213D] aria-pressed:text-white cursor-pointer"
                >
                  <AnnouncementIcon name={name} className="h-4 w-4" />
                  {ANNOUNCEMENT_ICONS[name]}
                </button>
              ))}
            </div>
          </fieldset>
        </section>
      </div>
    </form>
  );
}

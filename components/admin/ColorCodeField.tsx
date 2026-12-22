"use client";

import { useState } from "react";
import { isValidColor, parseColorCode } from "@/lib/announcement";

interface ColorCodeFieldProps {
  label: string;
  /** Cor escolhida (#rrggbb), ou vazia se for automática. */
  value: string;
  /** Cor mostrada no seletor enquanto não há uma escolhida. */
  fallback: string;
  placeholder?: string;
  onChange: (color: string) => void;
}

/** Seletor de cor com o código ao lado, para colar #FDB913 ou rgb(253, 185, 19). */
export function ColorCodeField({
  label,
  value,
  fallback,
  placeholder = "#FDB913",
  onChange,
}: ColorCodeFieldProps) {
  // O que está a ser escrito; null quando o campo não está a ser editado.
  const [typed, setTyped] = useState<string | null>(null);
  const invalid = Boolean(typed?.trim()) && !parseColorCode(typed ?? "");

  return (
    <div className="flex items-center gap-2">
      <input
        type="color"
        aria-label={`${label}: escolher outra`}
        title="Escolher outra cor"
        value={isValidColor(value) ? value : fallback}
        onChange={(e) => {
          setTyped(null);
          onChange(e.target.value.toUpperCase());
        }}
        className="h-9 w-12 rounded-sm border border-[#07213D]/25 bg-white p-1 cursor-pointer"
      />
      <input
        type="text"
        aria-label={`${label}: código`}
        aria-invalid={invalid}
        title="Código da cor, por exemplo #FDB913 ou rgb(253, 185, 19)"
        value={typed ?? value.toUpperCase()}
        placeholder={placeholder}
        spellCheck={false}
        autoComplete="off"
        onChange={(e) => {
          setTyped(e.target.value);
          const color = parseColorCode(e.target.value);
          if (color) onChange(color);
        }}
        onBlur={() => setTyped(null)}
        onKeyDown={(e) => {
          if (e.key !== "Enter") return;
          e.preventDefault();
          e.currentTarget.blur();
        }}
        className="h-9 w-40 rounded-sm border border-[#07213D]/25 bg-white px-3 text-sm tabular-nums text-[#07213D] focus:border-[#F85308] focus:outline-none focus:ring-2 focus:ring-[#F85308]/20 aria-invalid:border-rose-600"
      />
    </div>
  );
}

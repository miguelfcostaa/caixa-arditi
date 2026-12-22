/** Barra de avisos do topo do site (partilhado entre o site, o painel e o servidor). */
export const ANNOUNCEMENT_ICONS = {
  megaphone: "Megafone",
  users: "Pessoas",
  volunteer: "Voluntariado",
  study: "Estudo",
  news: "Notícia",
  event: "Evento",
  education: "Formação",
  game: "Jogo",
  celebration: "Celebração",
  info: "Informação",
  warning: "Atenção",
  none: "Sem ícone",
} as const;

export type AnnouncementIconName = keyof typeof ANNOUNCEMENT_ICONS;

export interface Announcement {
  enabled: boolean;
  text: { pt: string; en: string };
  /** Opcional: página do site (/noticias), endereço https:// ou mailto:. */
  link: string;
  /** Cor de fundo em hexadecimal (#rrggbb). */
  color: string;
  /** Cor da letra (#rrggbb). Vazia: escolhe-se a que se lê melhor sobre o fundo. */
  textColor: string;
  icon: AnnouncementIconName;
}

export const MAX_ANNOUNCEMENT_LENGTH = 140;

export const DEFAULT_ANNOUNCEMENT: Announcement = {
  enabled: false,
  text: { pt: "", en: "" },
  link: "",
  color: "#07213D",
  textColor: "",
  icon: "megaphone",
};

export function isValidColor(color: string): boolean {
  return /^#[0-9a-f]{6}$/i.test(color);
}

/** Lê "#FDB913", "FDB913", "#FB1", "rgb(253, 185, 19)" ou "253, 185, 19". Devolve #RRGGBB ou null. */
export function parseColorCode(code: string): string | null {
  const text = code.trim();
  const hex = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(text)?.[1];
  if (hex) {
    const full = hex.length === 3 ? hex.replace(/./g, "$&$&") : hex;
    return `#${full.toUpperCase()}`;
  }
  const rgb = /^(?:rgb\(\s*)?(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})\s*\)?$/i.exec(text)?.slice(1).map(Number);
  if (!rgb || rgb.some((n) => n > 255)) return null;
  return `#${rgb.map((n) => n.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

/** Aceita só ligações seguras (nunca javascript:, data:, nem //outro-site). */
export function isValidLink(link: string): boolean {
  if (link === "" || /^\/(?![/\\])[^\s\\]*$/.test(link)) return true;
  if (/^mailto:[^\s@]+@[^\s@]+$/i.test(link)) return true;
  return /^https?:\/\/[^\s]+$/i.test(link) && URL.canParse(link);
}

/** Completa o que se escreve à pressa: "www.site.pt" e "nome@site.pt". */
function normalizeLink(link: string): string {
  if (/^www\./i.test(link)) return `https://${link}`;
  if (/^[^\s@/:]+@[^\s@/:]+\.[^\s@/:]+$/.test(link)) return `mailto:${link}`;
  return link;
}

/** Lê dados desconhecidos (pedido ou ficheiro) e devolve o aviso ou um erro. */
export function parseAnnouncement(
  data: unknown,
): { announcement: Announcement } | { error: string } {
  const raw = (data ?? {}) as Partial<Record<keyof Announcement, unknown>>;
  const text = (raw.text ?? {}) as Partial<Record<"pt" | "en", unknown>>;
  const str = (value: unknown) =>
    typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";

  const announcement: Announcement = {
    enabled: raw.enabled === true,
    text: { pt: str(text.pt), en: str(text.en) },
    link: normalizeLink(str(raw.link)),
    color: str(raw.color) || DEFAULT_ANNOUNCEMENT.color,
    textColor: str(raw.textColor),
    icon: Object.hasOwn(ANNOUNCEMENT_ICONS, str(raw.icon))
      ? (str(raw.icon) as AnnouncementIconName)
      : DEFAULT_ANNOUNCEMENT.icon,
  };

  if (announcement.enabled && !announcement.text.pt) {
    return { error: "Escreva o texto em português antes de ativar o aviso." };
  }
  if (
    announcement.text.pt.length > MAX_ANNOUNCEMENT_LENGTH ||
    announcement.text.en.length > MAX_ANNOUNCEMENT_LENGTH
  ) {
    return { error: `O texto não pode ter mais de ${MAX_ANNOUNCEMENT_LENGTH} caracteres.` };
  }
  if (!isValidLink(announcement.link)) {
    return { error: "Link inválido. Use /noticias, https://site.pt ou um email." };
  }
  if (!isValidColor(announcement.color)) {
    return { error: "Cor inválida. Use o formato #07213D." };
  }
  if (announcement.textColor && !isValidColor(announcement.textColor)) {
    return { error: "Cor da letra inválida. Use o formato #FFFFFF." };
  }
  return { announcement };
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Contraste entre duas cores, de 1 (iguais) a 21. Abaixo de 4,5 lê-se mal. */
export function getContrast(a: string, b: string): number {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

/** Escolhe branco ou azul-escuro, o que se ler melhor sobre a cor de fundo. */
export function getTextColor(background: string): string {
  const dark = "#07213D";
  return getContrast("#FFFFFF", background) >= getContrast(dark, background) ? "#FFFFFF" : dark;
}

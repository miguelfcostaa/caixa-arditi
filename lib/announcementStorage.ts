import fs from "node:fs/promises";
import path from "node:path";
import {
  DEFAULT_ANNOUNCEMENT,
  parseAnnouncement,
  type Announcement,
} from "@/lib/announcement";
import {
  getGitHubConfig,
  GitHubError,
  readGitHubFile,
  writeGitHubFile,
} from "@/lib/github";

const FILE = "content/aviso.json";
const LOCAL_PATH = path.join(process.cwd(), "content", "aviso.json");
const CACHE_MS = 60_000;

// Em globalThis para a API do painel e as páginas partilharem a mesma cópia.
const cache = globalThis as typeof globalThis & {
  __caixaAnnouncement?: { value: Announcement; expires: number };
};

function remember(value: Announcement) {
  cache.__caixaAnnouncement = { value, expires: Date.now() + CACHE_MS };
}

function fromJson(json: string): Announcement {
  const result = parseAnnouncement(JSON.parse(json));
  return "announcement" in result ? result.announcement : DEFAULT_ANNOUNCEMENT;
}

async function loadLocal(): Promise<Announcement> {
  try {
    return fromJson(await fs.readFile(LOCAL_PATH, "utf8"));
  } catch {
    return DEFAULT_ANNOUNCEMENT;
  }
}

async function readGitHub(): Promise<{ value: Announcement; sha?: string }> {
  try {
    const { text, sha } = await readGitHubFile(FILE);
    return { value: fromJson(text), sha };
  } catch (error) {
    if (error instanceof GitHubError && error.status === 404) {
      return { value: DEFAULT_ANNOUNCEMENT };
    }
    throw new Error("Não foi possível ler o aviso do GitHub.", { cause: error });
  }
}

/** Versão atual, para o painel. Dá erro se o GitHub falhar, para não editar dados antigos. */
export async function loadAnnouncement(): Promise<Announcement> {
  return getGitHubConfig().token ? (await readGitHub()).value : loadLocal();
}

/** Aviso para as páginas públicas, ou null se estiver desativado. Nunca dá erro. */
export async function loadActiveAnnouncement(): Promise<Announcement | null> {
  const cached = cache.__caixaAnnouncement;
  let value = cached?.value;

  if (!cached || cached.expires < Date.now()) {
    try {
      value = await loadAnnouncement();
    } catch (error) {
      console.error("Falha ao ler o aviso; a usar a última cópia:", error);
      value ??= await loadLocal();
    }
    remember(value);
  }

  return value?.enabled ? value : null;
}

export async function saveAnnouncement(
  announcement: Announcement,
): Promise<{ success: true; localOnly: boolean } | { success: false; error: string }> {
  const json = `${JSON.stringify(announcement, null, 2)}\n`;
  const { token } = getGitHubConfig();

  if (token) {
    try {
      const { sha } = await readGitHub();
      await writeGitHubFile(
        FILE,
        json,
        `update(aviso): ${announcement.enabled ? "ativar" : "desativar"} barra de avisos`,
        sha,
      );
    } catch (error) {
      console.error("Erro ao guardar o aviso no GitHub:", error);
      return { success: false, error: "Não foi possível guardar o aviso no GitHub. Tente novamente." };
    }
  }

  try {
    await fs.writeFile(LOCAL_PATH, json, "utf8");
  } catch (error) {
    // Com o GitHub ativo, a cópia local é só uma reserva.
    if (!token) {
      console.error("Erro ao guardar content/aviso.json:", error);
      return { success: false, error: "Não foi possível guardar o aviso no ficheiro local." };
    }
  }

  remember(announcement);
  return { success: true, localOnly: !token };
}

import fs from "node:fs/promises";
import path from "node:path";
import { unstable_rethrow } from "next/navigation";
import {
  getGitHubConfig,
  GitHubError,
  readGitHubFile,
  requestGitHub,
  writeGitHubFile,
} from "@/lib/github";
import type { NewsArticle } from "@/lib/newsletterData";
import { sanitizeArticle } from "@/lib/sanitizeArticle";

const NEWS_FILE = "content/noticias.json";
const LOCAL_JSON_PATH = path.join(process.cwd(), "content", "noticias.json");
const LOCAL_IMAGES_DIR = path.join(process.cwd(), "public", "images", "noticias");

/**
 * Lê todas as notícias. Quando o GitHub está configurado, o repositório é a
 * fonte de verdade; o ficheiro local é apenas usado no modo de desenvolvimento.
 */
export async function loadAllNews(): Promise<NewsArticle[]> {
  return (await loadNewsVersion()).news;
}

/** As notícias e o sha dessa versão no GitHub (sem sha em modo local). */
async function loadNewsVersion(): Promise<{ news: NewsArticle[]; sha?: string }> {
  if (!getGitHubConfig().token) return { news: await loadLocalNews() };

  try {
    const { text, sha } = await readGitHubFile(NEWS_FILE);
    return { news: (JSON.parse(text) as NewsArticle[]).map(sanitizeArticle), sha };
  } catch (error) {
    if (!(error instanceof GitHubError)) throw error;
    throw new Error(`Não foi possível ler as notícias do GitHub (${error.status}).`, {
      cause: error,
    });
  }
}

/** Grava a lista de notícias: no GitHub, se configurado, e na cópia local. */
async function saveNewsList(
  news: NewsArticle[],
  sha: string | undefined,
  message: string,
): Promise<{ localOnly: boolean; commitSha?: string }> {
  // TEMPORÁRIO: a versão anterior do site ainda lê `category` destes dados e falha
  // sem ela. Retirar, com as categorias do JSON, quando esta versão estiver no ar.
  const json = JSON.stringify(
    news.map((article) => ({ category: { pt: "", en: "" }, ...article })),
    null,
    2,
  );
  const useGitHub = Boolean(getGitHubConfig().token);
  let commitSha: string | undefined;

  if (useGitHub) {
    try {
      ({ commitSha } = await writeGitHubFile(NEWS_FILE, json, message, sha));
    } catch (error) {
      if (!(error instanceof GitHubError)) throw error;
      throw new Error(
        error.isConflict
          ? "As notícias foram alteradas por outra pessoa ao mesmo tempo. Tente novamente."
          : `Não foi possível gravar as notícias no GitHub (${error.status}).`,
        { cause: error },
      );
    }
  }

  try {
    await fs.mkdir(path.dirname(LOCAL_JSON_PATH), { recursive: true });
    await fs.writeFile(LOCAL_JSON_PATH, json, "utf8");
  } catch (error) {
    // Com o GitHub ativo, a cópia local é só uma reserva.
    if (!useGitHub) {
      throw new Error("Não foi possível gravar as notícias no ficheiro local.", { cause: error });
    }
    console.error("Erro ao gravar content/noticias.json local:", error);
  }

  return { localOnly: !useGitHub, commitSha };
}

/**
 * Lê as notícias do ficheiro local (incluído na imagem Docker no build).
 */
async function loadLocalNews(): Promise<NewsArticle[]> {
  try {
    const raw = await fs.readFile(LOCAL_JSON_PATH, "utf8");
    return (JSON.parse(raw) as NewsArticle[]).map(sanitizeArticle);
  } catch (error) {
    console.error("Erro ao ler content/noticias.json:", error);
    throw new Error("Não foi possível ler o ficheiro local de notícias.");
  }
}

/**
 * Fonte de dados para as páginas públicas. Rascunhos nunca são devolvidos.
 * Se o GitHub falhar (token inválido, limite de pedidos, indisponibilidade),
 * usa a cópia incluída na imagem para o site público nunca ficar em baixo.
 * O painel de administração continua a usar só o GitHub, para nunca gravar
 * por cima de dados mais recentes com uma cópia desatualizada.
 */
export async function loadPublishedNews(): Promise<NewsArticle[]> {
  let articles: NewsArticle[];
  try {
    articles = await loadAllNews();
  } catch (error) {
    // Deixa passar os sinais internos do Next.js (ex.: renderização dinâmica).
    unstable_rethrow(error);
    console.error(
      "Falha ao ler notícias do GitHub; a usar a cópia local incluída na imagem:",
      error,
    );
    articles = await loadLocalNews();
  }

  return articles
    .filter((article) => article.status === "publicada")
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

interface NewsImageFile {
  filename: string;
  buffer: Buffer;
}

/** Novas imagens a guardar com a notícia: o banner e a dos cartões. */
export interface NewsImageFiles {
  image?: NewsImageFile;
  cardImage?: NewsImageFile;
}

/** Guarda uma imagem localmente e no GitHub, e devolve o caminho a gravar na notícia. */
async function saveNewsImage({ filename, buffer }: NewsImageFile): Promise<string> {
  const name = filename.toLowerCase().replace(/[^a-z0-9.-]/g, "-");
  const useGitHub = Boolean(getGitHubConfig().token);

  try {
    await fs.mkdir(LOCAL_IMAGES_DIR, { recursive: true });
    await fs.writeFile(path.join(LOCAL_IMAGES_DIR, name), buffer);
  } catch (error) {
    if (!useGitHub) {
      throw new Error("Não foi possível guardar a imagem no sistema de ficheiros local.", {
        cause: error,
      });
    }
    console.error("Erro ao guardar imagem localmente:", error);
  }

  if (useGitHub) {
    try {
      await writeGitHubFile(
        `public/images/noticias/${name}`,
        buffer,
        `feat(noticias): upload imagem ${name}`,
      );
    } catch (error) {
      const status = error instanceof GitHubError ? ` (${error.status})` : "";
      throw new Error(`Não foi possível enviar a imagem para o GitHub${status}.`, { cause: error });
    }
  }

  return `/images/noticias/${name}`;
}

/**
 * Guarda a notícia localmente e comita no repositório GitHub caso GITHUB_TOKEN esteja configurado.
 */
export async function saveNewsArticle(
  article: NewsArticle,
  images: NewsImageFiles = {},
): Promise<{ success: boolean; localOnly: boolean; commitSha?: string; error?: string }> {
  try {
    const { news, sha } = await loadNewsVersion();

    for (const key of ["image", "cardImage"] as const) {
      const file = images[key];
      if (file) article[key] = await saveNewsImage(file);
    }

    const exists = news.some((item) => item.slug === article.slug);
    const updatedNews = exists
      ? news.map((item) => (item.slug === article.slug ? article : item))
      : [article, ...news];
    const newArticleAction = article.status === "publicada" ? "publicar" : "criar rascunho de";
    const message = exists
      ? `update(noticias): atualizar notícia "${article.title.pt}"`
      : `feat(noticias): ${newArticleAction} "${article.title.pt}"`;

    return { success: true, ...(await saveNewsList(updatedNews, sha, message)) };
  } catch (error) {
    console.error("Erro ao guardar notícia:", error);
    return {
      success: false,
      localOnly: !getGitHubConfig().token,
      error: error instanceof Error ? error.message : "Erro desconhecido",
    };
  }
}

/** Remove uma notícia pelo slug. */
export async function deleteNewsArticle(
  slug: string,
): Promise<{ success: boolean; localOnly: boolean; error?: string }> {
  try {
    const { news, sha } = await loadNewsVersion();
    const target = news.find((item) => item.slug === slug);
    if (!target) throw new Error("Notícia não encontrada.");

    const { localOnly } = await saveNewsList(
      news.filter((item) => item.slug !== slug),
      sha,
      `chore(noticias): remover notícia "${target.title.pt}"`,
    );
    return { success: true, localOnly };
  } catch (error) {
    console.error("Erro ao remover notícia:", error);
    return {
      success: false,
      localOnly: !getGitHubConfig().token,
      error: error instanceof Error ? error.message : "Erro ao remover notícia",
    };
  }
}

/**
 * Consulta o estado do deployment através da GitHub Actions API.
 */
export async function getDeploymentStatus(): Promise<{
  status: "success" | "in_progress" | "queued" | "failure" | "local" | "unknown";
  message: string;
  runUrl?: string;
  updatedAt?: string;
  commitSha?: string;
}> {
  const { token, branch } = getGitHubConfig();

  if (!token) {
    return {
      status: "local",
      message: "Modo Local: alterações guardadas em content/noticias.json.",
    };
  }

  try {
    const res = await requestGitHub(
      `actions/runs?branch=${encodeURIComponent(branch)}&per_page=1`,
    );

    const data = await res.json();
    const runs = data.workflow_runs;
    if (!runs || runs.length === 0) {
      return {
        status: "unknown",
        message: "Nenhuma ação de deployment registada recentemente.",
      };
    }

    const latest = runs[0];
    const runUrl = latest.html_url;
    const updatedAt = latest.updated_at;
    const commitSha = latest.head_sha?.slice(0, 7);

    if (latest.status === "in_progress") {
      return {
        status: "in_progress",
        message: "Deployment em progresso no GitHub Actions...",
        runUrl,
        updatedAt,
        commitSha,
      };
    }

    if (latest.status === "queued") {
      return {
        status: "queued",
        message: "Deployment em fila de espera...",
        runUrl,
        updatedAt,
        commitSha,
      };
    }

    if (latest.conclusion === "success") {
      return {
        status: "success",
        message: "Último deployment concluído com sucesso.",
        runUrl,
        updatedAt,
        commitSha,
      };
    }

    if (latest.conclusion === "failure") {
      return {
        status: "failure",
        message: "O último deployment falhou. Verifique os logs no GitHub.",
        runUrl,
        updatedAt,
        commitSha,
      };
    }

    return {
      status: "unknown",
      message: `Estado: ${latest.status} (${latest.conclusion || "aguardando"})`,
      runUrl,
      updatedAt,
      commitSha,
    };
  } catch (error) {
    console.error("Erro ao consultar o estado do deployment:", error);
    return {
      status: "unknown",
      message: "Não foi possível verificar o estado do deployment.",
    };
  }
}

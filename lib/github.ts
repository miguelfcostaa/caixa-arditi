export interface GitHubConfig {
  token?: string;
  repository: string;
  branch: string;
}

const READ_TIMEOUT_MS = 8_000;
const WRITE_TIMEOUT_MS = 60_000;

export function getGitHubConfig(): GitHubConfig {
  return {
    token: process.env.GITHUB_TOKEN?.trim(),
    repository: process.env.GITHUB_REPOSITORY?.trim() || "miguelfcostaa/caixa-arditi",
    branch: process.env.GITHUB_BRANCH?.trim() || "main",
  };
}

export class GitHubError extends Error {
  constructor(readonly status: number) {
    super(`GitHub respondeu ${status}`);
    this.name = "GitHubError";
  }

  /** O ficheiro mudou no GitHub depois de o termos lido. */
  get isConflict() {
    return this.status === 409;
  }
}

/** Pedido autenticado à API do repositório. Dá GitHubError se a resposta não for de sucesso. */
export async function requestGitHub(path: string, init: RequestInit = {}): Promise<Response> {
  const { token, repository } = getGitHubConfig();
  const res = await fetch(`https://api.github.com/repos/${repository}/${path}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(READ_TIMEOUT_MS),
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github.v3+json",
      "User-Agent": "caixa-web-admin",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
    },
  });
  if (!res.ok) throw new GitHubError(res.status);
  return res;
}

/** Lê um ficheiro de texto e o sha dessa versão, necessário para a substituir. */
export async function readGitHubFile(path: string): Promise<{ text: string; sha: string }> {
  const { branch } = getGitHubConfig();
  const res = await requestGitHub(`contents/${path}?ref=${encodeURIComponent(branch)}`);
  const data = await res.json();
  return { text: Buffer.from(data.content, "base64").toString("utf8"), sha: data.sha };
}

/**
 * Cria ou substitui um ficheiro com um commit. Para substituir, `sha` tem de ser
 * o da versão lida: se entretanto mudou, o GitHub recusa em vez de perder dados.
 */
export async function writeGitHubFile(
  path: string,
  content: string | Buffer,
  message: string,
  sha?: string,
): Promise<{ commitSha?: string }> {
  const res = await requestGitHub(`contents/${path}`, {
    method: "PUT",
    signal: AbortSignal.timeout(WRITE_TIMEOUT_MS),
    body: JSON.stringify({
      message,
      content: Buffer.from(content).toString("base64"),
      sha,
      branch: getGitHubConfig().branch,
    }),
  });
  const data = await res.json();
  return { commitSha: data.commit?.sha };
}

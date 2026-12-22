import { createReadStream } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import {
  getFileExtension,
  IMAGE_CONTENT_TYPES,
  VIDEO_CONTENT_TYPES,
} from "@/lib/newsMedia";

const MEDIA_DIRECTORY = path.join(
  process.cwd(),
  "public",
  "images",
  "noticias",
);

const CONTENT_TYPES: Record<string, string> = {
  ...IMAGE_CONTENT_TYPES,
  ...VIDEO_CONTENT_TYPES,
};

type ByteRange = { start: number; end: number };

/**
 * Interpreta o cabeçalho Range (um único intervalo). O Safari só reproduz
 * vídeos de servidores que respondem a pedidos parciais.
 */
function parseRange(
  header: string | null,
  size: number,
): ByteRange | "invalid" | null {
  const match = header?.match(/^bytes=(\d*)-(\d*)$/);
  if (!match || (!match[1] && !match[2])) {
    return null;
  }

  const start = match[1]
    ? Number(match[1])
    : Math.max(0, size - Number(match[2]));
  const end =
    match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;

  return start > end || start >= size ? "invalid" : { start, end };
}

function mediaResponse(
  request: Request,
  filename: string,
  size: number,
  getBody: (range: ByteRange) => BodyInit,
) {
  const headers: Record<string, string> = {
    "Content-Type":
      CONTENT_TYPES[getFileExtension(filename)] || "application/octet-stream",
    "Cache-Control": "public, max-age=31536000, immutable",
    "X-Content-Type-Options": "nosniff",
    "Accept-Ranges": "bytes",
  };

  const range = parseRange(request.headers.get("range"), size);

  if (range === "invalid") {
    return new Response(null, {
      status: 416,
      headers: { "Content-Range": `bytes */${size}` },
    });
  }

  if (range) {
    return new Response(getBody(range), {
      status: 206,
      headers: {
        ...headers,
        "Content-Length": String(range.end - range.start + 1),
        "Content-Range": `bytes ${range.start}-${range.end}/${size}`,
      },
    });
  }

  return new Response(getBody({ start: 0, end: size - 1 }), {
    headers: { ...headers, "Content-Length": String(size) },
  });
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ filename: string }> },
) {
  const { filename } = await params;

  if (!/^[a-z0-9][a-z0-9._-]*$/i.test(filename)) {
    return new Response("Ficheiro inválido.", { status: 400 });
  }

  try {
    const filePath = path.join(MEDIA_DIRECTORY, filename);
    const { size } = await fs.stat(filePath);
    return mediaResponse(
      request,
      filename,
      size,
      (range) =>
        Readable.toWeb(createReadStream(filePath, range)) as ReadableStream,
    );
  } catch {
    // Em produção, o filesystem pode ser imutável. Tenta a cópia no GitHub.
  }

  const token = process.env.GITHUB_TOKEN?.trim();
  const repository =
    process.env.GITHUB_REPOSITORY?.trim() || "miguelfcostaa/caixa-arditi";
  const branch = process.env.GITHUB_BRANCH?.trim() || "main";
  const headers: Record<string, string> = {
    Accept: "application/vnd.github.raw",
    "User-Agent": "caixa-web",
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(
    `https://api.github.com/repos/${repository}/contents/public/images/noticias/${encodeURIComponent(filename)}?ref=${encodeURIComponent(branch)}`,
    { headers, cache: "no-store" },
  );

  if (!response.ok) {
    return new Response("Ficheiro não encontrado.", { status: 404 });
  }

  const body = await response.arrayBuffer();
  return mediaResponse(request, filename, body.byteLength, ({ start, end }) =>
    body.slice(start, end + 1),
  );
}

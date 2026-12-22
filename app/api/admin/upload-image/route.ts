import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import { isAuthenticatedAdmin } from "@/lib/adminAuth";
import { getGitHubConfig, writeGitHubFile } from "@/lib/github";
import {
  getFileExtension,
  IMAGE_CONTENT_TYPES,
  isVideoFilename,
  MAX_VIDEO_SIZE_BYTES,
  MAX_VIDEO_SIZE_MB,
} from "@/lib/newsMedia";

export async function POST(request: Request) {
  const isAuth = await isAuthenticatedAdmin();
  if (!isAuth) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file || file.size === 0) {
      return NextResponse.json(
        { error: "Nenhum ficheiro foi fornecido." },
        { status: 400 },
      );
    }

    const ext = getFileExtension(file.name);
    const isVideo = isVideoFilename(file.name);

    if (!isVideo && !(ext in IMAGE_CONTENT_TYPES)) {
      return NextResponse.json(
        { error: "Formato não suportado. Use JPG, PNG, WebP, MP4 ou WebM." },
        { status: 400 },
      );
    }

    if (isVideo && file.size > MAX_VIDEO_SIZE_BYTES) {
      return NextResponse.json(
        { error: `O vídeo não pode ter mais de ${MAX_VIDEO_SIZE_MB} MB.` },
        { status: 413 },
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const baseName = file.name
      .replace(/\.[^/.]+$/, "")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "-")
      .slice(0, 30);
    const filename = `conteudo-${baseName}-${Date.now()}.${ext}`;

    // 1. Guardar localmente
    const localImagesDir = path.join(
      process.cwd(),
      "public",
      "images",
      "noticias",
    );
    await fs.mkdir(localImagesDir, { recursive: true });
    const localFilePath = path.join(localImagesDir, filename);
    await fs.writeFile(localFilePath, buffer);

    const relativeUrl = `/api/noticias/imagens/${filename}`;

    // 2. Se o GitHub Token estiver ativo, comita no GitHub
    if (getGitHubConfig().token) {
      try {
        await writeGitHubFile(
          `public/images/noticias/${filename}`,
          buffer,
          `feat(noticias): upload ${isVideo ? "vídeo" : "imagem"} inline ${filename}`,
        );
      } catch (err) {
        // Sem a cópia no GitHub, o ficheiro perdia-se no próximo deployment.
        console.error("Erro ao comitar ficheiro no GitHub:", err);
        await fs.rm(localFilePath, { force: true });
        return NextResponse.json(
          { error: "Não foi possível guardar o ficheiro no GitHub. Tente novamente." },
          { status: 502 },
        );
      }
    }

    return NextResponse.json({
      success: true,
      url: relativeUrl,
    });
  } catch (error) {
    console.error("Erro no upload de ficheiro:", error);
    return NextResponse.json(
      { error: "Erro ao processar o upload do ficheiro." },
      { status: 500 },
    );
  }
}


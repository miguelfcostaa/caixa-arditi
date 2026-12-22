import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAuthenticatedAdmin } from "@/lib/adminAuth";
import {
  deleteNewsArticle,
  loadAllNews,
  saveNewsArticle,
  type NewsImageFiles,
} from "@/lib/githubStorage";
import { NewsArticle } from "@/lib/newsletterData";
import { sanitizeArticle } from "@/lib/sanitizeArticle";

/** A notícia já está guardada: se isto falhar, as páginas só demoram mais a atualizar. */
function revalidateNewsPages(slug: string) {
  try {
    for (const page of ["/", "/noticias", `/noticias/${slug}`, "/sitemap.xml"]) {
      revalidatePath(page);
    }
  } catch (error) {
    console.error("Erro ao atualizar as páginas de notícias:", error);
  }
}

/** Preenche os campos em falta e limpa o HTML. */
function normalizeArticle(
  data: Partial<NewsArticle>,
  slug: string,
  titlePt: string,
): NewsArticle {
  return sanitizeArticle({
    slug: slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, "-"),
    status: data.status === "rascunho" ? "rascunho" : "publicada",
    publishedAt: data.publishedAt || new Date().toISOString().split("T")[0],
    title: {
      pt: titlePt.trim(),
      en: data.title?.en?.trim() || titlePt.trim(),
    },
    category: {
      pt: data.category?.pt?.trim() || "Geral",
      en: data.category?.en?.trim() || data.category?.pt?.trim() || "General",
    },
    date: {
      pt: data.date?.pt?.trim() || "",
      en: data.date?.en?.trim() || data.date?.pt?.trim() || "",
    },
    image: data.image?.trim() || "",
    cardImage: data.cardImage?.trim() || undefined,
    content: {
      pt: Array.isArray(data.content?.pt)
        ? data.content.pt.filter((p) => p && p.trim())
        : [],
      en: Array.isArray(data.content?.en)
        ? data.content.en.filter((p) => p && p.trim())
        : [],
    },
  });
}

export async function GET() {
  const isAuth = await isAuthenticatedAdmin();
  if (!isAuth) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const news = await loadAllNews();
  return NextResponse.json({ news });
}

export async function POST(request: Request) {
  const isAuth = await isAuthenticatedAdmin();
  if (!isAuth) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const contentType = request.headers.get("content-type") || "";
    let articleData: Partial<NewsArticle>;
    const images: NewsImageFiles = {};

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const rawJson = formData.get("data") as string;
      if (!rawJson) {
        return NextResponse.json(
          { error: "Dados da notícia não fornecidos." },
          { status: 400 },
        );
      }
      articleData = JSON.parse(rawJson);

      const cleanSlug = (articleData.slug || "noticia").toLowerCase();
      for (const [field, key, suffix] of [
        ["imageFile", "image", ""],
        ["cardImageFile", "cardImage", "-cartao"],
      ] as const) {
        const file = formData.get(field) as File | null;
        if (file && file.size > 0) {
          const ext = file.name.split(".").pop() || "jpg";
          images[key] = {
            filename: `${cleanSlug}${suffix}-${Date.now()}.${ext}`,
            buffer: Buffer.from(await file.arrayBuffer()),
          };
        }
      }
    } else {
      articleData = await request.json();
    }

    // Validações obrigatórias
    if (!articleData.title?.pt || !articleData.title?.pt.trim()) {
      return NextResponse.json(
        { error: "O título em português é obrigatório." },
        { status: 400 },
      );
    }

    if (!articleData.slug || !articleData.slug.trim()) {
      return NextResponse.json(
        { error: "O slug da notícia é obrigatório." },
        { status: 400 },
      );
    }

    const fullArticle = normalizeArticle(articleData, articleData.slug, articleData.title.pt);
    const result = await saveNewsArticle(fullArticle, images);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || "Erro ao guardar a notícia." },
        { status: 500 },
      );
    }

    revalidateNewsPages(fullArticle.slug);

    return NextResponse.json({
      success: true,
      article: fullArticle,
      localOnly: result.localOnly,
      commitSha: result.commitSha,
    });
  } catch (err) {
    console.error("Erro na API de notícias:", err);
    return NextResponse.json(
      { error: "Erro interno ao processar a notícia." },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request) {
  const isAuth = await isAuthenticatedAdmin();
  if (!isAuth) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const { slug } = await request.json();
    if (!slug) {
      return NextResponse.json(
        { error: "O identificador da notícia é obrigatório." },
        { status: 400 },
      );
    }

    const result = await deleteNewsArticle(slug);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || "Não foi possível remover a notícia." },
        { status: 404 },
      );
    }

    revalidateNewsPages(slug);

    return NextResponse.json({ success: true, localOnly: result.localOnly });
  } catch {
    return NextResponse.json(
      { error: "Erro ao processar a eliminação." },
      { status: 500 },
    );
  }
}


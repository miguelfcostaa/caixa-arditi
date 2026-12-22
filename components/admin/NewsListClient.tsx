"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Eye, ExternalLink } from "lucide-react";
import { NewsArticle } from "@/lib/newsletterData";
import { NewsImage } from "@/components/NewsImage";
import { Modal } from "@/components/Modal";
import { getCardImage } from "@/lib/newsImage";

const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** "2026-12-18" -> "18 dez 2026" */
function shortDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  return MONTHS[month - 1] && day ? `${day} ${MONTHS[month - 1]} ${year}` : date;
}

const iconButtonClass =
  "inline-flex h-10 w-10 items-center justify-center rounded-sm text-[#07213D]/65 transition-colors hover:bg-[#07213D]/5 hover:text-[#07213D] focus-visible:outline-2 focus-visible:outline-[#F85308]";

interface NewsListClientProps {
  initialNews: NewsArticle[];
}

export function NewsListClient({ initialNews }: NewsListClientProps) {
  const router = useRouter();
  const [news, setNews] = useState<NewsArticle[]>(initialNews);
  const [filter, setFilter] = useState<"all" | "publicada" | "rascunho">("all");
  const [deleteModalSlug, setDeleteModalSlug] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const deleteDialogRef = useRef<HTMLDialogElement>(null);

  const publishedCount = news.filter((n) => n.status === "publicada").length;
  const draftCount = news.filter((n) => n.status === "rascunho").length;

  const filteredNews = news.filter((item) => {
    if (filter === "all") return true;
    return item.status === filter;
  });

  const handleDelete = async (slug: string) => {
    setDeleting(true);
    setActionError(null);
    try {
      const res = await fetch("/api/admin/noticias", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug }),
      });

      if (!res.ok) {
        const data = await res.json();
        setActionError(data.error || "Erro ao remover a notícia.");
        setDeleting(false);
        return;
      }

      setNews((prev) => prev.filter((item) => item.slug !== slug));
      setDeleteModalSlug(null);
      setDeleting(false);
      router.refresh();
    } catch {
      setActionError("Erro de ligação ao servidor.");
      setDeleting(false);
    }
  };

  const targetArticleToDelete = news.find((n) => n.slug === deleteModalSlug);

  return (
    <div>
      {/* Cabeçalho da secção */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl font-extrabold text-[#07213D] sm:text-3xl">
          Notícias & Eventos
        </h2>

        <Link
          href="/admin/nova"
          className="inline-flex h-11 items-center gap-2 rounded-sm bg-[#F85308] px-5 text-sm font-bold text-white transition-colors hover:bg-[#d64505] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#07213D]"
        >
          <Plus aria-hidden="true" className="h-4 w-4" />
          Nova notícia
        </Link>
      </div>

      {/* Filtros */}
      <div
        role="group"
        aria-label="Mostrar"
        className="mt-6 flex gap-4 border-b border-[#07213D]/20 sm:gap-8"
      >
        {[
          { key: "all", label: "Todas", count: news.length },
          { key: "publicada", label: "Publicadas", count: publishedCount },
          { key: "rascunho", label: "Rascunhos", count: draftCount },
        ].map(({ key, label, count }) => (
          <button
            key={key}
            type="button"
            aria-pressed={filter === key}
            onClick={() => setFilter(key as typeof filter)}
            className="-mb-px min-h-11 whitespace-nowrap border-b-2 border-transparent text-sm font-semibold text-[#07213D]/65 transition-colors hover:text-[#07213D] focus-visible:outline-2 focus-visible:outline-[#F85308] aria-pressed:border-[#F85308] aria-pressed:text-[#07213D] cursor-pointer"
          >
            {label} <span className="font-normal tabular-nums">{count}</span>
          </button>
        ))}
      </div>

      {/* Erro */}
      {actionError && (
        <div role="alert" className="mt-6 rounded-sm bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {actionError}
        </div>
      )}

      {/* Lista */}
      {filteredNews.length === 0 ? (
        <div className="border-b border-[#07213D]/20 py-16 text-center">
          <p className="text-sm text-[#07213D]/70">
            {news.length === 0
              ? "Ainda não há notícias."
              : filter === "rascunho"
                ? "Não há rascunhos."
                : "Não há notícias publicadas."}
          </p>
          {news.length === 0 && (
            <Link
              href="/admin/nova"
              className="mt-3 inline-block text-sm font-bold text-[#07213D] underline underline-offset-4"
            >
              Criar a primeira notícia
            </Link>
          )}
        </div>
      ) : (
        <ul className="divide-y divide-[#07213D]/10 border-b border-[#07213D]/20">
          {filteredNews.map((article) => {
            const isPublished = article.status === "publicada";

            return (
              <li
                key={article.slug}
                className="grid grid-cols-[6rem_minmax(0,1fr)] items-start gap-x-4 gap-y-1 py-4 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-x-6 lg:grid-cols-[8rem_minmax(0,1fr)_6rem_7rem_auto] lg:items-center"
              >
                <div className="relative row-span-3 aspect-video overflow-hidden rounded-sm bg-slate-200 lg:row-span-1">
                  <NewsImage
                    src={getCardImage(article)}
                    alt=""
                    className="object-cover"
                    unoptimized
                  />
                </div>

                <h3 className="text-sm font-bold leading-snug text-[#07213D] sm:text-base">
                  <Link
                    href={`/admin/editar/${article.slug}`}
                    className="line-clamp-2 transition-colors hover:text-[#c23f03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F85308]"
                  >
                    {article.title.pt}
                  </Link>
                </h3>

                {/* Estado e data: numa linha no telemóvel, em colunas no computador */}
                <div className="flex gap-3 text-sm lg:contents">
                  <span className={`font-semibold ${isPublished ? "text-emerald-700" : "text-amber-700"}`}>
                    {isPublished ? "Publicada" : "Rascunho"}
                  </span>
                  <time
                    dateTime={article.publishedAt}
                    className="tabular-nums text-[#07213D]/70"
                  >
                    {shortDate(article.publishedAt)}
                  </time>
                </div>

                <div className="-ml-3 flex items-center gap-1 lg:ml-0">
                  <Link
                    href={`/admin/editar/${article.slug}`}
                    aria-label={`Editar: ${article.title.pt}`}
                    className="inline-flex h-10 items-center rounded-sm px-3 text-sm font-bold text-[#07213D] transition-colors hover:bg-[#07213D] hover:text-white focus-visible:outline-2 focus-visible:outline-[#F85308]"
                  >
                    Editar
                  </Link>

                  <Link
                    href={isPublished ? `/noticias/${article.slug}` : `/admin/preview/${article.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={isPublished ? "Ver no website" : "Pré-visualizar rascunho"}
                    aria-label={`${isPublished ? "Ver no website" : "Pré-visualizar rascunho"}: ${article.title.pt}`}
                    className={iconButtonClass}
                  >
                    {isPublished ? <ExternalLink className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Link>

                  <button
                    type="button"
                    onClick={() => {
                      setActionError(null);
                      setDeleteModalSlug(article.slug);
                    }}
                    title="Eliminar notícia"
                    aria-label={`Eliminar notícia: ${article.title.pt}`}
                    className={`${iconButtonClass} hover:bg-rose-50! hover:text-rose-700! cursor-pointer`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Modal de confirmação de eliminação */}
      {deleteModalSlug && targetArticleToDelete && (
        <Modal
          dialogRef={deleteDialogRef}
          labelledBy="delete-title"
          onClose={() => setDeleteModalSlug(null)}
          locked={deleting}
          className="w-[calc(100%-2rem)] max-w-sm rounded-sm bg-white text-[#07213D] shadow-2xl backdrop:bg-[#07213D]/40 backdrop:backdrop-blur-sm"
        >
          <div className="p-8">
            <h1 id="delete-title" className="text-lg font-extrabold text-[#07213D]">
              Eliminar notícia?
            </h1>
            <p className="mt-2 text-sm text-[#07213D]/60 leading-relaxed">
              Tem a certeza que pretende eliminar{" "}
              <strong className="text-[#07213D]">
                &ldquo;{targetArticleToDelete.title.pt}&rdquo;
              </strong>
              ? Esta ação não pode ser desfeita localmente.
            </p>

            {actionError && (
              <p role="alert" className="mt-4 text-sm font-semibold text-rose-700">
                {actionError}
              </p>
            )}

            <div className="mt-7 flex items-center justify-end gap-3">
              <button
                type="button"
                autoFocus
                onClick={() => deleteDialogRef.current?.close()}
                disabled={deleting}
                className="rounded-sm border border-slate-200 px-4 py-2 text-sm font-semibold text-[#07213D] hover:bg-slate-50 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => handleDelete(deleteModalSlug)}
                disabled={deleting}
                className="rounded-sm bg-rose-600 px-5 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
              >
                {deleting ? "A eliminar..." : "Eliminar"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

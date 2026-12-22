"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
ArrowLeft,
Eye,
ImageUp,
} from "lucide-react";
import { NewsArticle, NewsStatus } from "@/lib/newsletterData";
import { NewsImage } from "@/components/NewsImage";
import { PortugalFlag, UKFlag } from "@/components/Flags";
import { RichTextEditor } from "@/components/admin/RichTextEditor";

interface NewsFormProps {
initialArticle?: NewsArticle;
isNew?: boolean;
}

const MONTH_NAMES_PT = [
"Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
"Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

const MONTH_NAMES_EN = [
"January", "February", "March", "April", "May", "June",
"July", "August", "September", "October", "November", "December",
];

const CATEGORY_SUGGESTIONS_PT = [
"Iniciativas Comunitárias",
"Parcerias Institucionais",
"Investigação & Validação Clínica",
"Conferências & Ciência",
"Educação & Comunidade",
"Tecnologia & Inovação",
"Publicações Científicas",
];

const CATEGORY_SUGGESTIONS_EN = [
"Community Initiatives",
"Institutional Partnerships",
"Research & Clinical Validation",
"Conferences & Science",
"Education & Community",
"Technology & Innovation",
"Scientific Publications",
];

/** "2026-12-22" -> "Dezembro 2026" */
function monthLabel(date: string, months: string[]): string {
const [year, month] = date.split("-");
return `${months[Number(month) - 1]} ${year}`;
}

function generateSlug(text: string): string {
return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

function toInitialHtml(paragraphs?: string[]): string {
  if (!paragraphs || paragraphs.length === 0) return "";
  const joined = paragraphs.join("\n\n");
  if (/<[a-z][\s\S]*>/i.test(joined)) {
    return joined;
  }
  return paragraphs.map((p) => `<p>${p}</p>`).join("");
}

export function NewsForm({ initialArticle, isNew = false }: NewsFormProps) {
const router = useRouter();

const [activeTab, setActiveTab] = useState<"pt" | "en">("pt");
const [slugLocked, setSlugLocked] = useState(!isNew);
const [loading, setLoading] = useState(false);
const [error, setError] = useState<string | null>(null);
const [success, setSuccess] = useState<string | null>(null);

// Campos do formulário
const [status, setStatus] = useState<NewsStatus>(
    initialArticle?.status || "publicada",
);
const [savedStatus, setSavedStatus] = useState<NewsStatus | null>(
    initialArticle?.status ?? null,
);
const [publishedAt, setPublishedAt] = useState(
    () => initialArticle?.publishedAt || new Date().toISOString().split("T")[0],
);
const [slug, setSlug] = useState(initialArticle?.slug || "");

// Títulos
const [titlePt, setTitlePt] = useState(initialArticle?.title.pt || "");
const [titleEn, setTitleEn] = useState(initialArticle?.title.en || "");

// Categorias
const [categoryPt, setCategoryPt] = useState(initialArticle?.category.pt || "");
const [categoryEn, setCategoryEn] = useState(initialArticle?.category.en || "");

// Rótulos de data
const [datePt, setDatePt] = useState(
    initialArticle?.date.pt || (isNew ? monthLabel(publishedAt, MONTH_NAMES_PT) : ""),
);
const [dateEn, setDateEn] = useState(
    initialArticle?.date.en || (isNew ? monthLabel(publishedAt, MONTH_NAMES_EN) : ""),
);

// Imagem
const currentImage = initialArticle?.image || "";
const [imageFile, setImageFile] = useState<File | null>(null);
const [imagePreview, setImagePreview] = useState<string | null>(null);

// Imagem pequena dos cartões (opcional): sem ela, usa-se o banner
const [cardImage, setCardImage] = useState(initialArticle?.cardImage || "");
const [cardImageFile, setCardImageFile] = useState<File | null>(null);
const [cardImagePreview, setCardImagePreview] = useState<string | null>(null);
const ownCardImage = cardImagePreview || cardImage;

// Conteúdo / Parágrafos (como HTML do editor WYSIWYG)
const [contentPt, setContentPt] = useState(
    toInitialHtml(initialArticle?.content.pt),
);
const [contentEn, setContentEn] = useState(
    toInitialHtml(initialArticle?.content.en),
);

// Atualiza automaticamente os rótulos de data quando se escolhe uma data
const handleDateChange = (newDate: string) => {
    setPublishedAt(newDate);
    if (newDate) {
    const [yearStr, monthStr] = newDate.split("-");
    const monthIdx = parseInt(monthStr, 10) - 1;
    const year = yearStr;
    if (monthIdx >= 0 && monthIdx < 12) {
        if (!datePt || isNew) setDatePt(`${MONTH_NAMES_PT[monthIdx]} ${year}`);
        if (!dateEn || isNew) setDateEn(`${MONTH_NAMES_EN[monthIdx]} ${year}`);
    }
    }
};

const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
    setImageFile(file);
    const url = URL.createObjectURL(file);
    setImagePreview(url);
    }
};

const handleCardImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
    setCardImageFile(file);
    setCardImagePreview(URL.createObjectURL(file));
    }
    // Permite voltar a escolher o mesmo ficheiro depois de o retirar
    e.target.value = "";
};

const removeCardImage = () => {
    setCardImage("");
    setCardImageFile(null);
    setCardImagePreview(null);
};

const handleSubmit = async (e?: React.FormEvent, isPreview = false) => {
    if (e) e.preventDefault();
    // A pré-visualização grava como rascunho: numa notícia publicada, isso tira-a do site.
    if (
    isPreview &&
    savedStatus === "publicada" &&
    !window.confirm(
        "Esta notícia está no site. Para a pré-visualizar, sai do site até voltar a guardá-la como publicada. Continuar?",
    )
    ) {
    return;
    }
    setError(null);
    setSuccess(null);

    if (!titlePt.trim()) {
    setError("O título em português é obrigatório.");
    setActiveTab("pt");
    return;
    }

    if (!slug.trim()) {
    setError("Falta o endereço da notícia.");
    return;
    }

    setLoading(true);

    try {
    const cleanPt = contentPt.trim() === "<p></p>" ? "" : contentPt.trim();
    const cleanEn = contentEn.trim() === "<p></p>" ? "" : contentEn.trim();

    const paragraphsPt = cleanPt ? [cleanPt] : [titlePt.trim()];
    const paragraphsEn = cleanEn ? [cleanEn] : paragraphsPt;

    const articlePayload: Partial<NewsArticle> = {
        slug: slug.trim().toLowerCase(),
        status: isPreview ? "rascunho" : status,
        publishedAt,
        title: {
        pt: titlePt.trim(),
        en: titleEn.trim() || titlePt.trim(),
        },
        category: {
        pt: categoryPt.trim() || "Geral",
        en: categoryEn.trim() || categoryPt.trim() || "General",
        },
        date: {
        pt: datePt.trim() || publishedAt,
        en: dateEn.trim() || datePt.trim() || publishedAt,
        },
        image: currentImage,
        cardImage: cardImage || undefined,
        content: {
        pt: paragraphsPt,
        en: paragraphsEn,
        },
    };

    const formData = new FormData();
    formData.append("data", JSON.stringify(articlePayload));
    if (imageFile) {
        formData.append("imageFile", imageFile);
    }
    if (cardImageFile) {
        formData.append("cardImageFile", cardImageFile);
    }

    const res = await fetch("/api/admin/noticias", {
        method: "POST",
        body: formData,
    });

    const resData = await res.json();

    if (!res.ok) {
        setError(resData.error || "Ocorreu um erro ao gravar a notícia.");
        setLoading(false);
        return;
    }

    setSuccess(
        resData.localOnly
        ? "Guardada só neste computador."
        : articlePayload.status === "publicada"
        ? "Guardada e publicada no site."
        : "Guardada. Fica por publicar.",
    );
    setSavedStatus(articlePayload.status ?? null);

    if (isPreview) {
        window.open(`/admin/preview/${articlePayload.slug}`, "_blank");
        setLoading(false);
    } else {
        setTimeout(() => {
        router.push("/admin");
        router.refresh();
        }, 1200);
    }
    } catch (err) {
    setError(err instanceof Error ? err.message : "Erro ao submeter notícia.");
    setLoading(false);
    }
};

const submitRef = useRef(handleSubmit);
useEffect(() => {
    submitRef.current = handleSubmit;
});

useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        submitRef.current(undefined, false);
    }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
}, []);

const fieldClass =
    "mt-2 block w-full rounded-lg border border-[#07213D]/25 bg-white px-3 py-2.5 text-sm text-[#07213D] focus:outline-2 focus:outline-offset-2 focus:outline-[#F85308]";
const isPt = activeTab === "pt";

return (
    <form onSubmit={(e) => handleSubmit(e, false)}>
    {/* Título e ações numa linha, sempre visível por baixo do topo */}
    <div className="sticky top-20 z-35 -mx-4 mb-6 border-b border-[#07213D]/10 bg-white/95 px-4 backdrop-blur-md sm:mx-0 sm:px-0">
        <div className="flex h-16 items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <Link
            href="/admin"
            aria-label="Voltar"
            title="Voltar"
            className="-ml-2 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#07213D]/70 transition-colors hover:bg-[#07213D]/5 hover:text-[#07213D]"
            >
            <ArrowLeft aria-hidden="true" className="h-5 w-5" />
            </Link>
            <h2 className="truncate text-lg font-extrabold text-[#07213D] sm:text-xl">
            {isNew ? "Nova" : "Editar"}
            <span className="max-sm:sr-only"> notícia</span>
            </h2>
            {savedStatus && (
            <span className="hidden shrink-0 items-center gap-1.5 border-l border-[#07213D]/15 pl-3 text-sm font-medium text-[#07213D]/70 sm:inline-flex">
                <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${savedStatus === "publicada" ? "bg-emerald-500" : "bg-amber-500"}`}
                />
                {savedStatus === "publicada" ? "No site" : "Por publicar"}
            </span>
            )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
            <button
            type="button"
            onClick={(e) => handleSubmit(e, true)}
            disabled={loading}
            aria-label="Pré-visualizar"
            title="Pré-visualizar"
            className="inline-flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-[#07213D]/75 transition-colors hover:bg-[#07213D]/5 hover:text-[#07213D] disabled:opacity-50 cursor-pointer"
            >
            <Eye aria-hidden="true" className="h-4 w-4" />
            <span className="hidden sm:inline">Pré-visualizar</span>
            </button>
            <button
            type="submit"
            disabled={loading}
            className="h-10 rounded-xl bg-[#F85308] px-4 text-sm font-bold text-white transition-colors hover:bg-[#d64505] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#07213D] disabled:opacity-50 cursor-pointer sm:px-5"
            >
            {loading
                ? "A guardar..."
                : status === "publicada"
                ? savedStatus === "publicada" ? "Guardar" : "Publicar"
                : savedStatus === "publicada" ? "Tirar do site" : "Guardar rascunho"}
            </button>
        </div>
        </div>

        <div role="status">
        {success && (
            <p className="pb-3 text-sm font-semibold text-emerald-700">{success}</p>
        )}
        </div>
        {error && (
        <p role="alert" className="pb-3 text-sm font-semibold text-rose-700">
            Não foi guardada. {error}
        </p>
        )}
    </div>

    <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
        {/* A folha: a notícia pela ordem em que é lida no site */}
        <div className="-mx-4 border-y border-[#07213D]/15 bg-[#FCFAF9] px-4 pb-10 pt-5 sm:mx-0 sm:rounded-2xl sm:border-x sm:px-8">
        <div className="flex items-center justify-between gap-4">
            <div role="group" aria-label="Língua" className="flex gap-5">
            {(["pt", "en"] as const).map((lang) => (
                <button
                key={lang}
                type="button"
                aria-pressed={activeTab === lang}
                onClick={() => setActiveTab(lang)}
                className="inline-flex min-h-10 items-center gap-2 border-b-2 border-transparent text-sm font-semibold text-[#07213D]/70 hover:text-[#07213D] aria-pressed:border-[#F85308] aria-pressed:text-[#07213D] cursor-pointer"
                >
                {lang === "pt" ? (
                    <PortugalFlag className="h-3.5 w-5 shrink-0 overflow-hidden rounded-[2px]" />
                ) : (
                    <UKFlag className="h-3.5 w-5 shrink-0 overflow-hidden rounded-[2px]" />
                )}
                {lang === "pt" ? "Português" : "Inglês"}
                </button>
            ))}
            </div>
            <span className="text-sm text-[#07213D]/70">{isPt ? datePt : dateEn || datePt}</span>
        </div>

        <div className="relative mt-5 h-[190px] overflow-hidden bg-slate-200">
            <NewsImage
            src={imagePreview || currentImage}
            alt={titlePt.trim() || "Imagem da notícia"}
            className="object-cover object-center"
            unoptimized
            />
            <label className="absolute bottom-3 right-3 inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full bg-[#07213D] px-4 text-sm font-bold text-white hover:bg-[#0d335c] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#F85308]">
            <ImageUp aria-hidden="true" className="h-4 w-4" />
            {imagePreview || currentImage ? "Trocar imagem" : "Escolher imagem"}
            <input
                type="file"
                accept="image/png, image/jpeg, image/webp"
                onChange={handleImageFileChange}
                className="sr-only"
            />
            </label>
        </div>
        <p className="mt-2 text-xs text-[#07213D]/70">
            {imageFile
            ? `${imageFile.name} entra quando guardar.`
            : "Banner da notícia. PNG, JPG ou WebP, aparece cortado nesta faixa."}
        </p>

        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-xl bg-slate-200 sm:w-60">
            <NewsImage
                src={ownCardImage || imagePreview || currentImage}
                alt="Imagem pequena da notícia"
                className="object-cover object-center"
                unoptimized
            />
            </div>
            <div className="text-sm text-[#07213D]">
            <p className="font-semibold">Imagem pequena (opcional)</p>
            <p className="mt-1 text-[#07213D]/70">
                {cardImageFile
                ? `${cardImageFile.name} entra quando guardar.`
                : ownCardImage
                ? "Aparece nos cartões das notícias."
                : "Aparece nos cartões das notícias. Se não escolher nenhuma, usa o banner."}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
                <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-[#07213D]/30 px-4 font-bold hover:bg-[#07213D]/5 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#F85308]">
                <ImageUp aria-hidden="true" className="h-4 w-4" />
                {ownCardImage ? "Trocar imagem" : "Escolher outra"}
                <input
                    type="file"
                    accept="image/png, image/jpeg, image/webp"
                    onChange={handleCardImageFileChange}
                    className="sr-only"
                />
                </label>
                {ownCardImage && (
                <button
                    type="button"
                    onClick={removeCardImage}
                    className="min-h-10 font-semibold underline underline-offset-4 cursor-pointer"
                >
                    Usar o banner
                </button>
                )}
            </div>
            </div>
        </div>

        <label className="mt-7 block">
            <span className="text-sm font-semibold text-[#07213D]/70">
            {isPt ? "Título" : "Título em inglês"}
            </span>
            <textarea
            key={activeTab}
            rows={1}
            lang={activeTab}
            value={isPt ? titlePt : titleEn}
            onChange={(e) => {
                const next = e.target.value.replace(/\n/g, " ");
                if (!isPt) {
                setTitleEn(next);
                return;
                }
                setTitlePt(next);
                if (!slugLocked && isNew) setSlug(generateSlug(next));
            }}
            onKeyDown={(e) => {
                if (e.key === "Enter") e.preventDefault();
            }}
            placeholder={isPt ? "O que aconteceu?" : "Se ficar vazio, usa o português"}
            className="mt-1 block w-full resize-none border-b-2 border-[#07213D]/20 bg-transparent pb-2 text-2xl font-extrabold leading-tight text-[#07213D] field-sizing-content placeholder:text-[#07213D]/50 focus:border-[#F85308] focus:outline-none sm:text-3xl"
            />
        </label>

        <div className="mt-7">
            <p className="text-sm font-semibold text-[#07213D]/70">
            {isPt ? "Texto" : "Texto em inglês"}
            </p>
            {isPt ? (
            <RichTextEditor
                key="pt"
                value={contentPt}
                onChange={setContentPt}
                placeholder="Escreva o conteúdo da notícia em português..."
                locale="pt"
            />
            ) : (
            <RichTextEditor
                key="en"
                value={contentEn}
                onChange={setContentEn}
                placeholder="Write the news article content in English..."
                locale="en"
            />
            )}
        </div>
        </div>

        {/* O que decide onde e quando aparece */}
        <aside className="space-y-8 text-sm font-semibold text-[#07213D] lg:sticky lg:top-42">
        <fieldset>
            <legend className="text-xl font-extrabold">Onde fica</legend>
            <div className="mt-3 grid gap-2">
            {(
                [
                ["publicada", "No site", "Toda a gente vê"],
                ["rascunho", "Por publicar", "Só se vê neste painel"],
                ] as const
            ).map(([value, label, hint]) => (
                <label
                key={value}
                className="cursor-pointer rounded-xl border border-[#07213D]/30 px-4 py-3 has-checked:border-[#07213D] has-checked:bg-[#07213D] has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#F85308]"
                >
                <input
                    type="radio"
                    name="status"
                    value={value}
                    checked={status === value}
                    onChange={() => setStatus(value)}
                    className="sr-only"
                />
                <span className="block text-base font-bold">{label}</span>
                <span className="block font-normal opacity-80">{hint}</span>
                </label>
            ))}
            </div>
        </fieldset>

        <fieldset>
            <legend className="text-xl font-extrabold">Data</legend>
            <label className="mt-3 block">
            Dia, para ordenar as notícias
            <input
                type="date"
                required
                value={publishedAt}
                onChange={(e) => handleDateChange(e.target.value)}
                className={fieldClass}
            />
            </label>
            <div className="mt-4 grid grid-cols-2 gap-3">
            <label>
                Como se lê
                <input
                type="text"
                value={datePt}
                onChange={(e) => setDatePt(e.target.value)}
                placeholder="Outubro 2026"
                className={fieldClass}
                />
            </label>
            <label>
                Em inglês
                <input
                type="text"
                value={dateEn}
                onChange={(e) => setDateEn(e.target.value)}
                placeholder="October 2026"
                className={fieldClass}
                />
            </label>
            </div>
        </fieldset>

        <fieldset>
            <legend className="text-xl font-extrabold">Categoria</legend>
            <label className="mt-3 block">
            Em português
            <input
                type="text"
                list="cat-suggestions-pt"
                value={categoryPt}
                onChange={(e) => setCategoryPt(e.target.value)}
                placeholder="Iniciativas Comunitárias"
                className={fieldClass}
            />
            </label>
            <label className="mt-4 block">
            Em inglês
            <input
                type="text"
                list="cat-suggestions-en"
                value={categoryEn}
                onChange={(e) => setCategoryEn(e.target.value)}
                placeholder="Community Initiatives"
                className={fieldClass}
            />
            </label>
            <datalist id="cat-suggestions-pt">
            {CATEGORY_SUGGESTIONS_PT.map((c) => (
                <option key={c} value={c} />
            ))}
            </datalist>
            <datalist id="cat-suggestions-en">
            {CATEGORY_SUGGESTIONS_EN.map((c) => (
                <option key={c} value={c} />
            ))}
            </datalist>
        </fieldset>

        <div>
            <label htmlFor="slug" className="text-xl font-extrabold">
            Endereço
            </label>
            <p className="mt-1 break-all font-normal text-[#07213D]/75">/noticias/{slug || "..."}</p>
            {!slugLocked && (
            <input
                id="slug"
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(generateSlug(e.target.value))}
                className={fieldClass}
            />
            )}
            <button
            type="button"
            onClick={() => setSlugLocked(!slugLocked)}
            className="mt-1 min-h-10 underline underline-offset-4 cursor-pointer"
            >
            {slugLocked ? "Mudar o endereço" : "Fixar o endereço"}
            </button>
        </div>
        </aside>
    </div>

    </form>
);
}

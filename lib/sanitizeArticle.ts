import sanitizeHtml from "sanitize-html";
import type { NewsArticle } from "@/lib/newsletterData";
import { isVideoFilename } from "@/lib/newsMedia";

/**
 * Lista de permissões alinhada com o editor TipTap (StarterKit com h2/h3,
 * Underline, Link, imagem e vídeo personalizados). Tudo o resto é removido,
 * incluindo <script>, handlers on*, iframes e URLs javascript:.
 */
const CSS_LENGTH = /^(?:auto|\d+(?:\.\d+)?(?:px|%|rem|em|vh|vw)|calc\([\d.\s%+\-*/a-z]+\))$/i;

/** Só são aceites vídeos carregados no painel, nunca de outros sites. */
const VIDEO_SRC = /^\/(?:api\/noticias\/imagens|images\/noticias)\/[a-z0-9][a-z0-9._-]*$/i;

function videoTag(src = "") {
  return {
    tagName: "video",
    attribs: { src, controls: "", playsinline: "", preload: "metadata" },
  };
}

const SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    "p",
    "br",
    "h2",
    "h3",
    "strong",
    "b",
    "em",
    "i",
    "u",
    "s",
    "code",
    "pre",
    "blockquote",
    "ul",
    "ol",
    "li",
    "hr",
    "a",
    "img",
    "video",
  ],
  allowedAttributes: {
    a: ["href", "target", "rel", "class"],
    img: [
      "src",
      "alt",
      "class",
      "style",
      "data-layout",
      "data-width",
      "data-height",
      "width",
      "height",
    ],
    video: ["src", "controls", "playsinline", "preload"],
    ol: ["start"],
  },
  allowedSchemes: ["http", "https", "mailto"],
  allowedSchemesByTag: {
    img: ["http", "https"],
  },
  allowProtocolRelative: false,
  allowedStyles: {
    img: {
      width: [CSS_LENGTH],
      "max-width": [CSS_LENGTH],
      height: [CSS_LENGTH],
      "max-height": [CSS_LENGTH],
      "object-fit": [/^(?:cover|contain|fill|none|scale-down)$/],
      "vertical-align": [/^(?:top|middle|bottom|baseline)$/],
      display: [/^(?:block|inline|inline-block)$/],
      margin: [/^[\d.\sa-z%-]+$/i],
    },
  },
  exclusiveFilter: (frame) =>
    frame.tag === "video" && !VIDEO_SRC.test(frame.attribs.src ?? ""),
  transformTags: {
    // Vídeos inseridos como imagem (antes de o editor os suportar) passam a <video>.
    img: (tagName, attribs) =>
      isVideoFilename(attribs.src ?? "")
        ? videoTag(attribs.src)
        : { tagName, attribs },
    video: (_tagName, attribs) => videoTag(attribs.src),
    a: (tagName, attribs) => ({
      tagName,
      attribs: attribs.target === "_blank"
        ? { ...attribs, rel: "noopener noreferrer" }
        : attribs,
    }),
  },
};

export function sanitizeArticleHtml(html: string): string {
  return sanitizeHtml(html, SANITIZE_OPTIONS);
}

/**
 * Remove HTML perigoso de todos os blocos de conteúdo de uma notícia.
 */
export function sanitizeArticle(article: NewsArticle): NewsArticle {
  return {
    ...article,
    content: {
      pt: (article.content?.pt ?? []).map(sanitizeArticleHtml),
      en: (article.content?.en ?? []).map(sanitizeArticleHtml),
    },
  };
}

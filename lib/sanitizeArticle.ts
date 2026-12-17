import sanitizeHtml from "sanitize-html";
import type { NewsArticle } from "@/lib/newsletterData";

/**
 * Lista de permissões alinhada com o editor TipTap (StarterKit com h2/h3,
 * Underline, Link e a imagem personalizada). Tudo o resto é removido,
 * incluindo <script>, handlers on*, iframes e URLs javascript:.
 */
const CSS_LENGTH = /^(?:auto|\d+(?:\.\d+)?(?:px|%|rem|em|vh|vw)|calc\([\d.\s%+\-*/a-z]+\))$/i;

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
  transformTags: {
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

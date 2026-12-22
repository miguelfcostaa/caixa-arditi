/** Tipos de ficheiro aceites nas notícias (partilhado entre o editor e o servidor). */
export const IMAGE_CONTENT_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export const VIDEO_CONTENT_TYPES: Record<string, string> = {
  mp4: "video/mp4",
  webm: "video/webm",
};

/** Os vídeos ficam no repositório GitHub, que recusa ficheiros acima de 100 MB. */
export const MAX_VIDEO_SIZE_MB = 50;
export const MAX_VIDEO_SIZE_BYTES = MAX_VIDEO_SIZE_MB * 1024 * 1024;

export function getFileExtension(filename: string): string {
  return filename.includes(".")
    ? (filename.split(".").pop() ?? "").toLowerCase()
    : "";
}

export function isVideoFilename(filename: string): boolean {
  return getFileExtension(filename) in VIDEO_CONTENT_TYPES;
}

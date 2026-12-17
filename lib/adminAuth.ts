import crypto from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "caixa_admin_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 dias

const MIN_PASSWORD_LENGTH = 12;
const MIN_SECRET_LENGTH = 32;

/**
 * Não existem valores por defeito: sem configuração válida o painel fica
 * bloqueado (fail closed) em vez de aceitar credenciais conhecidas.
 */
function getAdminPassword(): string | null {
  const password = process.env.ADMIN_PASSWORD;
  if (!password || password.length < MIN_PASSWORD_LENGTH) {
    return null;
  }
  return password;
}

function getSessionSecret(): string | null {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < MIN_SECRET_LENGTH) {
    return null;
  }
  return secret;
}

/**
 * Indica se ADMIN_PASSWORD e ADMIN_SESSION_SECRET estão configurados corretamente.
 */
export function isAdminConfigured(): boolean {
  return getAdminPassword() !== null && getSessionSecret() !== null;
}

/**
 * Valida a palavra-passe de administração em tempo constante para prevenir timing attacks.
 */
export function verifyAdminPassword(password: string): boolean {
  const expectedPassword = getAdminPassword();
  if (!expectedPassword || !getSessionSecret()) {
    return false;
  }

  // Compara resumos de tamanho fixo para não revelar o comprimento da palavra-passe.
  const inputHash = crypto.createHash("sha256").update(password).digest();
  const expectedHash = crypto.createHash("sha256").update(expectedPassword).digest();

  return crypto.timingSafeEqual(inputHash, expectedHash);
}

/**
 * Cria um token de sessão assinado com HMAC-SHA256 contendo timestamp.
 */
export function createSessionToken(): string {
  const timestamp = Date.now().toString();
  const secret = getSessionSecret();
  if (!secret) {
    throw new Error("ADMIN_SESSION_SECRET não está configurado.");
  }
  const signature = crypto
    .createHmac("sha256", secret)
    .update(timestamp)
    .digest("hex");

  return `${timestamp}.${signature}`;
}

/**
 * Valida a assinatura e a validade temporal do token de sessão.
 */
export function verifySessionToken(token?: string | null): boolean {
  if (!token || typeof token !== "string") {
    return false;
  }

  const parts = token.split(".");
  if (parts.length !== 2) {
    return false;
  }

  const [timestampStr, providedSignature] = parts;
  const timestamp = parseInt(timestampStr, 10);

  if (Number.isNaN(timestamp)) {
    return false;
  }

  // Verifica se a sessão expirou
  const maxAgeMs = SESSION_MAX_AGE_SECONDS * 1000;
  if (Date.now() - timestamp > maxAgeMs || timestamp > Date.now() + 60000) {
    return false;
  }

  const secret = getSessionSecret();
  if (!secret) {
    return false;
  }
  const expectedSignature = crypto
    .createHmac("sha256", secret)
    .update(timestampStr)
    .digest("hex");

  const providedBuffer = Buffer.from(providedSignature);
  const expectedBuffer = Buffer.from(expectedSignature);

  if (providedBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(providedBuffer, expectedBuffer);
}

/**
 * Verifica se o pedido atual tem uma sessão válida de administrador.
 */
export async function isAuthenticatedAdmin(): Promise<boolean> {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifySessionToken(sessionToken);
}

/**
 * Opções padrão para o cookie de sessão.
 */
export const adminCookieOptions = {
  name: ADMIN_COOKIE_NAME,
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: SESSION_MAX_AGE_SECONDS,
};


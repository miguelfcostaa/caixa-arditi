/**
 * Limitação de tentativas de login falhadas, em memória (uma única instância
 * do contentor). Bloqueia por IP e tem um limite global como rede de
 * segurança contra ataques distribuídos.
 */

const WINDOW_MS = 15 * 60 * 1000; // 15 minutos
const MAX_FAILURES_PER_IP = 5;
const MAX_FAILURES_GLOBAL = 50;
const MAX_TRACKED_IPS = 10_000;

interface FailureRecord {
  count: number;
  windowStart: number;
}

const failuresByIp = new Map<string, FailureRecord>();
let globalFailures: FailureRecord = { count: 0, windowStart: Date.now() };

function isExpired(record: FailureRecord, now: number): boolean {
  return now - record.windowStart > WINDOW_MS;
}

function pruneExpired(now: number) {
  for (const [ip, record] of failuresByIp) {
    if (isExpired(record, now)) {
      failuresByIp.delete(ip);
    }
  }
}

/**
 * Obtém o IP do cliente. Atrás do Traefik, X-Real-Ip é definido pelo proxy;
 * no X-Forwarded-For só o último valor é fiável (o que o proxy acrescentou).
 */
export function getClientIp(request: Request): string {
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) {
    return realIp;
  }

  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const parts = forwardedFor.split(",").map((part) => part.trim()).filter(Boolean);
    if (parts.length > 0) {
      return parts[parts.length - 1];
    }
  }

  return "unknown";
}

/**
 * Devolve o número de segundos até poder tentar de novo, ou 0 se for permitido.
 */
export function getLoginRetryAfter(ip: string): number {
  const now = Date.now();

  if (isExpired(globalFailures, now)) {
    globalFailures = { count: 0, windowStart: now };
  }
  if (globalFailures.count >= MAX_FAILURES_GLOBAL) {
    return Math.ceil((globalFailures.windowStart + WINDOW_MS - now) / 1000);
  }

  const record = failuresByIp.get(ip);
  if (!record) {
    return 0;
  }
  if (isExpired(record, now)) {
    failuresByIp.delete(ip);
    return 0;
  }
  if (record.count >= MAX_FAILURES_PER_IP) {
    return Math.ceil((record.windowStart + WINDOW_MS - now) / 1000);
  }

  return 0;
}

export function registerLoginFailure(ip: string) {
  const now = Date.now();

  if (isExpired(globalFailures, now)) {
    globalFailures = { count: 0, windowStart: now };
  }
  globalFailures.count += 1;

  if (failuresByIp.size >= MAX_TRACKED_IPS) {
    pruneExpired(now);
  }

  const record = failuresByIp.get(ip);
  if (!record || isExpired(record, now)) {
    failuresByIp.set(ip, { count: 1, windowStart: now });
  } else {
    record.count += 1;
  }
}

export function clearLoginFailures(ip: string) {
  failuresByIp.delete(ip);
}

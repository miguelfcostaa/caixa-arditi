import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  adminCookieOptions,
  createSessionToken,
  isAuthenticatedAdmin,
  isAdminConfigured,
  verifyAdminPassword,
} from "@/lib/adminAuth";
import {
  clearLoginFailures,
  getClientIp,
  getLoginRetryAfter,
  registerLoginFailure,
} from "@/lib/loginRateLimit";

export async function GET() {
  const isAuth = await isAuthenticatedAdmin();
  return NextResponse.json({ authenticated: isAuth });
}

export async function POST(request: Request) {
  if (!isAdminConfigured()) {
    console.error(
      "Login de administração bloqueado: ADMIN_PASSWORD (mín. 12 caracteres) e ADMIN_SESSION_SECRET (mín. 32 caracteres) têm de estar definidos.",
    );
    return NextResponse.json(
      { error: "O acesso de administração não está configurado no servidor." },
      { status: 503 },
    );
  }

  const ip = getClientIp(request);
  const retryAfter = getLoginRetryAfter(ip);
  if (retryAfter > 0) {
    return NextResponse.json(
      {
        error: `Demasiadas tentativas falhadas. Tente novamente dentro de ${Math.ceil(retryAfter / 60)} minuto(s).`,
      },
      { status: 429, headers: { "Retry-After": String(retryAfter) } },
    );
  }

  try {
    const body = await request.json();
    const { password } = body;

    if (!password || typeof password !== "string" || password.length > 256) {
      return NextResponse.json(
        { error: "A palavra-passe é obrigatória." },
        { status: 400 },
      );
    }

    const isValid = verifyAdminPassword(password);
    if (!isValid) {
      registerLoginFailure(ip);
      console.warn(`Tentativa de login de administração falhada (IP: ${ip}).`);
      return NextResponse.json(
        { error: "Palavra-passe incorreta." },
        { status: 401 },
      );
    }

    clearLoginFailures(ip);
    const token = createSessionToken();
    const cookieStore = await cookies();
    cookieStore.set(adminCookieOptions.name, token, adminCookieOptions);

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "Erro interno ao processar a autenticação." },
      { status: 500 },
    );
  }
}

export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.delete(adminCookieOptions.name);
  return NextResponse.json({ success: true });
}


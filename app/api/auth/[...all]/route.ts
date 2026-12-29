import { NextResponse } from "next/server";
import { checkBotId } from "botid/server";
import { auth } from "@/lib/auth/auth";
import { toNextJsHandler } from "better-auth/next-js";

const authHandlers = toNextJsHandler(auth);

const DISABLED_PASSWORD_AUTH_PATHS = new Set([
  "/api/auth/sign-up/email",
  "/api/auth/sign-in/email",
  "/api/auth/email-otp/reset-password",
  "/api/auth/email-otp/request-password-reset",
  "/api/auth/forget-password/email-otp",
]);

const BOT_PROTECTED_AUTH_PATHS = new Set([
  "/api/auth/email-otp/send-verification-otp",
  "/api/auth/sign-in/email-otp",
]);

export const { GET } = authHandlers;

export async function POST(req: Request) {
  const pathname = new URL(req.url).pathname.replace(/\/+$/, "");

  if (DISABLED_PASSWORD_AUTH_PATHS.has(pathname)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (BOT_PROTECTED_AUTH_PATHS.has(pathname)) {
    const verification = await checkBotId();
    if (verification.isBot) {
      return NextResponse.json(
        {
          message: "Access denied. Automated traffic detected.",
          code: "BOT_DETECTED",
        },
        { status: 403 },
      );
    }
  }

  return authHandlers.POST(req);
}


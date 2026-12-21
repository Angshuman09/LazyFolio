import { initBotId } from "botid/client/core";

/**
 * Vercel BotID client initialization (Next.js 15.3+ instrumentation-client).
 *
 * Silently attaches proof-of-humanity challenge headers to sensitive POST
 * endpoints so server-side handlers can reject automated traffic with
 * `checkBotId()`.
 */
initBotId({
  protect: [
    { path: "/api/auth/sign-up/email", method: "POST" },
    { path: "/api/auth/sign-in/email", method: "POST" },
    { path: "/api/auth/email-otp/send-verification-otp", method: "POST" },
    { path: "/api/auth/sign-in/email-otp", method: "POST" },
    { path: "/api/auth/email-otp/reset-password", method: "POST" },
    { path: "/api/subscription/checkout", method: "POST" },
  ],
});

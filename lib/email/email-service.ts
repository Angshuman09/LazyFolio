import { Resend } from "resend";
import nodemailer from "nodemailer";
import { getMainSiteUrl } from "@/lib/utils/public-url";

export interface SendOtpEmailParams {
  to: string;
  otp: string;
  type: "sign-in" | "email-verification" | "forget-password" | "change-email";
}

// In-memory store for development OTP lookup across Next.js workers/routes
const globalForDevOtp = globalThis as unknown as {
  devOtpStore?: Map<string, { otp: string; expiresAt: number; type: string }>;
  resendClient?: Resend | null;
  resendApiKey?: string;
};

export const devOtpStore =
  globalForDevOtp.devOtpStore ||
  new Map<string, { otp: string; expiresAt: number; type: string }>();

if (process.env.NODE_ENV !== "production") {
  globalForDevOtp.devOtpStore = devOtpStore;
}

const DEFAULT_RESEND_FROM = "Lazyfolio <noreply@lazyfolio.me>";

function isConfiguredSecret(value?: string): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  return (
    trimmed !== "" &&
    trimmed !== "mock" &&
    !trimmed.startsWith("your-") &&
    !trimmed.startsWith("re_your")
  );
}

function getResendConfig(): {
  client: Resend;
  from: string;
  replyTo?: string;
} | null {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!isConfiguredSecret(apiKey)) {
    return null;
  }

  // Reuse the client across invocations unless the key changed.
  if (!globalForDevOtp.resendClient || globalForDevOtp.resendApiKey !== apiKey) {
    globalForDevOtp.resendClient = new Resend(apiKey);
    globalForDevOtp.resendApiKey = apiKey;
  }

  const from = process.env.EMAIL_FROM?.trim() || DEFAULT_RESEND_FROM;
  const replyTo = process.env.EMAIL_REPLY_TO?.trim() || undefined;

  return { client: globalForDevOtp.resendClient, from, replyTo };
}

interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
}

function getSmtpConfig(): SmtpConfig | null {
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = (process.env.SMTP_PASSWORD || process.env.SMTP_PASS)?.trim();

  if (!host || !user || !pass) {
    return null;
  }

  const port = Number(process.env.SMTP_PORT?.trim()) || 587;
  const secure =
    process.env.SMTP_SECURE?.trim() === "true" || port === 465;
  const from = process.env.EMAIL_FROM?.trim() || `"Lazyfolio" <${user}>`;

  return { host, port, secure, user, pass, from };
}

export async function sendOtpEmail({ to, otp, type }: SendOtpEmailParams) {
  const normalizedEmail = to.trim().toLowerCase();
  const isDev =
    process.env.NODE_ENV !== "production" ||
    process.env.NEXT_PUBLIC_ENABLE_DEV_LOGIN === "true";

  // Save to devOtpStore for dev helper/inspection
  if (isDev) {
    devOtpStore.set(normalizedEmail, {
      otp,
      expiresAt: Date.now() + 5 * 60 * 1000,
      type,
    });
  }

  const subjectMap: Record<SendOtpEmailParams["type"], string> = {
    "forget-password": "Reset your Lazyfolio password",
    "sign-in": "Your Lazyfolio sign-in code",
    "email-verification": "Verify your Lazyfolio email address",
    "change-email": "Confirm your Lazyfolio email change",
  };

  const titleMap: Record<SendOtpEmailParams["type"], string> = {
    "forget-password": "Reset Your Password",
    "sign-in": "Your Sign-In Code",
    "email-verification": "Verify Your Email Address",
    "change-email": "Confirm Email Change",
  };

  const actionTextMap: Record<SendOtpEmailParams["type"], string> = {
    "forget-password":
      "We received a request to reset your Lazyfolio password. Enter this verification code to proceed:",
    "sign-in":
      "Enter this one-time code to complete your sign-in to Lazyfolio:",
    "email-verification":
      "Enter this code to verify your email address for your Lazyfolio account:",
    "change-email":
      "Enter this code to confirm your new email address for Lazyfolio:",
  };

  const subject = subjectMap[type] || `Your Lazyfolio Verification Code: ${otp}`;
  const title = titleMap[type] || "Verification Code";
  const actionText =
    actionTextMap[type] || "Use this code to complete your verification:";

  // Prominently log in console for development & debugging
  if (isDev) {
    console.log(`
┌────────────────────────────────────────────────────────────┐
│  🔐 LAZYFOLIO OTP VERIFICATION CODE                        │
│  To:      ${normalizedEmail.padEnd(46)}│
│  Type:    ${type.padEnd(46)}│
│  Code:    ${otp.padEnd(46)}│
│  Expires: 5 minutes                                        │
└────────────────────────────────────────────────────────────┘
  `);

    // Never dispatch external emails for the local demo account in dev
    if (normalizedEmail === "demo@lazyfolio.dev") {
      return;
    }
  }

  const logoUrl = `${getMainSiteUrl()}/lflogo.webp`;

  // Best-effort inline copy handler. Most major email clients (Gmail,
  // Outlook) strip JavaScript, so this degrades to a static button there.
  const copyOtpHandler =
    `var b=this,c='${otp}',ok=function(){b.textContent='Copied!';setTimeout(function(){b.textContent='Copy code'},2000)},fb=function(){var a=document.createElement('textarea');a.value=c;a.style.position='fixed';a.style.opacity='0';document.body.appendChild(a);a.select();try{document.execCommand('copy');ok()}catch(e){}document.body.removeChild(a)};if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(c).then(ok).catch(fb)}else{fb()}`;

  const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #F7F4EE; margin: 0; padding: 48px 20px; color: #1C1B19;">
  <div style="max-width: 480px; margin: 0 auto; background-color: #FFFCF6; border-radius: 20px; padding: 40px 32px; border: 1px solid #E5DACB; box-shadow: 0 4px 24px rgba(0,0,0,0.04);">
    <div style="text-align: center; margin-bottom: 28px;">
      <img src="${logoUrl}" width="44" height="44" alt="Lazyfolio" style="display: block; width: 44px; height: 44px; border-radius: 12px; margin: 0 auto 12px auto; border: 0;">
      <h1 style="color: #1C1B19; font-size: 24px; font-weight: 700; margin: 8px 0; letter-spacing: -0.02em;">${title}</h1>
      <p style="color: #6B645B; font-size: 14px; margin: 0; line-height: 1.6;">${actionText}</p>
    </div>
    
    <div style="background-color: #F7F4EE; border: 1px solid #E5DACB; border-radius: 14px; padding: 22px; text-align: center; margin: 28px 0;">
      <div style="font-size: 36px; font-weight: 800; letter-spacing: 0.35em; color: #B5542E; padding-left: 0.35em; font-family: ui-monospace, Menlo, Monaco, Consolas, monospace;">
        ${otp}
      </div>
      <button type="button" onclick="${copyOtpHandler}" style="display: inline-block; margin-top: 18px; padding: 8px 22px; background-color: #FFFCF6; border: 1px solid #E5DACB; border-radius: 999px; font-size: 13px; font-weight: 600; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #B5542E; cursor: pointer;">
        Copy code
      </button>
    </div>

    <p style="color: #82786E; font-size: 13px; line-height: 1.6; text-align: center; margin: 20px 0 0 0;">
      This code expires in <strong>5 minutes</strong>. If you did not make this request, you can safely ignore this email.
    </p>

    <div style="margin-top: 36px; padding-top: 24px; border-top: 1px solid #E5DACB; text-align: center;">
      <p style="color: #8F8479; font-size: 12px; margin: 0;">
        Lazyfolio &bull; Make the internet know you exist.
      </p>
    </div>
  </div>
</body>
</html>
  `;

  const textContent = `${title}\n\n${actionText}\n\n${otp}\n\nThis code expires in 5 minutes. If you did not make this request, you can safely ignore this email.\n\nLazyfolio`;

  // 1. Primary provider: Resend
  const resendConfig = getResendConfig();
  if (resendConfig) {
    try {
      const { data, error } = await resendConfig.client.emails.send({
        from: resendConfig.from,
        to: [normalizedEmail],
        subject,
        text: textContent,
        html: htmlContent,
        ...(resendConfig.replyTo ? { replyTo: resendConfig.replyTo } : {}),
      });

      if (error) {
        console.error("[Resend Error]:", error);
        if (!isDev) {
          throw new Error("Failed to send verification email.");
        }
        return;
      }

      console.log(
        `[Resend Success] Email sent to ${normalizedEmail}${data?.id ? ` (id: ${data.id})` : ""}`
      );
      return;
    } catch (err) {
      console.error("[Resend Error]:", err);
      if (!isDev) {
        throw new Error("Failed to send verification email.");
      }
      return;
    }
  }

  // 2. Legacy fallback: SMTP (if RESEND_API_KEY is not configured)
  const smtp = getSmtpConfig();

  if (!smtp) {
    const message =
      "[Email Error]: No email provider configured (set RESEND_API_KEY and EMAIL_FROM, or SMTP credentials).";
    console.error(message);
    if (!isDev) {
      throw new Error("Email delivery service is not configured.");
    }
    return;
  }

  try {
    const transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.secure,
      auth: {
        user: smtp.user,
        pass: smtp.pass,
      },
    });

    await transporter.sendMail({
      from: smtp.from,
      to: normalizedEmail,
      subject,
      text: textContent,
      html: htmlContent,
    });

    console.log(`[SMTP Success] Email sent to ${normalizedEmail}`);
  } catch (err) {
    console.error("[SMTP Error]:", err);
    if (!isDev) {
      throw new Error("Failed to send verification email.");
    }
  }
}

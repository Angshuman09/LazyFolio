"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { notify } from "@/lib/toast";
import {
  Loader2,
  ArrowLeft,
  Moon,
  Sun,
  KeyRound,
  Sparkles,
} from "lucide-react";
import { authClient } from "@/lib/auth/auth-client";
import { useThemeStore } from "@/lib/utils/theme-store";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";

type AuthStep = "email" | "otp";

function GoogleIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
      />
    </svg>
  );
}

function GitHubIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
      />
    </svg>
  );
}

export default function AuthPage() {
  const router = useRouter();
  const { data: session, isPending: sessionLoading } = authClient.useSession();
  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);
  const setTheme = useThemeStore((s) => s.setTheme);
  const isDark = theme === "dark";

  const [step, setStep] = useState<AuthStep>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState<string | null>(null);
  const [otpSuccess, setOtpSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState<"google" | "github" | null>(null);
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(0);

  const otpInputRef = useRef<HTMLInputElement>(null);

  const isDevMode =
    process.env.NODE_ENV === "development" ||
    process.env.NEXT_PUBLIC_ENABLE_DEV_LOGIN === "true";

  // Sync theme
  useEffect(() => {
    if (typeof document === "undefined") return;
    setTheme(
      document.documentElement.classList.contains("dark") ? "dark" : "light"
    );
  }, [setTheme]);

  // Already signed in? Skip auth screen — but hold while a request is in flight
  // or the OTP success sweep is playing (that path navigates itself when done).
  useEffect(() => {
    if (session && !sessionLoading && !loading && !otpSuccess) {
      router.replace("/dashboard");
    }
  }, [session, sessionLoading, loading, router, otpSuccess]);

  // Countdown timer for OTP resend
  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  // The OTP input is disabled while verifying (which drops focus), so put the
  // caret back once an error lands and the field is usable again.
  useEffect(() => {
    if (otpError && !loading) otpInputRef.current?.focus();
  }, [otpError, loading]);

  // Fetch Dev OTP helper if in dev mode
  const fetchDevOtp = async (targetEmail: string): Promise<string | null> => {
    if (!isDevMode) return null;
    try {
      const res = await fetch(
        `/api/auth/dev-otp?email=${encodeURIComponent(targetEmail.trim().toLowerCase())}`
      );
      if (res.ok) {
        const data = await res.json();
        if (data.otp) {
          return String(data.otp);
        }
      }
    } catch {
      // ignore
    }
    return null;
  };

  const checkDevOtp = async (targetEmail: string) => {
    const code = await fetchDevOtp(targetEmail);
    if (code) {
      setDevOtpHint(code);
    }
  };

  // Google Login
  const handleGoogleLogin = async () => {
    try {
      setSocialLoading("google");
      await authClient.signIn.social({
        provider: "google",
        callbackURL: "/dashboard",
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Google sign-in failed";
      notify.auth.error(msg);
      setSocialLoading(null);
    }
  };

  // GitHub Login
  const handleGitHubLogin = async () => {
    try {
      setSocialLoading("github");
      await authClient.signIn.social({
        provider: "github",
        callbackURL: "/dashboard",
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "GitHub sign-in failed";
      notify.auth.error(msg);
      setSocialLoading(null);
    }
  };

  // Quick 1-Click Dev Demo Login (uses real Email OTP flow)
  const handleDevDemoLogin = async () => {
    try {
      setLoading(true);
      const demoEmail = "demo@lazyfolio.dev";

      const sendRes = await authClient.emailOtp.sendVerificationOtp({
        email: demoEmail,
        type: "sign-in",
      });

      if (sendRes?.error) {
        notify.auth.error(sendRes.error.message || "Couldn't send demo sign-in code.");
        setLoading(false);
        return;
      }

      const code = await fetchDevOtp(demoEmail);
      if (!code) {
        notify.auth.error("Couldn't retrieve dev OTP for demo login.");
        setLoading(false);
        return;
      }

      const signInRes = await authClient.signIn.emailOtp({
        email: demoEmail,
        otp: code,
        name: "Demo Contributor",
      });

      if (signInRes?.error) {
        notify.auth.error(signInRes.error.message || "Couldn't sign in as demo.");
        setLoading(false);
        return;
      }

      notify.auth.success("Signed in as Demo Contributor.");
      router.replace("/dashboard");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Dev login failed";
      notify.auth.error(msg);
      setLoading(false);
    }
  };

  // Form submit dispatcher
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      notify.auth.error("Enter your email address.");
      return;
    }

    // Step 1: Send 6-digit OTP
    if (step === "email") {
      try {
        setLoading(true);
        const res = await authClient.emailOtp.sendVerificationOtp({
          email: cleanEmail,
          type: "sign-in",
        });

        if (res?.error) {
          notify.auth.error(res.error.message || "Couldn't send code. Try again.");
          setLoading(false);
          return;
        }

        notify.auth.success("Code sent. Check your inbox.");
        setOtp("");
        setOtpError(null);
        setOtpSuccess(false);
        setDevOtpHint(null);
        setCountdown(60);
        setStep("otp");
        setLoading(false);

        setTimeout(() => checkDevOtp(cleanEmail), 400);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Failed to send code";
        notify.auth.error(msg);
        setLoading(false);
      }
      return;
    }

    // Step 2: Verify OTP & sign in (or auto-create account)
    const cleanOtp = otp.trim();
    if (cleanOtp.length !== 6) {
      setOtpError("Enter the 6-digit code.");
      return;
    }

    // Clear first so a repeated failure re-triggers the shake
    setOtpError(null);

    try {
      setLoading(true);
      const res = await authClient.signIn.emailOtp({
        email: cleanEmail,
        otp: cleanOtp,
        name: cleanEmail.split("@")[0],
      });

      if (res?.error) {
        setOtpError(res.error.message || "Invalid or expired code.");
        setLoading(false);
        return;
      }

      // Let the success sweep play before navigating away
      setOtpSuccess(true);
      notify.auth.success("Signed in.");
      setTimeout(() => router.replace("/dashboard"), 900);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Verification failed";
      notify.auth.error(msg);
      setLoading(false);
    }
  };

  // Resend OTP handler
  const handleResendOtp = async () => {
    if (countdown > 0 || loading) return;
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      notify.auth.error("Email address missing.");
      return;
    }

    try {
      setLoading(true);
      const res = await authClient.emailOtp.sendVerificationOtp({
        email: cleanEmail,
        type: "sign-in",
      });

      if (res?.error) {
        notify.auth.error(res.error.message || "Couldn't resend code. Try again.");
        setLoading(false);
        return;
      }

      notify.auth.success("New code sent. Check your inbox.");
      setOtp("");
      setOtpError(null);
      setOtpSuccess(false);
      setDevOtpHint(null);
      setCountdown(60);
      setLoading(false);
      setTimeout(() => checkDevOtp(cleanEmail), 400);
      otpInputRef.current?.focus();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to resend code";
      notify.auth.error(msg);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh w-full bg-(--lf-bg) text-(--lf-ink) flex flex-col justify-between px-5 py-5 sm:px-8 sm:py-8 transition-colors duration-300">
      {/* Top Header matching Lazyfolio layout */}
      <header className="w-full max-w-6xl mx-auto flex items-center justify-between">
        <Link
          href="/"
          className="font-serif-display text-xl sm:text-2xl font-medium tracking-tight text-(--lf-ink) hover:opacity-75 transition-opacity"
        >
          Lazyfolio
        </Link>

        <div className="flex items-center gap-2">
          {/* Theme Switcher Button */}
          <button
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-(--lf-border) bg-(--lf-surface) text-(--lf-muted) cursor-pointer hover:text-(--lf-ink) hover:border-(--lf-muted) transition-all"
          >
            {isDark ? <Sun size={14} /> : <Moon size={14} />}
          </button>

          {/* Back to Home Button */}
          <Button
            asChild
            variant="ghost"
            aria-label="Back to home"
            className="text-(--lf-muted) hover:text-(--lf-ink) hover:bg-(--lf-surface) text-xs font-normal h-9 w-9 sm:w-auto p-0 sm:px-3 rounded-full cursor-pointer transition-colors"
          >
            <Link href="/">
              <ArrowLeft className="h-3.5 w-3.5 sm:mr-1.5" />
              <span className="hidden sm:inline">Back to home</span>
            </Link>
          </Button>
        </div>
      </header>

      {/* Main Centered Column matching Lazyfolio style */}
      <main className="flex-1 flex flex-col items-center justify-center pb-8 sm:pb-12 my-auto">
        <div className="w-full max-w-85 flex flex-col items-center">
          {/* Iconic Lazyfolio Logo Tile */}
          <Link
            href="/"
            className="group inline-flex mb-6"
            title="Lazyfolio Home"
          >
            <div className="w-12 h-12 rounded-[14px] dark:bg-transparent bg-black flex items-center justify-center">
              <Image
                src="/lflogo-removebg.png"
                alt="Lazyfolio Logo"
                width={28}
                height={28}
                className="object-contain"
                priority
              />
            </div>
          </Link>

          {/* Editorial Heading & Subtitle */}
          {step === "email" ? (
            <p className="mb-7 text-[0.85rem] text-(--lf-muted) font-light leading-relaxed text-center">
              Enter your email to sign in or create your portfolio.
            </p>
          ) : (
            <>
              <h1 className="font-serif-display text-[2.1rem] sm:text-[2.4rem] font-normal tracking-tight text-(--lf-ink) leading-[1.1] text-center text-balance">
                Check your <br />
                <span className="italic text-(--lf-accent-text)">inbox.</span>
              </h1>
              <p className="mt-2.5 mb-7 text-[0.85rem] text-(--lf-muted) font-light leading-relaxed text-center">
                Enter the 6-digit code sent to{" "}
                <strong className="font-normal text-(--lf-ink)">{email}</strong>
              </p>
            </>
          )}

          {/* Dev OTP Helper Banner */}
          {devOtpHint && step === "otp" && (
            <div className="w-full mb-4 px-3 py-2 rounded-xl bg-(--lf-surface) border border-(--lf-border) flex items-center justify-between text-xs text-(--lf-ink) shadow-xs animate-in fade-in">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-(--lf-accent-text)" />
                Dev OTP:{" "}
                <strong className="font-mono font-bold tracking-wider text-(--lf-accent-text)">
                  {devOtpHint}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  setOtp(devOtpHint);
                  notify.auth.info("Dev OTP filled.");
                }}
                className="text-[11px] font-semibold text-(--lf-accent-text) hover:underline cursor-pointer"
              >
                Auto-fill
              </button>
            </div>
          )}

          {/* Authentication Form */}
          <form onSubmit={handleSubmit} className="w-full flex flex-col gap-3">
            {step === "email" ? (
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="auth-email"
                  className="text-xs font-normal text-(--lf-muted)"
                >
                  Email address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                  required
                  className="h-11 w-full rounded-full bg-(--lf-surface) border border-(--lf-border) px-4 text-sm text-(--lf-ink) placeholder:text-(--lf-sub) focus:outline-none focus:border-(--lf-accent) focus:ring-2 focus:ring-(--lf-accent-soft) transition-all"
                />
              </div>
            ) : (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="auth-otp"
                    className="text-xs font-normal text-(--lf-muted)"
                  >
                    6-digit verification code
                  </label>
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    disabled={countdown > 0 || loading}
                    className="text-xs font-medium text-(--lf-accent-text) hover:underline disabled:opacity-50 disabled:no-underline cursor-pointer"
                  >
                    {countdown > 0 ? `Resend in ${countdown}s` : "Resend code"}
                  </button>
                </div>
                <InputOTP
                  id="auth-otp"
                  ref={otpInputRef}
                  value={otp}
                  onChange={(next) => {
                    setOtp(next);
                    setOtpError(null);
                  }}
                  maxLength={6}
                  disabled={loading && !otpSuccess}
                  autoFocus
                  aria-invalid={otpError ? true : undefined}
                  error={otpError}
                  success={otpSuccess}
                  containerClassName="w-full justify-center"
                >
                  <InputOTPGroup className="gap-2.5">
                    {Array.from({ length: 6 }, (_, index) => (
                      <InputOTPSlot key={index} index={index} className="w-12 max-sm:min-h-0" />
                    ))}
                  </InputOTPGroup>
                </InputOTP>
              </div>
            )}

            {/* Primary Action Button */}
            <button
              type="submit"
              disabled={loading || !!socialLoading}
              className="mt-1 h-11 w-full rounded-full bg-(--lf-accent) hover:bg-(--lf-accent-hover) active:scale-[0.99] text-white font-medium text-sm transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer shadow-xs disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {otpSuccess ? (
                "Signed in..."
              ) : loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                  <span>{step === "email" ? "Sending code..." : "Verifying..."}</span>
                </>
              ) : step === "email" ? (
                "Continue"
              ) : (
                "Verify & continue"
              )}
            </button>

            {step === "email" ? (
              <>
                {/* Divider */}
                <div className="relative flex items-center justify-center my-1">
                  <div className="border-t border-(--lf-border) w-full" />
                  <span className="bg-(--lf-bg) px-3 text-[11px] text-(--lf-muted) uppercase tracking-wider font-light">
                    or
                  </span>
                  <div className="border-t border-(--lf-border) w-full" />
                </div>

                {/* Social Logins (Google & GitHub) */}
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={handleGoogleLogin}
                    disabled={loading || !!socialLoading}
                    className="h-11 w-full rounded-full bg-(--lf-surface) border border-(--lf-border) hover:bg-(--lf-bg) text-(--lf-ink) font-medium text-sm transition-all duration-150 flex items-center justify-center gap-2.5 cursor-pointer shadow-xs disabled:opacity-60"
                  >
                    {socialLoading === "google" ? (
                      <Loader2 className="w-4 h-4 animate-spin text-current" />
                    ) : (
                      <GoogleIcon className="w-4 h-4" />
                    )}
                    <span>Continue with Google</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleGitHubLogin}
                    disabled={loading || !!socialLoading}
                    className="h-11 w-full rounded-full bg-(--lf-surface) border border-(--lf-border) hover:bg-(--lf-bg) text-(--lf-ink) font-medium text-sm transition-all duration-150 flex items-center justify-center gap-2.5 cursor-pointer shadow-xs disabled:opacity-60"
                  >
                    {socialLoading === "github" ? (
                      <Loader2 className="w-4 h-4 animate-spin text-current" />
                    ) : (
                      <GitHubIcon className="w-4 h-4" />
                    )}
                    <span>Continue with GitHub</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="text-center mt-1">
                <button
                  type="button"
                  onClick={() => {
                    setStep("email");
                    setOtp("");
                    setOtpError(null);
                    setOtpSuccess(false);
                    setDevOtpHint(null);
                    setCountdown(0);
                  }}
                  className="text-xs text-(--lf-muted) hover:text-(--lf-ink) transition-colors cursor-pointer"
                >
                  ← Use a different email
                </button>
              </div>
            )}
          </form>

          {step === "email" && (
            <p className="mt-5 text-center text-xs text-(--lf-muted)">
              We&apos;ll email you a 6-digit one-time code. No password needed.
            </p>
          )}

          {/* Quick Dev Demo Login (Development Only) */}
          {isDevMode && (
            <div className="mt-5 pt-4 border-t border-(--lf-border) w-full flex items-center justify-center">
              <button
                type="button"
                onClick={handleDevDemoLogin}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-(--lf-surface) border border-(--lf-border) text-(--lf-muted) hover:text-(--lf-ink) text-[11px] font-medium transition-colors cursor-pointer shadow-xs"
              >
                <KeyRound className="w-3 h-3 text-(--lf-accent-text)" />
                <span>1-Click Dev Login (Demo User)</span>
              </button>
            </div>
          )}
        </div>
      </main>

      {/* Terms & Privacy Footer matching Lazyfolio Pages */}
      <footer className="w-full max-w-85 mx-auto pb-[max(0.25rem,env(safe-area-inset-bottom))]">
        <p className="text-[0.72rem] text-center text-(--lf-muted) leading-relaxed">
          By continuing, you agree to our{" "}
          <Link
            href="/terms"
            className="text-(--lf-ink) underline underline-offset-2 hover:opacity-80 transition-opacity"
          >
            Terms
          </Link>{" "}
          and{" "}
          <Link
            href="/privacy"
            className="text-(--lf-ink) underline underline-offset-2 hover:opacity-80 transition-opacity"
          >
            Privacy Policy
          </Link>
          .
        </p>
      </footer>
    </div>
  );
}

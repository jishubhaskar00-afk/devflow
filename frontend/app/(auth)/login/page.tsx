"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Github,
  Info,
  Loader2,
  Lock,
  Mail,
} from "lucide-react";
import { ApiError, apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { sanitizeNextPath } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { status, login } = useAuth();

  const nextPath = sanitizeNextPath(searchParams.get("next"));
  const verifiedNotice = searchParams.get("verified") === "1";
  const resetNotice = searchParams.get("reset") === "1";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);

  const [touched, setTouched] = useState<{ email: boolean; password: boolean }>({
    email: false,
    password: false,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [githubLoading, setGithubLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [githubNotice, setGithubNotice] = useState<string | null>(null);

  useEffect(() => {
    if (status === "authenticated") {
      router.replace(nextPath);
    }
  }, [status, router, nextPath]);

  const emailError =
    touched.email && !email.trim()
      ? "Email address is required."
      : touched.email && !EMAIL_REGEX.test(email.trim())
        ? "Enter a valid email address."
        : null;

  const passwordError =
    touched.password && !password
      ? "Password is required."
      : null;

  const handleCapsLockCheck = (e: React.KeyboardEvent<HTMLInputElement>) => {
    setCapsLockOn(e.getModifierState("CapsLock"));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;

    setTouched({ email: true, password: true });
    setServerError(null);
    setGithubNotice(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail) || !password) {
      return;
    }

    setIsSubmitting(true);
    try {
      await login({
        email: trimmedEmail,
        password,
        remember_me: rememberMe,
      });
      router.replace(nextPath);
    } catch (err) {
      if (err instanceof ApiError) {
        setServerError(err.message);
      } else {
        setServerError("An unexpected error occurred while signing in. Please try again.");
      }
      setIsSubmitting(false);
    }
  };

  const handleGitHubSignIn = async () => {
    if (githubLoading || isSubmitting) return;
    setGithubLoading(true);
    setServerError(null);
    setGithubNotice(null);
    try {
      const res = await apiRequest<{
        configured: boolean;
        authorize_url: string | null;
        message?: string | null;
      }>("/auth/github/login", { skipAuth: true });

      if (res.configured && res.authorize_url) {
        window.location.assign(res.authorize_url);
        return;
      }
      setGithubNotice(
        res.message ||
          "GitHub OAuth is not configured yet. Set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET in your backend .env."
      );
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : "Failed to initialize GitHub sign-in.");
    } finally {
      setGithubLoading(false);
    }
  };

  if (status === "loading" || status === "authenticated") {
    return (
      <Card className="border-border/80 shadow-lg">
        <CardContent className="py-14 flex flex-col items-center justify-center gap-3 text-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
          <p className="text-sm text-muted">
            {status === "authenticated" ? "Redirecting to your workspace..." : "Checking active session..."}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border/80 shadow-xl">
      <CardHeader className="space-y-2 pb-5">
        <CardTitle className="text-2xl font-bold tracking-tight">Sign in to DevFlow</CardTitle>
        <CardDescription>
          Enter your credentials to access your developer workspace.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        {verifiedNotice && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-success/30 bg-success/10 px-3.5 py-2.5 text-xs text-emerald-700 dark:text-emerald-300"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            <span>Your email has been verified. You can sign in now.</span>
          </div>
        )}

        {resetNotice && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-success/30 bg-success/10 px-3.5 py-2.5 text-xs text-emerald-700 dark:text-emerald-300"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            <span>Password updated successfully. Sign in with your new password.</span>
          </div>
        )}

        {serverError && (
          <div
            role="alert"
            aria-live="assertive"
            className="flex items-start gap-2.5 rounded-xl border border-error/40 bg-error/10 px-3.5 py-3 text-xs text-red-700 dark:text-red-300"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{serverError}</span>
          </div>
        )}

        {githubNotice && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-primary/30 bg-primary/10 px-3.5 py-3 text-xs text-indigo-700 dark:text-indigo-200"
          >
            <Info className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{githubNotice}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="login-email" className="block text-xs font-medium text-foreground">
              Email address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
              <Input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                inputMode="email"
                placeholder="you@company.com"
                value={email}
                hasError={Boolean(emailError)}
                aria-invalid={Boolean(emailError)}
                aria-describedby={emailError ? "login-email-error" : undefined}
                disabled={isSubmitting}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (serverError) setServerError(null);
                }}
                onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
                className="pl-9"
              />
            </div>
            {emailError && (
              <p id="login-email-error" className="text-xs text-error">
                {emailError}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="login-password" className="block text-xs font-medium text-foreground">
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 rounded"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
              <Input
                id="login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                hasError={Boolean(passwordError)}
                aria-invalid={Boolean(passwordError)}
                aria-describedby={passwordError ? "login-password-error" : undefined}
                disabled={isSubmitting}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (serverError) setServerError(null);
                }}
                onKeyUp={handleCapsLockCheck}
                onKeyDown={handleCapsLockCheck}
                onBlur={() => {
                  setCapsLockOn(false);
                  setTouched((prev) => ({ ...prev, password: true }));
                }}
                className="pl-9 pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {capsLockOn && (
              <p className="text-xs text-warning flex items-center gap-1.5">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>Caps Lock is on</span>
              </p>
            )}
            {passwordError && (
              <p id="login-password-error" className="text-xs text-error">
                {passwordError}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between pt-0.5">
            <label className="inline-flex items-center gap-2 text-xs text-muted cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                disabled={isSubmitting}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded border-border bg-background text-primary focus:ring-primary/50 accent-[#6366F1]"
              />
              <span>Keep me signed in for 30 days</span>
            </label>
          </div>

          <Button type="submit" size="lg" loading={isSubmitting} className="w-full">
            {isSubmitting ? "Signing in..." : "Sign in"}
          </Button>
        </form>

        <div className="relative py-1">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-border" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-card px-2.5 text-muted">Or continue with</span>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="lg"
          loading={githubLoading}
          disabled={isSubmitting}
          onClick={handleGitHubSignIn}
          className="w-full"
        >
          <Github className="h-4 w-4" />
          <span>Continue with GitHub</span>
        </Button>

        <p className="text-center text-xs text-muted pt-1">
          New to DevFlow?{" "}
          <Link href="/register" className="font-semibold text-primary hover:underline">
            Create an account
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <Card className="border-border/80 shadow-lg">
          <CardContent className="py-14 flex flex-col items-center justify-center gap-3 text-center">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            <p className="text-sm text-muted">Loading sign-in...</p>
          </CardContent>
        </Card>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}

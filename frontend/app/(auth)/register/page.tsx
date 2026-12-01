"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2, Lock, Mail, User, Building2 } from "lucide-react";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterPage() {
  const router = useRouter();
  const { status, register } = useAuth();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [workspaceName, setWorkspaceName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    if (status === "authenticated") {
      router.replace("/dashboard");
    }
  }, [status, router]);

  const hasMinLen = password.length >= 8;
  const hasLetterAndNumber = /[A-Za-z]/.test(password) && /\d/.test(password);

  const nameError =
    touched.fullName && fullName.trim().length < 2
      ? "Enter your full name (at least 2 characters)."
      : null;

  const emailError =
    touched.email && !EMAIL_REGEX.test(email.trim())
      ? "Enter a valid email address."
      : null;

  const passwordError =
    touched.password && (!hasMinLen || !hasLetterAndNumber)
      ? "Use at least 8 characters with at least one letter and one number."
      : null;

  const confirmError =
    touched.confirmPassword && confirmPassword !== password
      ? "Passwords do not match."
      : null;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;

    setTouched({ fullName: true, email: true, password: true, confirmPassword: true });
    setServerError(null);

    if (
      fullName.trim().length < 2 ||
      !EMAIL_REGEX.test(email.trim()) ||
      !hasMinLen ||
      !hasLetterAndNumber ||
      confirmPassword !== password
    ) {
      return;
    }

    setIsSubmitting(true);
    try {
      await register({
        full_name: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
        workspace_name: workspaceName.trim() || undefined,
      });
      router.replace("/dashboard");
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : "Could not create account.");
      setIsSubmitting(false);
    }
  };

  if (status === "loading" || status === "authenticated") {
    return (
      <Card className="border-border/80 shadow-lg">
        <CardContent className="py-14 flex flex-col items-center justify-center gap-3 text-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
          <p className="text-sm text-muted">Preparing your workspace...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border/80 shadow-xl">
      <CardHeader className="space-y-2 pb-5">
        <CardTitle className="text-2xl font-bold tracking-tight">Create your account</CardTitle>
        <CardDescription>
          Launch your personal or team DevFlow workspace in seconds.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        {serverError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-error/40 bg-error/10 px-3.5 py-3 text-xs text-red-700 dark:text-red-300"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="reg-name" className="block text-xs font-medium">
              Full name
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
              <Input
                id="reg-name"
                name="full_name"
                autoComplete="name"
                placeholder="Ada Lovelace"
                value={fullName}
                hasError={Boolean(nameError)}
                disabled={isSubmitting}
                onChange={(e) => setFullName(e.target.value)}
                onBlur={() => setTouched((p) => ({ ...p, fullName: true }))}
                className="pl-9"
              />
            </div>
            {nameError && <p className="text-xs text-error">{nameError}</p>}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-email" className="block text-xs font-medium">
              Work or personal email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
              <Input
                id="reg-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="ada@acme.dev"
                value={email}
                hasError={Boolean(emailError)}
                disabled={isSubmitting}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => setTouched((p) => ({ ...p, email: true }))}
                className="pl-9"
              />
            </div>
            {emailError && <p className="text-xs text-error">{emailError}</p>}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-workspace" className="block text-xs font-medium">
              Workspace name <span className="text-muted font-normal">(optional)</span>
            </label>
            <div className="relative">
              <Building2 className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
              <Input
                id="reg-workspace"
                name="workspace_name"
                placeholder="Acme Engineering"
                value={workspaceName}
                disabled={isSubmitting}
                onChange={(e) => setWorkspaceName(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-password" className="block text-xs font-medium">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
              <Input
                id="reg-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="At least 8 characters"
                value={password}
                hasError={Boolean(passwordError)}
                disabled={isSubmitting}
                onChange={(e) => setPassword(e.target.value)}
                onBlur={() => setTouched((p) => ({ ...p, password: true }))}
                className="pl-9 pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted hover:text-foreground"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <div className="flex flex-wrap gap-3 pt-1 text-[11px] text-muted">
              <span className={`inline-flex items-center gap-1 ${hasMinLen ? "text-success" : ""}`}>
                <CheckCircle2 className="h-3 w-3" /> 8+ characters
              </span>
              <span className={`inline-flex items-center gap-1 ${hasLetterAndNumber ? "text-success" : ""}`}>
                <CheckCircle2 className="h-3 w-3" /> Letters &amp; numbers
              </span>
            </div>
            {passwordError && <p className="text-xs text-error">{passwordError}</p>}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-confirm" className="block text-xs font-medium">
              Confirm password
            </label>
            <Input
              id="reg-confirm"
              name="confirm_password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Re-enter password"
              value={confirmPassword}
              hasError={Boolean(confirmError)}
              disabled={isSubmitting}
              onChange={(e) => setConfirmPassword(e.target.value)}
              onBlur={() => setTouched((p) => ({ ...p, confirmPassword: true }))}
            />
            {confirmError && <p className="text-xs text-error">{confirmError}</p>}
          </div>

          <Button type="submit" size="lg" loading={isSubmitting} className="w-full">
            {isSubmitting ? "Creating workspace..." : "Create account"}
          </Button>
        </form>

        <p className="text-center text-xs text-muted">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}

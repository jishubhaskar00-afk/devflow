"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Loader2 } from "lucide-react";
import { ApiError, apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { AuthTokenResponse } from "@/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function GitHubCallbackInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { completeOAuthSession } = useAuth();

  const code = searchParams.get("code") || "";
  const state = searchParams.get("state") || "";
  const oauthError = searchParams.get("error_description") || searchParams.get("error");

  const [error, setError] = useState<string | null>(
    oauthError || (!code || !state ? "Missing GitHub OAuth code or state parameter." : null)
  );

  useEffect(() => {
    if (oauthError || !code || !state) return;
    let active = true;
    apiRequest<AuthTokenResponse>("/auth/github/callback", {
      method: "POST",
      body: JSON.stringify({ code, state }),
      skipAuth: true,
    })
      .then((res) => {
        if (!active) return;
        completeOAuthSession(res);
        router.replace("/dashboard");
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof ApiError ? err.message : "GitHub authentication failed.");
      });
    return () => {
      active = false;
    };
  }, [code, state, oauthError, completeOAuthSession, router]);

  return (
    <div className="min-h-dvh flex items-center justify-center p-4 bg-background">
      <Card className="w-full max-w-md border-border/80 shadow-xl">
        <CardHeader>
          <CardTitle className="text-xl font-bold">GitHub Authentication</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {error ? (
            <>
              <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-error/40 bg-error/10 p-3 text-xs text-red-700 dark:text-red-300">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
              <Link href="/login" className="block">
                <Button className="w-full">Back to Sign in</Button>
              </Link>
            </>
          ) : (
            <div className="flex items-center gap-3 py-4 text-sm text-muted">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
              <span>Completing GitHub sign-in...</span>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function GitHubCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh flex items-center justify-center bg-background">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      }
    >
      <GitHubCallbackInner />
    </Suspense>
  );
}

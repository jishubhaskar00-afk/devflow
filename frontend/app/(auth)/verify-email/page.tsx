"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { ApiError, apiRequest } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

function VerifyEmailInner() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [state, setState] = useState<"loading" | "success" | "error">(token ? "loading" : "error");
  const [message, setMessage] = useState(
    token ? "Verifying your email address..." : "Missing verification token."
  );

  useEffect(() => {
    if (!token) return;
    let active = true;
    apiRequest<{ message: string }>("/auth/verify-email", {
      method: "POST",
      body: JSON.stringify({ token }),
      skipAuth: true,
    })
      .then((res) => {
        if (!active) return;
        setState("success");
        setMessage(res.message);
      })
      .catch((err) => {
        if (!active) return;
        setState("error");
        setMessage(err instanceof ApiError ? err.message : "Email verification failed.");
      });
    return () => {
      active = false;
    };
  }, [token]);

  return (
    <Card className="border-border/80 shadow-xl">
      <CardHeader>
        <CardTitle className="text-xl font-bold">Email Verification</CardTitle>
        <CardDescription>Confirming your DevFlow account email.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex items-center gap-3 text-sm">
          {state === "loading" && <Loader2 className="h-5 w-5 animate-spin text-primary shrink-0" />}
          {state === "success" && <CheckCircle2 className="h-5 w-5 text-success shrink-0" />}
          {state === "error" && <AlertCircle className="h-5 w-5 text-error shrink-0" />}
          <span>{message}</span>
        </div>

        <Link href={state === "success" ? "/login?verified=1" : "/login"} className="block">
          <Button className="w-full">Continue to Sign in</Button>
        </Link>
      </CardContent>
    </Card>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <Card>
          <CardContent className="py-12 flex justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </CardContent>
        </Card>
      }
    >
      <VerifyEmailInner />
    </Suspense>
  );
}

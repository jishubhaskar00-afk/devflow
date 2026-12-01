"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Workflow } from "lucide-react";
import { useAuth } from "@/lib/auth-context";

export default function HomePage() {
  const { status } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === "authenticated") {
      router.replace("/dashboard");
    } else if (status === "unauthenticated") {
      router.replace("/login");
    }
  }, [status, router]);

  return (
    <main className="min-h-dvh flex flex-col items-center justify-center gap-4 bg-background text-foreground">
      <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center shadow-glow">
        <Workflow className="h-6 w-6 text-white" />
      </div>
      <div className="flex items-center gap-2 text-sm text-muted">
        <Loader2 className="h-4 w-4 animate-spin text-primary" />
        <span>Loading DevFlow workspace...</span>
      </div>
    </main>
  );
}

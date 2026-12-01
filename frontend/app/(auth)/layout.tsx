"use client";

import React from "react";
import Link from "next/link";
import { CheckCircle2, GitBranch, Moon, ShieldCheck, Sparkles, Sun, Workflow } from "lucide-react";
import { useTheme } from "@/lib/theme-context";

const HIGHLIGHTS = [
  {
    icon: GitBranch,
    title: "Connected GitHub Workflows",
    desc: "Sync repositories, branches, pull requests, and CI runs in one place.",
  },
  {
    icon: Sparkles,
    title: "Human-in-the-Loop AI Reviews",
    desc: "Structured code quality findings and bug triage that respect developer control.",
  },
  {
    icon: ShieldCheck,
    title: "Workspace-Isolated RBAC",
    desc: "Role-based access control, audit logs, and encrypted integration tokens.",
  },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-dvh grid lg:grid-cols-12 bg-background text-foreground">
      {/* Left Brand Showcase (Desktop) */}
      <aside className="hidden lg:flex lg:col-span-5 xl:col-span-6 relative flex-col justify-between p-10 bg-[#0B1120] text-slate-100 border-r border-slate-800/80 devflow-grid-bg overflow-hidden">
        <div className="relative z-10 flex items-center gap-3">
          <Link href="/login" className="flex items-center gap-3 group">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center shadow-glow">
              <Workflow className="h-5 w-5 text-white" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-white">DevFlow</span>
              <span className="block text-xs text-slate-400">AI Developer Workspace</span>
            </div>
          </Link>
        </div>

        <div className="relative z-10 max-w-lg space-y-8 my-auto py-8">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Unified Engineering Control Plane</span>
            </div>
            <h1 className="text-3xl xl:text-4xl font-bold tracking-tight text-white leading-tight">
              Ship higher-quality software without context switching.
            </h1>
            <p className="text-sm xl:text-base text-slate-400 leading-relaxed">
              Manage projects, Kanban boards, bug reports, GitHub repositories, AI code reviews, and CI test reports inside a single secure workspace.
            </p>
          </div>

          <div className="space-y-4">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3.5 rounded-xl border border-slate-800/90 bg-[#111827]/80 p-4 backdrop-blur-sm"
                >
                  <div className="mt-0.5 rounded-lg bg-primary/15 p-2 text-primary">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-white">{item.title}</h2>
                    <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-slate-500">
          <span>DevFlow Platform</span>
          <span>PostgreSQL · FastAPI · Next.js</span>
        </div>
      </aside>

      {/* Right Form Panel */}
      <main className="lg:col-span-7 xl:col-span-6 flex flex-col min-h-dvh bg-background">
        <header className="flex items-center justify-between px-6 py-4 sm:px-10">
          <Link href="/login" className="flex items-center gap-2.5 lg:hidden">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
              <Workflow className="h-4 w-4 text-white" />
            </div>
            <span className="font-bold text-base tracking-tight">DevFlow</span>
          </Link>
          <div className="ml-auto">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted hover:text-foreground transition-colors"
            >
              {theme === "dark" ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-amber-400" />
                  <span>Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-indigo-500" />
                  <span>Dark</span>
                </>
              )}
            </button>
          </div>
        </header>

        <div className="flex-1 flex items-center justify-center px-4 py-6 sm:px-8">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </main>
    </div>
  );
}

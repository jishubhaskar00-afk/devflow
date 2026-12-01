"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertCircle,
  Bug,
  CheckCircle2,
  Code2,
  FlaskConical,
  FolderKanban,
  GitBranch,
  ListTodo,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ApiError, apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { DashboardOverview } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function DashboardOverviewPage() {
  const { activeWorkspace } = useAuth();
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<DashboardOverview>("/dashboard/overview");
      setData(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load dashboard overview.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeWorkspace?.id) {
      void loadOverview();
    }
  }, [activeWorkspace?.id]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <div className="h-7 w-48 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
            <div className="h-4 w-72 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-28 rounded-2xl border border-border bg-card animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card className="border-error/40">
        <CardContent className="py-10 flex flex-col items-center gap-4 text-center">
          <AlertCircle className="h-8 w-8 text-error" />
          <div className="space-y-1">
            <h2 className="font-semibold">Unable to load dashboard</h2>
            <p className="text-sm text-muted">{error || "Unknown error occurred."}</p>
          </div>
          <Button onClick={loadOverview} variant="outline">
            <RefreshCw className="h-4 w-4" />
            <span>Retry</span>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const statCards = [
    {
      label: "Total Projects",
      value: data.stats.total_projects,
      icon: FolderKanban,
      accent: "text-primary bg-primary/15",
      href: "/projects",
    },
    {
      label: "Connected Repositories",
      value: data.stats.connected_repositories,
      icon: GitBranch,
      accent: "text-secondary bg-secondary/15",
      href: "/repositories",
    },
    {
      label: "Open Bugs",
      value: data.stats.open_bugs,
      icon: Bug,
      accent: "text-error bg-error/15",
      href: "/bugs",
    },
    {
      label: "Completed Tasks",
      value: data.stats.completed_tasks,
      icon: ListTodo,
      accent: "text-success bg-success/15",
      href: "/tasks",
    },
    {
      label: "Pending Code Reviews",
      value: data.stats.pending_code_reviews,
      icon: Code2,
      accent: "text-warning bg-warning/15",
      href: "/code-review",
    },
    {
      label: "Test Success Rate",
      value: data.stats.test_success_rate !== null ? `${data.stats.test_success_rate}%` : "No runs yet",
      icon: FlaskConical,
      accent: "text-emerald-400 bg-emerald-500/15",
      href: "/testing",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight">{data.workspace_name}</h1>
            <Badge variant="primary" className="capitalize">
              {data.role}
            </Badge>
          </div>
          <p className="text-sm text-muted mt-1">
            Live workspace metrics backed by your PostgreSQL database.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={loadOverview}>
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Refresh</span>
        </Button>
      </div>

      {/* Integration Status Banner */}
      <Card>
        <CardContent className="py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm font-medium">
            <ShieldCheck className="h-4 w-4 text-primary" />
            <span>Environment &amp; Integration Status</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={data.integrations_status.github_oauth ? "success" : "warning"}>
              GitHub OAuth: {data.integrations_status.github_oauth ? "Configured" : "Setup Needed"}
            </Badge>
            <Badge variant={data.integrations_status.ai_provider ? "success" : "warning"}>
              AI Engine: {data.integrations_status.ai_provider ? "Configured" : "Setup Needed"}
            </Badge>
            <Badge variant={data.integrations_status.smtp_email ? "success" : "default"}>
              SMTP Email: {data.integrations_status.smtp_email ? "Configured" : "Dev Log Mode"}
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Statistics Cards */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Workspace Statistics">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link key={card.label} href={card.href} className="group">
              <Card className="h-full transition-colors group-hover:border-primary/50">
                <CardContent className="p-5 flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-muted">{card.label}</p>
                    <p className="text-2xl font-bold tracking-tight">{card.value}</p>
                  </div>
                  <div className={`h-11 w-11 rounded-xl flex items-center justify-center ${card.accent}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </section>

      {/* Charts + Activity */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Testing Performance</CardTitle>
            <CardDescription>Passed vs failed automated test runs recorded in this workspace.</CardDescription>
          </CardHeader>
          <CardContent>
            {data.test_trend.length === 0 ? (
              <div className="h-64 rounded-xl border border-dashed border-border flex flex-col items-center justify-center text-center p-6 gap-2">
                <FlaskConical className="h-8 w-8 text-muted" />
                <p className="text-sm font-medium">No test runs recorded yet</p>
                <p className="text-xs text-muted max-w-sm">
                  Connect a GitHub repository and enable GitHub Actions webhooks in Phase 3 &amp; 6 to display real CI test trends here.
                </p>
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.test_trend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                    <XAxis dataKey="label" stroke="#94a3b8" fontSize={12} />
                    <YAxis stroke="#94a3b8" fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="passed" fill="#22C55E" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="failed" fill="#EF4444" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-primary" />
              <span>Team Activity</span>
            </CardTitle>
            <CardDescription>Recent workspace events stored in your audit timeline.</CardDescription>
          </CardHeader>
          <CardContent>
            {data.recent_activity.length === 0 ? (
              <p className="text-sm text-muted py-6 text-center">No recent activity yet.</p>
            ) : (
              <ul className="space-y-3">
                {data.recent_activity.map((item) => (
                  <li key={item.id} className="flex items-start gap-3 text-xs border-b border-border/60 pb-3 last:border-none last:pb-0">
                    <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <p className="text-foreground font-medium">{item.summary}</p>
                      <p className="text-muted mt-0.5">
                        {new Date(item.created_at).toLocaleString()}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Projects & Pending Tasks */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recent Projects</CardTitle>
            <CardDescription>Active software initiatives in {data.workspace_name}.</CardDescription>
          </CardHeader>
          <CardContent>
            {data.recent_projects.length === 0 ? (
              <div className="py-8 text-center space-y-2">
                <p className="text-sm text-muted">No projects created yet.</p>
                <Link href="/projects">
                  <Button size="sm" variant="outline">
                    View Projects Module
                  </Button>
                </Link>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {data.recent_projects.map((p) => (
                  <li key={p.id} className="flex items-center justify-between rounded-xl border border-border p-3 text-xs">
                    <div>
                      <p className="font-semibold">{p.name}</p>
                      <p className="text-muted">{p.key}</p>
                    </div>
                    <Badge variant="primary" className="capitalize">{p.status}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pending Tasks</CardTitle>
            <CardDescription>Open engineering tasks awaiting completion.</CardDescription>
          </CardHeader>
          <CardContent>
            {data.pending_tasks.length === 0 ? (
              <div className="py-8 text-center space-y-2">
                <p className="text-sm text-muted">No pending tasks yet.</p>
                <Link href="/tasks">
                  <Button size="sm" variant="outline">
                    Open Tasks &amp; Boards
                  </Button>
                </Link>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {data.pending_tasks.map((t) => (
                  <li key={t.id} className="flex items-center justify-between rounded-xl border border-border p-3 text-xs">
                    <span className="font-medium truncate">{t.title}</span>
                    <Badge variant="warning" className="capitalize">{t.priority}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

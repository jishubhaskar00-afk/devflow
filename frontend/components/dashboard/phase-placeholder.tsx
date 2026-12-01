import React from "react";
import Link from "next/link";
import { ArrowLeft, Layers } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface PhaseModuleCardProps {
  title: string;
  phase: string;
  description: string;
  capabilities: string[];
}

export function PhaseModuleCard({ title, phase, description, capabilities }: PhaseModuleCardProps) {
  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
            <Badge variant="secondary">{phase}</Badge>
          </div>
          <p className="text-sm text-muted mt-1">{description}</p>
        </div>
        <Link href="/dashboard">
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Overview</span>
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Layers className="h-4 w-4 text-primary" />
            <span>Foundation Ready · Planned Module Capabilities</span>
          </CardTitle>
          <CardDescription>
            Database tables and workspace RBAC permissions are initialized. Full interactive workflows roll out in {phase}.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="grid gap-2.5 sm:grid-cols-2 text-xs text-muted">
            {capabilities.map((cap) => (
              <li key={cap} className="rounded-xl border border-border bg-background/60 px-3.5 py-2.5 text-foreground">
                {cap}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}

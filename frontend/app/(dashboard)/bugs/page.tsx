import { PhaseModuleCard } from "@/components/dashboard/phase-placeholder";

export default function BugsPage() {
  return (
    <PhaseModuleCard
      title="Bug Tracker"
      phase="Phase 4"
      description="Report, triage, and resolve software defects with reproduction steps and AI-assisted root cause analysis."
      capabilities={[
        "Structured reproduction steps & environment details",
        "Severity, priority, and workflow status tracking",
        "AI root cause hypotheses & debugging checklists",
        "Project and developer assignment",
      ]}
    />
  );
}

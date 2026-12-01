import { PhaseModuleCard } from "@/components/dashboard/phase-placeholder";

export default function TestingPage() {
  return (
    <PhaseModuleCard
      title="Testing Reports"
      phase="Phase 6"
      description="Monitor GitHub Actions workflow runs, pass/fail summaries, execution duration, and historical CI reports."
      capabilities={[
        "GitHub Actions workflow runs & status tracking",
        "Failed test names, logs, and duration metrics",
        "Real coverage display when reported by CI",
        "Historical run trends & report exports",
      ]}
    />
  );
}

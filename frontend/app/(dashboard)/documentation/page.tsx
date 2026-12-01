import { PhaseModuleCard } from "@/components/dashboard/phase-placeholder";

export default function DocumentationPage() {
  return (
    <PhaseModuleCard
      title="Documentation"
      phase="Phase 4"
      description="Generate, edit, and version-control technical documentation grounded directly in your repository source."
      capabilities={[
        "README, API docs, architecture, and onboarding guides",
        "Split Markdown editor & live preview",
        "Targeted section regeneration & Markdown export",
        "Document version history",
      ]}
    />
  );
}

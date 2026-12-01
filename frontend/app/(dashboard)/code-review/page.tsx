import { PhaseModuleCard } from "@/components/dashboard/phase-placeholder";

export default function CodeReviewPage() {
  return (
    <PhaseModuleCard
      title="AI Code Review"
      phase="Phase 4"
      description="Analyze code snippets and pull requests with structured quality scores, severity badges, and developer-approved fixes."
      capabilities={[
        "Quality score, summary, and risk breakdown",
        "Critical, High, Medium, and Low severity findings",
        "Accept or dismiss suggestions with human sign-off",
        "Explicit safety and accuracy disclaimers",
      ]}
    />
  );
}

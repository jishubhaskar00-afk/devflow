import { PhaseModuleCard } from "@/components/dashboard/phase-placeholder";

export default function RepositoriesPage() {
  return (
    <PhaseModuleCard
      title="GitHub Repositories"
      phase="Phase 3"
      description="Connect GitHub OAuth, import repositories, inspect branches, commits, pull requests, and webhook events."
      capabilities={[
        "Encrypted GitHub OAuth token storage",
        "Import repositories into DevFlow workspaces",
        "Branches, commits, contributors, and PR tracking",
        "Verified GitHub Webhook event processing",
      ]}
    />
  );
}

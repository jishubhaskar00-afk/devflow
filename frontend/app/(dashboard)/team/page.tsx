import { PhaseModuleCard } from "@/components/dashboard/phase-placeholder";

export default function TeamPage() {
  return (
    <PhaseModuleCard
      title="Team Workspace"
      phase="Phase 5"
      description="Collaborate with teammates through invitations, role assignments, discussions, @mentions, and live activity feeds."
      capabilities={[
        "Email invitations & workspace team management",
        "Real-time WebSocket activity & comment updates",
        "Mentions using @username",
        "Team announcements & shared docs",
      ]}
    />
  );
}

import { PhaseModuleCard } from "@/components/dashboard/phase-placeholder";

export default function ProjectsPage() {
  return (
    <PhaseModuleCard
      title="My Projects"
      phase="Phase 2"
      description="Create and organize software projects, assign team members, set deadlines, and link GitHub repositories."
      capabilities={[
        "Create, edit, and archive workspace projects",
        "Track status (Planning, In Progress, On Hold, Completed)",
        "Link GitHub repositories & monitor progress",
        "Workspace-isolated RBAC permissions",
      ]}
    />
  );
}

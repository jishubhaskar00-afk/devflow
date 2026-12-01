import { PhaseModuleCard } from "@/components/dashboard/phase-placeholder";

export default function TasksPage() {
  return (
    <PhaseModuleCard
      title="Tasks & Boards"
      phase="Phase 2"
      description="Plan sprints and move engineering tasks across an interactive drag-and-drop Kanban board."
      capabilities={[
        "Backlog, To Do, In Progress, In Review, Done columns",
        "Filter by assignee, priority, due date, and labels",
        "Task comments, attachments, and PR links",
        "Smart AI task suggestions",
      ]}
    />
  );
}

"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { GripVertical, MessageCircle, Paperclip, Plus } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Avatar } from "@/components/ui/Avatar";
import { AppShell } from "@/components/layout/AppShell";
import type { Issue, IssueStatus, Project, User } from "@/types";
import { projectNav } from "@/lib/constants/navigation";
import { CreateIssueModal } from "@/features/issues/components/CreateIssueModal";

const columns: { status: IssueStatus; label: string; color: string }[] = [
  { status: "backlog", label: "BACKLOG", color: "var(--color-text-muted)" },
  { status: "in_progress", label: "IN PROGRESS", color: "var(--color-status-warning)" },
  { status: "review", label: "REVIEW", color: "var(--color-status-info)" },
  { status: "done", label: "DONE", color: "var(--color-status-success)" },
];

const roleBadgeVariant: Record<string, "primary" | "secondary" | "default" | "info"> = {
  owner: "primary",
  admin: "secondary",
  member: "default",
  viewer: "info",
};

function BoardColumn({
  col,
  children,
  count,
}: {
  col: { status: IssueStatus; label: string; color: string };
  children: React.ReactNode;
  count: number;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: col.status });

  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-2 mb-3 px-1">
        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: col.color }} />
        <h3 className="text-xs font-bold font-mono uppercase tracking-wider text-[var(--color-text-muted)]">
          {col.label}
        </h3>
        <span className="text-xs font-mono text-[var(--color-text-muted)] bg-[var(--color-bg-tertiary)] px-1.5 py-0.5 rounded-[var(--radius-sm)]">
          {count}
        </span>
      </div>
      <div
        ref={setNodeRef}
        className={`flex-1 space-y-3 min-h-[140px] p-2 bg-[var(--color-bg-secondary)] border-2 rounded-[var(--radius-lg)] transition-colors ${
          isOver
            ? "border-[var(--color-accent-primary)] bg-[var(--color-accent-primary-muted)]/20"
            : "border-[var(--color-border-primary)]"
        }`}
      >
        {children}
      </div>
    </div>
  );
}

function IssueCardContent({
  issue,
  assignee,
  reporter,
  workspaceId,
  projectId,
  onMoveStatus,
  dragHandleProps,
}: {
  issue: Issue;
  assignee: User | null;
  reporter: User | null;
  workspaceId: string;
  projectId: string;
  onMoveStatus?: (issueId: string, status: IssueStatus) => void;
  dragHandleProps?: React.HTMLAttributes<HTMLButtonElement>;
}) {
  const labels = issue.labels ?? [];

  return (
    <Card className="p-3 hover:border-[var(--color-border-secondary)] transition-colors">
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-[var(--color-text-muted)]">
            #{issue.number}
          </span>
          <Badge
            variant={
              issue.priority === "critical"
                ? "error"
                : issue.priority === "high"
                  ? "warning"
                  : "default"
            }
            size="sm"
          >
            {issue.priority}
          </Badge>
        </div>
        {dragHandleProps && (
          <button
            type="button"
            className="cursor-grab active:cursor-grabbing text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] p-0.5"
            aria-label={`Drag issue #${issue.number}`}
            {...dragHandleProps}
          >
            <GripVertical className="h-4 w-4" />
          </button>
        )}
      </div>

      <Link
        href={`/workspaces/${workspaceId}/projects/${projectId}/issues/${issue.id}`}
        className="block text-sm text-[var(--color-text-primary)] font-medium mb-2 line-clamp-2 hover:text-[var(--color-accent-primary)] transition-colors"
      >
        {issue.title}
      </Link>

      {labels.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-2">
          {labels.map((label) => (
            <span
              key={label.id}
              className="px-1.5 py-0.5 text-[10px] font-mono rounded-[var(--radius-sm)] border"
              style={{
                backgroundColor: `${label.color}20`,
                color: label.color,
                borderColor: `${label.color}40`,
              }}
            >
              {label.name}
            </span>
          ))}
        </div>
      )}

      <div className="flex items-center gap-2 mt-2">
        {assignee ? (
          <>
            <Avatar name={assignee.displayName} size="xs" />
            <span className="text-xs text-[var(--color-text-primary)] truncate">
              {assignee.displayName}
            </span>
            <Badge variant={roleBadgeVariant[assignee.role] ?? "default"} size="sm">
              {assignee.role}
            </Badge>
          </>
        ) : (
          <span className="text-xs text-[var(--color-text-muted)]">Unassigned</span>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 mt-2 pt-2 border-t border-[var(--color-border-primary)]">
        <div className="flex items-center gap-2 text-[var(--color-text-muted)] min-w-0">
          {issue.commentsCount > 0 && (
            <span className="flex items-center gap-1 text-xs">
              <MessageCircle className="h-3 w-3" />
              {issue.commentsCount}
            </span>
          )}
          {issue.attachmentsCount > 0 && (
            <span className="flex items-center gap-1 text-xs">
              <Paperclip className="h-3 w-3" />
              {issue.attachmentsCount}
            </span>
          )}
          <span className="text-[11px] truncate">
            {reporter?.displayName ?? "Unknown"}
          </span>
        </div>

        {onMoveStatus && (
          <select
            aria-label={`Move issue #${issue.number} status`}
            value={issue.status}
            onChange={(e) => onMoveStatus(issue.id, e.target.value as IssueStatus)}
            className="bg-[var(--color-bg-tertiary)] border border-[var(--color-border-primary)] rounded-[var(--radius-sm)] px-1.5 py-0.5 text-[11px] font-mono text-[var(--color-text-secondary)]"
          >
            {columns.map((c) => (
              <option key={c.status} value={c.status}>
                {c.label}
              </option>
            ))}
          </select>
        )}
      </div>
    </Card>
  );
}

function DraggableIssueCard({
  issue,
  assignee,
  reporter,
  workspaceId,
  projectId,
  onMoveStatus,
}: {
  issue: Issue;
  assignee: User | null;
  reporter: User | null;
  workspaceId: string;
  projectId: string;
  onMoveStatus: (issueId: string, status: IssueStatus) => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: issue.id,
  });

  return (
    <div ref={setNodeRef} className={isDragging ? "opacity-40" : undefined}>
      <IssueCardContent
        issue={issue}
        assignee={assignee}
        reporter={reporter}
        workspaceId={workspaceId}
        projectId={projectId}
        onMoveStatus={onMoveStatus}
        dragHandleProps={{ ...attributes, ...listeners }}
      />
    </div>
  );
}

export default function BoardPage() {
  const params = useParams();
  const pathname = usePathname();
  const workspaceId = params.workspaceId as string;
  const projectId = params.projectId as string;

  const [project, setProject] = React.useState<Project | null>(null);
  const [issues, setIssues] = React.useState<Issue[]>([]);
  const [usersById, setUsersById] = React.useState<Record<string, User>>({});
  const [notFound, setNotFound] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(true);
  const [createModalOpen, setCreateModalOpen] = React.useState(false);
  const [issuesVersion, setIssuesVersion] = React.useState(0);
  const [activeIssueId, setActiveIssueId] = React.useState<string | null>(null);
  const [moveError, setMoveError] = React.useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  React.useEffect(() => {
    if (!projectId) return;

    const controller = new AbortController();

    fetch(`/api/projects/${projectId}`, { signal: controller.signal })
      .then((res) => {
        if (res.status === 404) {
          setNotFound(true);
          return null;
        }
        if (!res.ok) throw new Error("Failed to load the project");
        return res.json();
      })
      .then((data) => {
        if (data) {
          setProject((data?.project ?? null) as Project | null);
          setIssues((data?.issues ?? []) as Issue[]);
          if (!data?.project) setNotFound(true);
        }
      })
      .catch((err) => {
        if (err?.name === "AbortError") return;
        console.error(err);
        setProject(null);
        setNotFound(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => controller.abort();
  }, [projectId, issuesVersion]);

  React.useEffect(() => {
    const controller = new AbortController();
    fetch("/api/users", { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : { users: [] }))
      .then((data) => {
        const rows = (data.users ?? []) as User[];
        setUsersById(Object.fromEntries(rows.map((u) => [u.id, u])));
      })
      .catch((err) => {
        if (err?.name === "AbortError") return;
        console.error(err);
      });
    return () => controller.abort();
  }, []);

  const handleMoveStatus = React.useCallback(
    async (issueId: string, targetStatus: IssueStatus) => {
      const target = issues.find((i) => i.id === issueId);
      if (!target || target.status === targetStatus) return;

      const previousStatus = target.status;
      setMoveError(null);
      setIssues((prev) =>
        prev.map((item) =>
          item.id === issueId ? { ...item, status: targetStatus } : item,
        ),
      );

      try {
        const res = await fetch(`/api/issues/${issueId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: targetStatus }),
        });

        if (!res.ok) {
          throw new Error("Failed to update issue status");
        }
      } catch (err) {
        console.error(err);
        setMoveError("Could not update issue status. Reverted.");
        setIssues((prev) =>
          prev.map((item) =>
            item.id === issueId ? { ...item, status: previousStatus } : item,
          ),
        );
      }
    },
    [issues],
  );

  const handleDragStart = (event: DragStartEvent) => {
    setActiveIssueId(String(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveIssueId(null);
    const { active, over } = event;
    if (!over) return;

    const targetStatus = over.id as IssueStatus;
    if (columns.some((c) => c.status === targetStatus)) {
      void handleMoveStatus(String(active.id), targetStatus);
    }
  };

  const activeIssue = activeIssueId
    ? issues.find((i) => i.id === activeIssueId) ?? null
    : null;

  if (isLoading) {
    return (
      <AppShell>
        <div className="flex items-center justify-center min-h-[60vh]">
          <p className="text-sm text-[var(--color-text-muted)]">Loading board…</p>
        </div>
      </AppShell>
    );
  }

  if (notFound || !project) {
    return (
      <AppShell>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <h2 className="text-xl font-semibold text-[var(--color-text-primary)]">
              Project not found
            </h2>
            <p className="text-[var(--color-text-secondary)] mt-2">
              The project you are looking for does not exist.
            </p>
            <Link
              href={`/workspaces/${workspaceId}/projects`}
              className="text-sm text-[var(--color-accent-primary)] hover:underline mt-2 inline-block"
            >
              Back to projects
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="p-6 max-w-[1400px] mx-auto">
        <div className="flex items-start justify-between mb-8">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="text-sm font-mono text-[var(--color-text-muted)]">
                {project.key}
              </span>
              <Badge variant={project.status === "active" ? "success" : "info"}>
                {project.status}
              </Badge>
            </div>
            <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">
              {project.name}
            </h1>
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setCreateModalOpen(true)}
          >
            <Plus className="h-4 w-4" /> New Issue
          </Button>
        </div>

        <nav
          className="flex items-center gap-1 mb-8 overflow-x-auto pb-2"
          aria-label="Project navigation"
        >
          {projectNav.map((item) => {
            const href = `/workspaces/${workspaceId}/projects/${projectId}${item.href}`;
            const isActive = pathname === href;
            return (
              <Link
                key={item.label}
                href={href}
                className={`flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-[var(--radius-md)] whitespace-nowrap transition-colors ${
                  isActive
                    ? "bg-[var(--color-accent-primary-muted)] text-[var(--color-accent-primary)]"
                    : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-tertiary)]"
                }`}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {moveError && (
          <div className="mb-4 rounded-[var(--radius-md)] border border-[var(--color-status-error)]/40 bg-[var(--color-status-error)]/10 px-4 py-2 text-sm text-[var(--color-status-error)]">
            {moveError}
          </div>
        )}

        <DndContext
          sensors={sensors}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 min-h-[60vh]">
            {columns.map((col) => {
              const colIssues = issues.filter((i) => i.status === col.status);
              return (
                <BoardColumn key={col.status} col={col} count={colIssues.length}>
                  {colIssues.map((issue) => (
                    <DraggableIssueCard
                      key={issue.id}
                      issue={issue}
                      assignee={
                        (issue.assigneeId ? usersById[issue.assigneeId] : undefined) ??
                        null
                      }
                      reporter={usersById[issue.reporterId] ?? null}
                      workspaceId={workspaceId}
                      projectId={projectId}
                      onMoveStatus={handleMoveStatus}
                    />
                  ))}
                  {colIssues.length === 0 && (
                    <p className="text-xs text-center text-[var(--color-text-muted)] py-4">
                      No issues
                    </p>
                  )}
                </BoardColumn>
              );
            })}
          </div>

          <DragOverlay>
            {activeIssue ? (
              <div className="opacity-95 shadow-lg">
                <IssueCardContent
                  issue={activeIssue}
                  assignee={
                    (activeIssue.assigneeId
                      ? usersById[activeIssue.assigneeId]
                      : undefined) ?? null
                  }
                  reporter={usersById[activeIssue.reporterId] ?? null}
                  workspaceId={workspaceId}
                  projectId={projectId}
                />
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      </div>

      <CreateIssueModal
        open={createModalOpen}
        onOpenChange={setCreateModalOpen}
        projectId={projectId}
        workspaceId={workspaceId}
        onCreated={() => setIssuesVersion((v) => v + 1)}
      />
    </AppShell>
  );
}

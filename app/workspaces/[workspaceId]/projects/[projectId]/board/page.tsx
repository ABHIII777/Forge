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
import {
  Calendar,
  GripVertical,
  MessageCircle,
  Paperclip,
  Plus,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Avatar } from "@/components/ui/Avatar";
import { AppShell } from "@/components/layout/AppShell";
import { formatDate } from "@/lib/utils";
import type { Issue, IssueStatus, Priority, Project, User } from "@/types";
import { projectNav } from "@/lib/constants/navigation";
import { CreateIssueModal } from "@/features/issues/components/CreateIssueModal";

const columns: { status: IssueStatus; label: string; dot: string }[] = [
  { status: "backlog", label: "Backlog", dot: "var(--color-text-muted)" },
  {
    status: "in_progress",
    label: "In Progress",
    dot: "var(--color-status-warning)",
  },
  { status: "review", label: "Review", dot: "var(--color-status-info)" },
  { status: "done", label: "Done", dot: "var(--color-status-success)" },
];

const priorityMeta: Record<
  Priority,
  { label: string; variant: "error" | "warning" | "info" | "default" }
> = {
  critical: { label: "Urgent", variant: "error" },
  high: { label: "High", variant: "error" },
  medium: { label: "Medium", variant: "warning" },
  low: { label: "Low", variant: "info" },
};

function BoardColumn({
  col,
  children,
  count,
  onAddIssue,
}: {
  col: { status: IssueStatus; label: string; dot: string };
  children: React.ReactNode;
  count: number;
  onAddIssue: () => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: col.status });

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col rounded-2xl border p-3 transition-colors ${
        isOver
          ? "border-[var(--color-accent-primary)] bg-[var(--color-bg-tertiary)]/70"
          : "border-[var(--color-border-primary)] bg-[var(--color-bg-secondary)]"
      }`}
    >
      {/* Ref-Img Column Header */}
      <div className="mb-3 flex items-center justify-between gap-2 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] px-3 py-2">
        <div className="flex items-center gap-2">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: col.dot }}
          />
          <h3 className="text-xs font-semibold text-[var(--color-text-primary)]">
            {col.label}
          </h3>
          <span className="rounded-md bg-[var(--color-bg-secondary)] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[var(--color-text-muted)] border border-[var(--color-border-primary)]">
            {count}
          </span>
        </div>

        <button
          type="button"
          onClick={onAddIssue}
          aria-label={`Add issue to ${col.label}`}
          className="flex h-6 w-6 items-center justify-center rounded-lg text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-bg-tertiary)] hover:text-[var(--color-text-primary)]"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={2} />
        </button>
      </div>

      {/* Cards Stack */}
      <div className="flex-1 space-y-3 min-h-[180px]">{children}</div>
    </div>
  );
}

function IssueCardContent({
  issue,
  assignee,
  workspaceId,
  projectId,
  onMoveStatus,
  dragHandleProps,
}: {
  issue: Issue;
  assignee: User | null;
  workspaceId: string;
  projectId: string;
  onMoveStatus?: (issueId: string, status: IssueStatus) => void;
  dragHandleProps?: React.HTMLAttributes<HTMLButtonElement>;
}) {
  const labels = issue.labels ?? [];
  const prio = priorityMeta[issue.priority] ?? priorityMeta.medium;

  return (
    <Card className="rounded-2xl p-4 shadow-2xs hover:border-[var(--color-border-secondary)] hover:shadow-[var(--shadow-hard)] transition-all">
      {/* Title + Drag Handle */}
      <div className="flex items-start justify-between gap-2">
        <Link
          href={`/workspaces/${workspaceId}/projects/${projectId}/issues/${issue.id}`}
          className="text-sm font-semibold text-[var(--color-text-primary)] line-clamp-2 hover:text-[var(--color-accent-secondary)] transition-colors"
        >
          {issue.title}
        </Link>
        {dragHandleProps && (
          <button
            type="button"
            className="shrink-0 cursor-grab active:cursor-grabbing text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] p-0.5 -mr-1"
            aria-label={`Drag issue #${issue.number}`}
            {...dragHandleProps}
          >
            <GripVertical className="h-4 w-4" strokeWidth={1.75} />
          </button>
        )}
      </div>

      {/* Subtitle / Description or Issue Key */}
      <p className="mt-1 text-xs text-[var(--color-text-muted)] line-clamp-2">
        {issue.description?.trim() || `Issue #${issue.number}`}
      </p>

      {/* Priority + Labels */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <Badge variant={prio.variant} size="sm">
          {prio.label}
        </Badge>
        {labels.map((label) => (
          <span
            key={label.id}
            className="px-2 py-0.5 text-[10px] font-medium rounded-full border"
            style={{
              backgroundColor: `${label.color}18`,
              color: label.color,
              borderColor: `${label.color}35`,
            }}
          >
            {label.name}
          </span>
        ))}
      </div>

      {/* Footer: Counts, Date, Avatar, Quick Move */}
      <div className="mt-3.5 flex items-center justify-between gap-2 pt-3 border-t border-[var(--color-border-primary)] text-[11px] text-[var(--color-text-muted)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex items-center gap-1 font-mono">
            <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
            {issue.commentsCount}
          </span>
          <span className="inline-flex items-center gap-1 font-mono">
            <Paperclip className="h-3.5 w-3.5" strokeWidth={1.75} />
            {issue.attachmentsCount}
          </span>
          <span className="hidden sm:inline-flex items-center gap-1 truncate">
            <Calendar className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
            {formatDate(issue.dueDate ?? issue.updatedAt)}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {assignee && <Avatar name={assignee.displayName} size="xs" />}
          {onMoveStatus && (
            <select
              aria-label={`Move issue #${issue.number} status`}
              value={issue.status}
              onChange={(e) =>
                onMoveStatus(issue.id, e.target.value as IssueStatus)
              }
              className="rounded-lg border border-[var(--color-border-primary)] bg-[var(--color-bg-secondary)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--color-text-secondary)] focus:outline-none"
            >
              {columns.map((c) => (
                <option key={c.status} value={c.status}>
                  {c.label}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>
    </Card>
  );
}

function DraggableIssueCard({
  issue,
  assignee,
  workspaceId,
  projectId,
  onMoveStatus,
}: {
  issue: Issue;
  assignee: User | null;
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
      <div className="p-6 max-w-[1440px] mx-auto">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2.5 mb-2">
              <span className="text-xs font-mono text-[var(--color-text-muted)]">
                {project.key}
              </span>
              <Badge
                variant={project.status === "active" ? "success" : "info"}
                size="sm"
              >
                {project.status.replace("_", " ")}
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
            <Plus className="h-4 w-4" strokeWidth={2} />
            Add Task
          </Button>
        </div>

        <nav
          className="flex items-center gap-1 mb-6 overflow-x-auto pb-2"
          aria-label="Project navigation"
        >
          {projectNav.map((item) => {
            const href = `/workspaces/${workspaceId}/projects/${projectId}${item.href}`;
            const isActive = pathname === href;
            return (
              <Link
                key={item.label}
                href={href}
                className={`flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-full whitespace-nowrap transition-colors ${
                  isActive
                    ? "bg-[var(--color-bg-elevated)] text-[var(--color-text-primary)] shadow-2xs border border-[var(--color-border-primary)]"
                    : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-tertiary)]"
                }`}
              >
                <item.icon className="h-4 w-4" strokeWidth={1.75} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <Card className="p-5 sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
                Task Board
              </h2>
              <p className="text-xs text-[var(--color-text-muted)]">
                Manage tasks across different stages
              </p>
            </div>
          </div>

          {moveError && (
            <div className="mb-4 rounded-xl border border-[var(--color-status-error)]/40 bg-[var(--color-status-error)]/10 px-4 py-2 text-sm text-[var(--color-status-error)]">
              {moveError}
            </div>
          )}

          <DndContext
            sensors={sensors}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 min-h-[55vh]">
              {columns.map((col) => {
                const colIssues = issues.filter((i) => i.status === col.status);
                return (
                  <BoardColumn
                    key={col.status}
                    col={col}
                    count={colIssues.length}
                    onAddIssue={() => setCreateModalOpen(true)}
                  >
                    {colIssues.map((issue) => (
                      <DraggableIssueCard
                        key={issue.id}
                        issue={issue}
                        assignee={
                          (issue.assigneeId
                            ? usersById[issue.assigneeId]
                            : undefined) ?? null
                        }
                        workspaceId={workspaceId}
                        projectId={projectId}
                        onMoveStatus={handleMoveStatus}
                      />
                    ))}
                    {colIssues.length === 0 && (
                      <p className="text-xs text-center text-[var(--color-text-muted)] py-8">
                        No tasks in {col.label.toLowerCase()}
                      </p>
                    )}
                  </BoardColumn>
                );
              })}
            </div>

            <DragOverlay>
              {activeIssue ? (
                <div className="opacity-95 shadow-xl">
                  <IssueCardContent
                    issue={activeIssue}
                    assignee={
                      (activeIssue.assigneeId
                        ? usersById[activeIssue.assigneeId]
                        : undefined) ?? null
                    }
                    workspaceId={workspaceId}
                    projectId={projectId}
                  />
                </div>
              ) : null}
            </DragOverlay>
          </DndContext>
        </Card>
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

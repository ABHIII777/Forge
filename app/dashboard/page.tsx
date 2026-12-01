"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Filter,
  FolderKanban,
  Plus,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Progress } from "@/components/ui/Progress";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";
import {
  CardSkeleton,
  ListSkeleton,
  TableSkeleton,
} from "@/components/feedback/Skeleton";
import { CreateProjectModal } from "@/features/projects/components/CreateProjectModal";
import {
  CreateWorkspaceModal,
  type CreateWorkspaceInput,
} from "@/features/workspaces/components/CreateWorkspaceModal";
import { PROJECT_STATUS_META } from "@/features/projects/lib/projectStatus";
import { useDashboard } from "@/hooks/useDashboard";
import { formatRelativeTime } from "@/lib/utils";
import type { IssueStatus } from "@/types";

const PERIODS = ["Today", "Daily", "Weekly", "Monthly"] as const;
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const BOARD_STAGES: { status: IssueStatus; label: string }[] = [
  { status: "backlog", label: "Backlog" },
  { status: "in_progress", label: "In Progress" },
  { status: "review", label: "Review" },
];

function MiniCalendar() {
  const [cursor, setCursor] = React.useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const today = new Date();
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const monthLabel = cursor.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const firstDayOffset = cursor.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array.from({ length: firstDayOffset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const isToday = (day: number) =>
    day === today.getDate() &&
    month === today.getMonth() &&
    year === today.getFullYear();

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between mb-4">
        <span className="text-sm font-semibold text-[var(--color-text-primary)]">
          {monthLabel}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => setCursor(new Date(year, month - 1, 1))}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--color-border-primary)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-tertiary)]"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => setCursor(new Date(year, month + 1, 1))}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--color-border-primary)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-tertiary)]"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center mb-2">
        {WEEKDAYS.map((day) => (
          <span
            key={day}
            className="text-[11px] font-medium text-[var(--color-text-muted)]"
          >
            {day}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {cells.map((day, idx) =>
          day === null ? (
            <span key={`empty-${idx}`} className="h-8" />
          ) : (
            <span
              key={day}
              className={`flex h-9 items-center justify-center rounded-xl text-xs font-medium tabular-nums transition-colors ${
                isToday(day)
                  ? "bg-[var(--color-accent-primary)] text-[var(--color-text-inverse)] font-semibold shadow-xs"
                  : "bg-[var(--color-bg-secondary)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-tertiary)]"
              }`}
            >
              {String(day).padStart(2, "0")}
            </span>
          ),
        )}
      </div>
    </Card>
  );
}

export default function DashboardPage() {
  const [selectedWorkspaceId, setSelectedWorkspaceId] = React.useState<
    string | undefined
  >(undefined);
  const { data, loading, error, refetch } = useDashboard(selectedWorkspaceId);
  const [period, setPeriod] = React.useState<(typeof PERIODS)[number]>("Today");
  const [isCreateModalOpen, setIsCreateModalOpen] = React.useState(false);
  const [isCreateWorkspaceOpen, setIsCreateWorkspaceOpen] =
    React.useState(false);
  const [spotlightProjectId, setSpotlightProjectId] = React.useState<
    string | null
  >(null);

  const handleCreateWorkspace = async (input: CreateWorkspaceInput) => {
    try {
      const payload: Record<string, string> = { name: input.name };
      if (input.slug) payload.slug = input.slug;
      if (input.description) payload.description = input.description;

      const res = await fetch("/api/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) return;

      if (body?.workspace?.id) {
        setSpotlightProjectId(null);
        setSelectedWorkspaceId(body.workspace.id as string);
      }
      await refetch();
    } catch (err) {
      console.error("Failed to create workspace", err);
    }
  };

  const firstName = data?.user.displayName.split(" ")[0] ?? "there";
  const activeWorkspace = data?.workspaces.find(
    (w) => w.id === (data.selectedWorkspaceId ?? selectedWorkspaceId),
  );
  const featuredProject =
    data?.recentProjects.find((p) => p.id === spotlightProjectId) ??
    data?.recentProjects[0] ??
    null;

  const kpis = data
    ? [
        {
          label: "Total Projects",
          value: data.recentProjects.length,
          icon: FolderKanban,
        },
        {
          label: "Open Issues",
          value: data.stats.openIssues,
          icon: CheckCircle2,
        },
        {
          label: "Pending Reviews",
          value: data.stats.pendingReviews,
          icon: Clock,
        },
        {
          label: "Team Online",
          value: data.stats.teamOnline,
          icon: Users,
        },
      ]
    : [];

  return (
    <AppShell>
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
        {/* Greeting + Period Switcher + Primary CTA */}
        <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--color-text-primary)]">
              {loading ? "Welcome back" : `Welcome back, ${firstName}`}
            </h1>
            <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
              {activeWorkspace
                ? `Overview of ${activeWorkspace.name} workspace.`
                : "Here's a quick overview across all your workspaces."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {data && data.workspaces.length > 0 && (
              <select
                aria-label="Select workspace"
                value={selectedWorkspaceId ?? data.selectedWorkspaceId ?? "all"}
                onChange={(e) => {
                  setSpotlightProjectId(null);
                  setSelectedWorkspaceId(e.target.value);
                }}
                className="rounded-full border border-[var(--color-border-primary)] bg-[var(--color-bg-elevated)] px-3.5 py-1.5 text-xs font-semibold text-[var(--color-text-primary)] shadow-2xs focus:outline-none"
              >
                {data.workspaces.map((ws) => (
                  <option key={ws.id} value={ws.id}>
                    {ws.name}
                  </option>
                ))}
                <option value="all">All Workspaces</option>
              </select>
            )}

            <div className="inline-flex items-center gap-1 rounded-full border border-[var(--color-border-primary)] bg-[var(--color-bg-elevated)] p-1 shadow-2xs">
              {PERIODS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setPeriod(item)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    period === item
                      ? "bg-[var(--color-bg-tertiary)] text-[var(--color-text-primary)]"
                      : "text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsCreateWorkspaceOpen(true)}
            >
              <Plus className="h-4 w-4" />
              New Workspace
            </Button>

            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsCreateModalOpen(true)}
            >
              <Plus className="h-4 w-4" />
              Create Project
            </Button>
          </div>
        </div>

        {error ? (
          <ErrorState
            title="Failed to load dashboard"
            message={error}
            onRetry={refetch}
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left Main Column (2/3) */}
            <div className="space-y-6 lg:col-span-8">
              {/* 4 Clean KPI Counters */}
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {loading || !data
                  ? Array.from({ length: 4 }).map((_, i) => (
                      <CardSkeleton key={i} />
                    ))
                  : kpis.map((stat) => (
                      <div key={stat.label} className="px-2 py-1">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)] text-[var(--color-text-secondary)]">
                            <stat.icon className="h-4 w-4" strokeWidth={1.75} />
                          </span>
                          <span className="text-2xl sm:text-3xl font-bold tracking-tight tabular-nums text-[var(--color-text-primary)]">
                            {stat.value}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs font-medium text-[var(--color-text-muted)]">
                          {stat.label}
                        </p>
                      </div>
                    ))}
              </div>

              {/* Projects Overview Table Card */}
              <Card className="p-5 sm:p-6">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
                      Projects
                    </h2>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      Your active projects overview
                    </p>
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setIsCreateModalOpen(true)}
                  >
                    <Plus className="h-4 w-4" />
                    New Project
                  </Button>
                </div>

                {loading || !data ? (
                  <ListSkeleton items={4} />
                ) : data.recentProjects.length === 0 ? (
                  <EmptyState
                    icon="projects"
                    title="No projects yet"
                    description="Create your first project to start tracking work."
                    action={{
                      label: "New Project",
                      onClick: () => setIsCreateModalOpen(true),
                    }}
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[var(--color-border-primary)] text-xs font-medium text-[var(--color-text-muted)]">
                          <th className="pb-3 pr-4 font-medium">Project Name</th>
                          <th className="pb-3 px-3 font-medium">Status</th>
                          <th className="pb-3 px-3 font-medium">Progress</th>
                          <th className="pb-3 px-3 font-medium hidden sm:table-cell">
                            Issues
                          </th>
                          <th className="pb-3 px-3 font-medium hidden md:table-cell">
                            Updated
                          </th>
                          <th className="pb-3 pl-3 text-right font-medium">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--color-border-primary)] text-sm">
                        {data.recentProjects.map((project) => {
                          const meta = PROJECT_STATUS_META[project.status];
                          return (
                            <tr
                              key={project.id}
                              onClick={() => setSpotlightProjectId(project.id)}
                              className="group cursor-pointer hover:bg-[var(--color-bg-secondary)] transition-colors"
                            >
                              <td className="py-3.5 pr-4">
                                <p className="font-semibold text-[var(--color-text-primary)]">
                                  {project.name}
                                </p>
                                <p className="text-xs font-mono text-[var(--color-text-muted)]">
                                  {project.key}
                                </p>
                              </td>
                              <td className="py-3.5 px-3">
                                <Badge variant={meta.variant} size="sm">
                                  {meta.label}
                                </Badge>
                              </td>
                              <td className="py-3.5 px-3 min-w-[140px]">
                                <div className="flex items-center gap-2.5">
                                  <Progress
                                    value={project.progress}
                                    className="h-1.5 flex-1"
                                  />
                                  <span className="font-mono text-xs text-[var(--color-text-secondary)] w-9 text-right">
                                    {project.progress}%
                                  </span>
                                </div>
                              </td>
                              <td className="py-3.5 px-3 hidden sm:table-cell font-mono text-xs text-[var(--color-text-secondary)]">
                                {project.openIssueCount}/{project.issueCount}
                              </td>
                              <td className="py-3.5 px-3 hidden md:table-cell text-xs text-[var(--color-text-muted)]">
                                <span className="inline-flex items-center gap-1">
                                  <CalendarIcon className="h-3.5 w-3.5" />
                                  {formatRelativeTime(project.updatedAt)}
                                </span>
                              </td>
                              <td className="py-3.5 pl-3 text-right">
                                <Link
                                  href={`/workspaces/${project.workspaceId}/projects/${project.id}`}
                                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                                >
                                  View
                                  <ChevronRight className="h-3.5 w-3.5" />
                                </Link>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>

              {/* Task Board Preview Card */}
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
                  <Link href="/issues">
                    <Button variant="primary" size="sm">
                      <Plus className="h-4 w-4" />
                      View Issues
                    </Button>
                  </Link>
                </div>

                {loading || !data ? (
                  <TableSkeleton rows={3} />
                ) : (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    {BOARD_STAGES.map((stage) => {
                      const stageIssues = data.assignedIssues.filter(
                        (i) => i.status === stage.status,
                      );
                      return (
                        <div
                          key={stage.status}
                          className="rounded-xl bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)] p-3"
                        >
                          <div className="mb-3 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-semibold text-[var(--color-text-primary)]">
                                {stage.label}
                              </span>
                              <span className="rounded-md bg-[var(--color-bg-elevated)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--color-text-muted)] border border-[var(--color-border-primary)]">
                                {stageIssues.length}
                              </span>
                            </div>
                          </div>

                          <div className="space-y-2.5">
                            {stageIssues.slice(0, 3).map((issue) => (
                              <Link
                                key={issue.id}
                                href={`/workspaces/${issue.workspaceId}/projects/${issue.projectId}/issues/${issue.id}`}
                                className="block rounded-xl border border-[var(--color-border-primary)] bg-[var(--color-bg-elevated)] p-3 transition-all hover:border-[var(--color-border-secondary)] hover:shadow-xs"
                              >
                                <p className="text-xs font-semibold text-[var(--color-text-primary)] line-clamp-2">
                                  {issue.title}
                                </p>
                                <div className="mt-2 flex items-center justify-between gap-2">
                                  <Badge
                                    variant={
                                      issue.priority === "critical"
                                        ? "error"
                                        : issue.priority === "high"
                                          ? "warning"
                                          : "info"
                                    }
                                    size="sm"
                                  >
                                    {issue.priority}
                                  </Badge>
                                  <span className="font-mono text-[10px] text-[var(--color-text-muted)]">
                                    {issue.projectKey}-{issue.number}
                                  </span>
                                </div>
                              </Link>
                            ))}

                            {stageIssues.length === 0 && (
                              <p className="py-6 text-center text-xs text-[var(--color-text-muted)]">
                                No tasks in {stage.label.toLowerCase()}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>
            </div>

            {/* Right Sidebar Column (1/3) */}
            <div className="space-y-6 lg:col-span-4">
              {/* Calendar Section */}
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-semibold text-[var(--color-text-primary)]">
                      Calendar
                    </h2>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      View tasks and project deadlines
                    </p>
                  </div>
                  <Link href="/activity">
                    <Button variant="primary" size="sm">
                      Activity
                    </Button>
                  </Link>
                </div>
                <MiniCalendar />
              </div>

              {/* Featured Project Card */}
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-semibold text-[var(--color-text-primary)]">
                      Featured Project
                    </h2>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      Manage and track all your projects
                    </p>
                  </div>
                  <Link href="/projects">
                    <Button variant="secondary" size="sm">
                      <Filter className="h-3.5 w-3.5" />
                      Filter
                    </Button>
                  </Link>
                </div>

                {loading || !data ? (
                  <CardSkeleton />
                ) : featuredProject ? (
                  <Card className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-base font-semibold text-[var(--color-text-primary)] truncate">
                          {featuredProject.name}
                        </h3>
                        <p className="mt-1 text-xs text-[var(--color-text-muted)] line-clamp-2">
                          {featuredProject.description?.trim() ||
                            "Active workspace project"}
                        </p>
                      </div>
                      <Badge
                        variant={
                          PROJECT_STATUS_META[featuredProject.status].variant
                        }
                        size="sm"
                      >
                        {PROJECT_STATUS_META[featuredProject.status].label}
                      </Badge>
                    </div>

                    <div className="mt-5">
                      <div className="mb-2 flex items-center justify-between text-xs">
                        <span className="text-[var(--color-text-muted)]">
                          Progress
                        </span>
                        <span className="font-mono font-medium text-[var(--color-text-primary)]">
                          {featuredProject.progress}%
                        </span>
                      </div>
                      <Progress
                        value={featuredProject.progress}
                        className="h-2"
                      />
                    </div>

                    <div className="mt-5 grid grid-cols-3 gap-2 border-y border-[var(--color-border-primary)] py-4 text-center">
                      <div>
                        <p className="text-lg font-bold text-[var(--color-text-primary)]">
                          {featuredProject.issueCount}
                        </p>
                        <p className="text-[11px] text-[var(--color-text-muted)]">
                          Issues
                        </p>
                      </div>
                      <div>
                        <p className="text-lg font-bold text-[var(--color-text-primary)]">
                          {data.stats.activeProjects}
                        </p>
                        <p className="text-[11px] text-[var(--color-text-muted)]">
                          Active
                        </p>
                      </div>
                      <div>
                        <p className="text-lg font-bold text-[var(--color-text-primary)]">
                          {data.onlineUsers.length}
                        </p>
                        <p className="text-[11px] text-[var(--color-text-muted)]">
                          Team
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between">
                      <span className="text-xs text-[var(--color-text-muted)]">
                        {formatRelativeTime(featuredProject.updatedAt)}
                      </span>
                      <div className="flex -space-x-2">
                        {data.onlineUsers.slice(0, 3).map((member) => (
                          <Avatar
                            key={member.id}
                            name={member.displayName}
                            size="xs"
                            className="ring-2 ring-[var(--color-bg-elevated)]"
                          />
                        ))}
                      </div>
                    </div>

                    <Link
                      href={`/workspaces/${featuredProject.workspaceId}/projects/${featuredProject.id}`}
                      className="mt-4 flex w-full items-center justify-center gap-2 rounded-full border border-[var(--color-border-primary)] bg-[var(--color-bg-secondary)] py-2 text-xs font-medium text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-bg-tertiary)]"
                    >
                      View Details
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Card>
                ) : (
                  <EmptyState
                    icon="projects"
                    title="No projects yet"
                    description="Create a project to see its spotlight here."
                  />
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      <CreateProjectModal
        open={isCreateModalOpen}
        onOpenChange={setIsCreateModalOpen}
        defaultWorkspaceId={
          selectedWorkspaceId && selectedWorkspaceId !== "all"
            ? selectedWorkspaceId
            : data?.selectedWorkspaceId ?? data?.workspaces[0]?.id
        }
      />
      <CreateWorkspaceModal
        open={isCreateWorkspaceOpen}
        onOpenChange={setIsCreateWorkspaceOpen}
        onCreate={handleCreateWorkspace}
      />
    </AppShell>
  );
}

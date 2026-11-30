"use client";

import * as React from "react";
import {
  Activity,
  CheckCircle2,
  FolderKanban,
  Plus,
  Search,
  TrendingUp,
  Wifi,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { Skeleton } from "@/components/feedback/Skeleton";
import { useAppDispatch, useAppSelector } from "@/lib/store/hooks";
import { formatRelativeTime } from "@/lib/utils";
import { DeleteProjectDialog } from "@/features/projects/components/DeleteProjectDialog";
import { ProjectCard } from "@/features/projects/components/ProjectCard";
import { ProjectFormDialog } from "@/features/projects/components/ProjectFormDialog";
import { useProjectRealtime } from "@/features/projects/hooks/useProjectRealtime";
import {
  PROJECT_STATUS_META,
  PROJECT_STATUS_ORDER,
} from "@/features/projects/lib/projectStatus";
import {
  clearFilters,
  dismissLiveEvent,
  fetchProjects,
  selectAllProjects,
  selectFilteredProjects,
  selectLastLiveEvent,
  selectLiveStatus,
  selectProjectStats,
  selectProjectsError,
  selectRequestStatus,
  selectSearch,
  selectSortBy,
  selectStatusFilter,
  selectWorkspaces,
  setSearch,
  setSortBy,
  setStatusFilter,
} from "@/features/projects/store/projectsSlice";
import type {
  ProjectListItem,
  ProjectSort,
  StatusFilter,
} from "@/features/projects/types";

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ComponentType<{
    className?: string;
    style?: React.CSSProperties;
  }>;
  color: string;
}

function StatCard({ label, value, icon: Icon, color }: StatCardProps) {
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-center gap-3">
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] border-2 border-[var(--color-border-primary)]"
          style={{ backgroundColor: `color-mix(in srgb, ${color} 12%, transparent)` }}
        >
          <Icon className="h-5 w-5" style={{ color }} />
        </div>
        <div className="min-w-0">
          <p className="font-mono text-2xl font-bold leading-none text-[var(--color-text-primary)]">
            {value}
          </p>
          <p className="mt-1 truncate text-xs text-[var(--color-text-muted)]">
            {label}
          </p>
        </div>
      </div>
    </Card>
  );
}

function ProjectCardSkeleton() {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <Skeleton width={36} height={20} />
          <Skeleton width={72} height={20} />
        </div>
        <Skeleton width={24} height={24} />
      </div>
      <Skeleton className="mt-4" width="70%" height={20} />
      <Skeleton className="mt-3" height={14} />
      <Skeleton className="mt-2" width="85%" height={14} />
      <Skeleton className="mt-6" height={8} />
      <Skeleton className="mt-5" width="100%" height={12} />
    </Card>
  );
}

export default function ProjectsPage() {
  const dispatch = useAppDispatch();
  const projects = useAppSelector(selectAllProjects);
  const filteredProjects = useAppSelector(selectFilteredProjects);
  const stats = useAppSelector(selectProjectStats);
  const requestStatus = useAppSelector(selectRequestStatus);
  const error = useAppSelector(selectProjectsError);
  const search = useAppSelector(selectSearch);
  const statusFilter = useAppSelector(selectStatusFilter);
  const sortBy = useAppSelector(selectSortBy);
  const workspaces = useAppSelector(selectWorkspaces);
  const liveStatus = useAppSelector(selectLiveStatus);
  const lastLiveEvent = useAppSelector(selectLastLiveEvent);

  const [formOpen, setFormOpen] = React.useState(false);
  const [editingProject, setEditingProject] =
    React.useState<ProjectListItem | null>(null);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [deletingProject, setDeletingProject] =
    React.useState<ProjectListItem | null>(null);

  useProjectRealtime();

  React.useEffect(() => {
    dispatch(fetchProjects());
  }, [dispatch]);

  React.useEffect(() => {
    if (!lastLiveEvent) return;

    const timer = window.setTimeout(
      () => dispatch(dismissLiveEvent()),
      9000,
    );

    return () => window.clearTimeout(timer);
  }, [dispatch, lastLiveEvent]);

  const openCreate = () => {
    setEditingProject(null);
    setFormOpen(true);
  };

  const openEdit = (project: ProjectListItem) => {
    setEditingProject(project);
    setFormOpen(true);
  };

  const openDelete = (project: ProjectListItem) => {
    setDeletingProject(project);
    setDeleteOpen(true);
  };

  const handleSearch = (value: string) => {
    dispatch(setSearch(value));
  };

  const handleStatusFilter = (value: StatusFilter) => {
    dispatch(setStatusFilter(value));
  };

  const handleSort = (value: ProjectSort) => {
    dispatch(setSortBy(value));
  };

  const hasFilters =
    search.trim().length > 0 ||
    statusFilter !== "all" ||
    sortBy !== "newest";

  const loading =
    (requestStatus === "idle" || requestStatus === "loading") &&
    projects.length === 0;
  const liveMeta =
    projects.length === 0
      ? { label: "Idle", variant: "default" as const }
      : liveStatus === "connected"
        ? { label: "Live", variant: "success" as const }
        : liveStatus === "connecting"
          ? { label: "Connecting", variant: "warning" as const }
          : { label: "Offline", variant: "default" as const };

  const statusTabs: Array<{
    value: StatusFilter;
    label: string;
    count: number;
  }> = [
    { value: "all", label: "All", count: stats.total },
    ...PROJECT_STATUS_ORDER.map((status) => ({
      value: status,
      label: PROJECT_STATUS_META[status].label,
      count: stats[status],
    })),
  ];

  return (
    <AppShell>
      <div className="mx-auto max-w-[1400px] p-4 sm:p-6">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">
                Project dashboard
              </h1>
              <Badge variant={liveMeta.variant} size="sm">
                <span
                  className={
                    liveStatus === "connected"
                      ? "h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--color-status-success)]"
                      : "h-1.5 w-1.5 rounded-full bg-current"
                  }
                />
                <Wifi className="h-3 w-3" />
                {liveMeta.label}
              </Badge>
            </div>
            <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
              Create, filter and track every project from one place.
            </p>
          </div>

          <Button
            variant="primary"
            onClick={openCreate}
            className="w-full sm:w-auto"
          >
            <Plus className="h-4 w-4" />
            New project
          </Button>
        </div>

        <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <StatCard
            label="Total projects"
            value={stats.total}
            icon={FolderKanban}
            color="var(--color-accent-primary)"
          />
          <StatCard
            label="Active"
            value={stats.active}
            icon={Activity}
            color="var(--color-status-success)"
          />
          <StatCard
            label="Completed"
            value={stats.completed}
            icon={CheckCircle2}
            color="var(--color-accent-secondary)"
          />
          <StatCard
            label="Avg. progress"
            value={`${stats.averageProgress}%`}
            icon={TrendingUp}
            color="var(--color-status-info)"
          />
        </div>

        {error && projects.length > 0 && (
          <div className="mb-4 flex flex-col gap-2 rounded-[var(--radius-md)] border border-[var(--color-status-error)]/40 bg-[var(--color-status-error)]/10 px-4 py-3 text-sm text-[var(--color-status-error)] sm:flex-row sm:items-center sm:justify-between">
            <span>{error}</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => dispatch(fetchProjects())}
            >
              Retry
            </Button>
          </div>
        )}

        {lastLiveEvent && (
          <div className="mb-4 flex flex-col gap-2 rounded-[var(--radius-md)] border border-[var(--color-accent-secondary)]/40 bg-[var(--color-accent-secondary-muted)] px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <Activity className="h-4 w-4 text-[var(--color-accent-secondary)]" />
              <span className="text-[var(--color-text-primary)]">
                <span className="font-semibold">
                  {lastLiveEvent.projectName}
                </span>{" "}
                moved to{" "}
                <span className="font-medium">
                  {PROJECT_STATUS_META[lastLiveEvent.status].label}
                </span>
              </span>
              <span className="font-mono text-xs text-[var(--color-text-muted)]">
                {formatRelativeTime(lastLiveEvent.updatedAt)} ·{" "}
                {lastLiveEvent.source === "websocket"
                  ? "WebSocket"
                  : "simulated"}
              </span>
            </div>
            <button
              type="button"
              onClick={() => dispatch(dismissLiveEvent())}
              className="self-end rounded-[var(--radius-sm)] p-1 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-bg-tertiary)] hover:text-[var(--color-text-primary)] sm:self-auto"
              aria-label="Dismiss live update"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <Card className="mb-6 p-4">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
            <div className="relative w-full xl:w-80">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]" />
              <input
                type="search"
                value={search}
                onChange={(event) => handleSearch(event.target.value)}
                placeholder="Search projects..."
                className="input-base pl-10 pr-9"
                aria-label="Search projects"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => handleSearch("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-[var(--radius-sm)] p-1 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
                  aria-label="Clear search"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="min-w-0 flex-1 overflow-x-auto pb-1">
              <div className="flex w-max items-center gap-2">
                {statusTabs.map((tab) => {
                  const active = statusFilter === tab.value;

                  return (
                    <button
                      key={tab.value}
                      type="button"
                      onClick={() => handleStatusFilter(tab.value)}
                      aria-pressed={active}
                      className={
                        active
                          ? "inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border-2 border-[var(--color-accent-primary)]/50 bg-[var(--color-accent-primary-muted)] px-2.5 py-1.5 font-mono text-xs text-[var(--color-accent-primary)]"
                          : "inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border-2 border-[var(--color-border-primary)] px-2.5 py-1.5 font-mono text-xs text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-border-secondary)] hover:text-[var(--color-text-primary)]"
                      }
                    >
                      {tab.label}
                      <span className="text-[10px] opacity-70">
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex w-full items-center gap-2 sm:w-auto">
              <label htmlFor="project-sort" className="sr-only">
                Sort projects
              </label>
              <select
                id="project-sort"
                value={sortBy}
                onChange={(event) =>
                  handleSort(event.target.value as ProjectSort)
                }
                className="input-base sm:w-40"
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="name">Name A-Z</option>
                <option value="progress">Most progress</option>
              </select>

              {hasFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => dispatch(clearFilters())}
                  className="shrink-0"
                >
                  Clear
                </Button>
              )}
            </div>
          </div>
        </Card>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <ProjectCardSkeleton key={index} />
            ))}
          </div>
        ) : requestStatus === "failed" && projects.length === 0 ? (
          <ErrorState
            title="Could not load projects"
            message={error ?? "Something went wrong while loading projects."}
            variant="network"
            onRetry={() => dispatch(fetchProjects())}
          />
        ) : projects.length === 0 ? (
          <EmptyState
            title="No projects yet"
            description="Create your first project to start tracking progress and status."
            action={{ label: "New project", onClick: openCreate }}
          />
        ) : filteredProjects.length === 0 ? (
          <EmptyState
            title="No matching projects"
            description="Try a different search, status or sort combination."
            action={{
              label: "Clear filters",
              onClick: () => dispatch(clearFilters()),
            }}
          />
        ) : (
          <>
            <div className="mb-3 flex items-center justify-between text-xs text-[var(--color-text-muted)]">
              <span>
                Showing{" "}
                <span className="font-mono text-[var(--color-text-secondary)]">
                  {filteredProjects.length}
                </span>{" "}
                of{" "}
                <span className="font-mono text-[var(--color-text-secondary)]">
                  {projects.length}
                </span>{" "}
                projects
              </span>
              <span className="hidden sm:inline">
                Live updates reflect database changes
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredProjects.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  isLive={lastLiveEvent?.projectId === project.id}
                  onEdit={openEdit}
                  onDelete={openDelete}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {formOpen && (
        <ProjectFormDialog
          key={editingProject?.id ?? "new"}
          open={formOpen}
          onOpenChange={(open) => {
            setFormOpen(open);
            if (!open) setEditingProject(null);
          }}
          project={editingProject}
          workspaces={workspaces}
        />
      )}

      {deleteOpen && (
        <DeleteProjectDialog
          key={deletingProject?.id ?? "delete"}
          open={deleteOpen}
          onOpenChange={(open) => {
            setDeleteOpen(open);
            if (!open) setDeletingProject(null);
          }}
          project={deletingProject}
        />
      )}
    </AppShell>
  );
}

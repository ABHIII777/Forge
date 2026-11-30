"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Progress } from "@/components/ui/Progress";
import { EmptyState } from "@/components/feedback/EmptyState";
import {
  PROJECT_STATUS_META,
  PROJECT_STATUS_ORDER,
} from "@/features/projects/lib/projectStatus";
import {
  useWorkspaceData,
  WorkspacePageLayout,
} from "@/features/workspaces/components/WorkspacePageLayout";
import { formatRelativeTime } from "@/lib/utils";
import type { ProjectStatus } from "@/types";

export default function WorkspaceProjectsPage() {
  const params = useParams();
  const workspaceId = params.workspaceId as string;
  const { data, isLoading, notFound } = useWorkspaceData(workspaceId);
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<ProjectStatus | "all">(
    "all",
  );

  const projects = data?.projects ?? [];
  const filtered = projects.filter((project) => {
    if (statusFilter !== "all" && project.status !== statusFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      project.name.toLowerCase().includes(q) ||
      project.key.toLowerCase().includes(q) ||
      (project.description ?? "").toLowerCase().includes(q)
    );
  });

  return (
    <WorkspacePageLayout
      workspaceId={workspaceId}
      workspace={data?.workspace}
      isLoading={isLoading}
      notFound={notFound}
      action={
        <Link href="/projects">
          <Button variant="primary" size="sm">
            <Plus className="h-4 w-4" />
            Manage projects
          </Button>
        </Link>
      }
    >
      <div className="mb-6 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--color-text-muted)]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search workspace projects..."
            className="input-base pl-10"
            aria-label="Search workspace projects"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as ProjectStatus | "all")
          }
          className="input-base sm:w-44"
          aria-label="Filter by status"
        >
          <option value="all">All statuses</option>
          {PROJECT_STATUS_ORDER.map((status) => (
            <option key={status} value={status}>
              {PROJECT_STATUS_META[status].label}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon="projects"
          title="No matching projects"
          description="No projects in this workspace match your current filter."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((project) => {
            const meta = PROJECT_STATUS_META[project.status];
            return (
              <Link
                key={project.id}
                href={`/workspaces/${workspaceId}/projects/${project.id}`}
              >
                <Card variant="hover" className="p-5 h-full">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="font-mono text-xs text-[var(--color-text-muted)]">
                      {project.key}
                    </span>
                    <Badge variant={meta.variant} size="sm">
                      {meta.label}
                    </Badge>
                  </div>
                  <h3 className="text-base font-semibold text-[var(--color-text-primary)] truncate">
                    {project.name}
                  </h3>
                  <p className="text-sm text-[var(--color-text-secondary)] line-clamp-2 mt-1 min-h-10">
                    {project.description?.trim() || "No description yet."}
                  </p>
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs text-[var(--color-text-muted)] mb-1.5">
                      <span>Progress</span>
                      <span className="font-mono">{project.progress}%</span>
                    </div>
                    <Progress value={project.progress} />
                  </div>
                  <p className="mt-3 text-xs font-mono text-[var(--color-text-muted)]">
                    Updated {formatRelativeTime(project.updatedAt)}
                  </p>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </WorkspacePageLayout>
  );
}

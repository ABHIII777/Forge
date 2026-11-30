"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { Skeleton } from "@/components/feedback/Skeleton";
import { useActivity } from "@/hooks/useActivity";
import { projectNav } from "@/lib/constants/navigation";
import { formatRelativeTime } from "@/lib/utils";
import type { Project } from "@/types";

export default function ProjectActivityPage() {
  const params = useParams();
  const pathname = usePathname();
  const workspaceId = params.workspaceId as string;
  const projectId = params.projectId as string;

  const [project, setProject] = React.useState<Project | null>(null);
  const [projectLoading, setProjectLoading] = React.useState(true);
  const [notFound, setNotFound] = React.useState(false);

  const {
    items: activities,
    loading: isLoading,
    loadingMore: isLoadingMore,
    nextCursor,
    error,
    loadMore,
  } = useActivity(projectId ? { projectId, limit: 20 } : { limit: 20 });
  const hasMore = Boolean(nextCursor);

  React.useEffect(() => {
    if (!projectId) return;
    const controller = new AbortController();

    fetch(`/api/projects/${projectId}`, { signal: controller.signal })
      .then((res) => {
        if (res.status === 404) {
          setNotFound(true);
          return null;
        }
        if (!res.ok) throw new Error("Failed to load project");
        return res.json();
      })
      .then((data) => {
        if (data?.project) {
          setProject(data.project as Project);
        } else if (data !== null) {
          setNotFound(true);
        }
      })
      .catch((err) => {
        if ((err as Error).name !== "AbortError") {
          setNotFound(true);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setProjectLoading(false);
        }
      });

    return () => controller.abort();
  }, [projectId]);

  if (projectLoading) {
    return (
      <AppShell>
        <div className="p-6 max-w-[1400px] mx-auto space-y-4">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-64 w-full" />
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
                {project.status.replace("_", " ")}
              </Badge>
            </div>
            <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">
              {project.name}
            </h1>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => window.location.reload()}
            disabled={isLoading}
            aria-label="Refresh project activity"
          >
            <RefreshCw
              className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
            />
            Refresh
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

        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
            Project Activity
          </h2>
          <Link
            href="/activity"
            className="text-xs font-mono text-[var(--color-accent-primary)] hover:underline"
          >
            View global activity →
          </Link>
        </div>

        {error ? (
          <ErrorState
            title="Could not load project activity"
            message={error}
            onRetry={() => window.location.reload()}
          />
        ) : isLoading ? (
          <Card className="p-4 space-y-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="h-8 w-8 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </div>
            ))}
          </Card>
        ) : activities.length === 0 ? (
          <EmptyState
            icon="projects"
            title="No activity in this project yet"
            description="Changes to issues, discussions, and project settings will appear here."
          />
        ) : (
          <Card>
            <div className="divide-y divide-[var(--color-border-primary)]">
              {activities.map((activity) => (
                <div key={activity.id} className="flex items-start gap-3 p-4">
                  <Avatar name={activity.user?.displayName} size="sm" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-[var(--color-text-primary)]">
                      <span className="font-medium">
                        {activity.user?.displayName ?? "Someone"}
                      </span>{" "}
                      {activity.description}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="default" size="sm">
                        {activity.type}
                      </Badge>
                      <span className="text-xs font-mono text-[var(--color-text-muted)]">
                        {formatRelativeTime(activity.createdAt)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {hasMore && (
              <div className="border-t border-[var(--color-border-primary)] p-4 text-center">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={loadMore}
                  disabled={isLoadingMore}
                >
                  {isLoadingMore ? "Loading…" : "Load more"}
                </Button>
              </div>
            )}
          </Card>
        )}
      </div>
    </AppShell>
  );
}

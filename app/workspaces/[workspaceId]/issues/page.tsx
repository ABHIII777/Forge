"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Search } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/feedback/EmptyState";
import { Skeleton } from "@/components/feedback/Skeleton";
import {
  useWorkspaceData,
  WorkspacePageLayout,
} from "@/features/workspaces/components/WorkspacePageLayout";
import { formatRelativeTime } from "@/lib/utils";
import type { Issue, IssueStatus } from "@/types";

export default function WorkspaceIssuesPage() {
  const params = useParams();
  const workspaceId = params.workspaceId as string;
  const { data, isLoading, notFound } = useWorkspaceData(workspaceId);
  const [issues, setIssues] = React.useState<Issue[]>([]);
  const [issuesLoading, setIssuesLoading] = React.useState(true);
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<IssueStatus | "all">(
    "all",
  );

  React.useEffect(() => {
    const controller = new AbortController();
    fetch("/api/issues", { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : { issues: [] }))
      .then((payload) => {
        setIssues((payload?.issues ?? []) as Issue[]);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!controller.signal.aborted) setIssuesLoading(false);
      });
    return () => controller.abort();
  }, []);

  const projectMap = React.useMemo(() => {
    return new Map((data?.projects ?? []).map((p) => [p.id, p]));
  }, [data?.projects]);

  const workspaceIssues = React.useMemo(() => {
    return issues.filter((issue) => projectMap.has(issue.projectId));
  }, [issues, projectMap]);

  const filtered = workspaceIssues.filter((issue) => {
    if (statusFilter !== "all" && issue.status !== statusFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      issue.title.toLowerCase().includes(q) ||
      String(issue.number).includes(q)
    );
  });

  return (
    <WorkspacePageLayout
      workspaceId={workspaceId}
      workspace={data?.workspace}
      isLoading={isLoading}
      notFound={notFound}
    >
      <div className="mb-6 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--color-text-muted)]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search workspace issues..."
            className="input-base pl-10"
            aria-label="Search workspace issues"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as IssueStatus | "all")
          }
          className="input-base sm:w-44"
          aria-label="Filter issues by status"
        >
          <option value="all">All statuses</option>
          <option value="backlog">Backlog</option>
          <option value="in_progress">In Progress</option>
          <option value="review">Review</option>
          <option value="done">Done</option>
        </select>
      </div>

      {issuesLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="issues"
          title="No matching issues"
          description="No issues in this workspace match your current filter."
        />
      ) : (
        <Card>
          <div className="divide-y divide-[var(--color-border-primary)]">
            {filtered.map((issue) => {
              const proj = projectMap.get(issue.projectId);
              return (
                <Link
                  key={issue.id}
                  href={`/workspaces/${workspaceId}/projects/${issue.projectId}/issues/${issue.id}`}
                  className="flex items-center justify-between gap-4 p-4 hover:bg-[var(--color-bg-tertiary)] transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono text-xs text-[var(--color-text-muted)]">
                        {proj?.key ?? "PRJ"}-{issue.number}
                      </span>
                      <Badge
                        variant={
                          issue.status === "done"
                            ? "success"
                            : issue.status === "in_progress"
                              ? "warning"
                              : issue.status === "review"
                                ? "info"
                                : "default"
                        }
                        size="sm"
                      >
                        {issue.status.replace("_", " ")}
                      </Badge>
                      <Badge variant="default" size="sm">
                        {issue.priority}
                      </Badge>
                    </div>
                    <p className="text-sm font-medium text-[var(--color-text-primary)] truncate">
                      {issue.title}
                    </p>
                  </div>
                  <span className="text-xs font-mono text-[var(--color-text-muted)] shrink-0">
                    {formatRelativeTime(issue.updatedAt)}
                  </span>
                </Link>
              );
            })}
          </div>
        </Card>
      )}
    </WorkspacePageLayout>
  );
}

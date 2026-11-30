"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { MessageSquare, Search } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/feedback/EmptyState";
import { Skeleton } from "@/components/feedback/Skeleton";
import {
  useWorkspaceData,
  WorkspacePageLayout,
} from "@/features/workspaces/components/WorkspacePageLayout";
import { formatRelativeTime } from "@/lib/utils";
import type { Discussion } from "@/types";

export default function WorkspaceDiscussionsPage() {
  const params = useParams();
  const workspaceId = params.workspaceId as string;
  const { data, isLoading, notFound } = useWorkspaceData(workspaceId);
  const [discussions, setDiscussions] = React.useState<Discussion[]>([]);
  const [discussionsLoading, setDiscussionsLoading] = React.useState(true);
  const [search, setSearch] = React.useState("");

  React.useEffect(() => {
    const controller = new AbortController();
    fetch("/api/discussion", { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : { discussions: [] }))
      .then((payload) => {
        const rows = (payload?.discussions ?? []) as Discussion[];
        setDiscussions(rows.filter((d) => d.workspaceId === workspaceId));
      })
      .catch(() => undefined)
      .finally(() => {
        if (!controller.signal.aborted) setDiscussionsLoading(false);
      });
    return () => controller.abort();
  }, [workspaceId]);

  const filtered = discussions.filter((d) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      d.title.toLowerCase().includes(q) ||
      d.content.toLowerCase().includes(q)
    );
  });

  return (
    <WorkspacePageLayout
      workspaceId={workspaceId}
      workspace={data?.workspace}
      isLoading={isLoading}
      notFound={notFound}
    >
      <div className="mb-6">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--color-text-muted)]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search workspace discussions..."
            className="input-base pl-10"
            aria-label="Search workspace discussions"
          />
        </div>
      </div>

      {discussionsLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="discussions"
          title="No discussions yet"
          description="Discussions started in this workspace's projects will appear here."
        />
      ) : (
        <Card>
          <div className="divide-y divide-[var(--color-border-primary)]">
            {filtered.map((discussion) => (
              <Link
                key={discussion.id}
                href={
                  discussion.projectId
                    ? `/workspaces/${workspaceId}/projects/${discussion.projectId}/discussions/${discussion.id}`
                    : `/discussions/${discussion.id}`
                }
                className="flex items-start justify-between gap-4 p-4 hover:bg-[var(--color-bg-tertiary)] transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant="info" size="sm">
                      {discussion.category}
                    </Badge>
                    {discussion.isPinned && (
                      <Badge variant="secondary" size="sm">
                        Pinned
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm font-medium text-[var(--color-text-primary)] truncate">
                    {discussion.title}
                  </p>
                  <p className="text-xs text-[var(--color-text-secondary)] line-clamp-1 mt-0.5">
                    {discussion.content}
                  </p>
                </div>
                <div className="flex items-center gap-3 text-xs font-mono text-[var(--color-text-muted)] shrink-0">
                  <span className="inline-flex items-center gap-1">
                    <MessageSquare className="h-3.5 w-3.5" />
                    {discussion.repliesCount}
                  </span>
                  <span>{formatRelativeTime(discussion.createdAt)}</span>
                </div>
              </Link>
            ))}
          </div>
        </Card>
      )}
    </WorkspacePageLayout>
  );
}

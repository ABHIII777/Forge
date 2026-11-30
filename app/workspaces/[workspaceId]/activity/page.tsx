"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { Skeleton } from "@/components/feedback/Skeleton";
import {
  useWorkspaceData,
  WorkspacePageLayout,
} from "@/features/workspaces/components/WorkspacePageLayout";
import { useActivity } from "@/hooks/useActivity";
import { formatRelativeTime } from "@/lib/utils";

export default function WorkspaceActivityPage() {
  const params = useParams();
  const workspaceId = params.workspaceId as string;
  const { data, isLoading, notFound } = useWorkspaceData(workspaceId);
  const {
    items: activities,
    loading: activityLoading,
    loadingMore,
    nextCursor,
    error,
    loadMore,
  } = useActivity(workspaceId ? { workspaceId, limit: 20 } : { limit: 20 });

  return (
    <WorkspacePageLayout
      workspaceId={workspaceId}
      workspace={data?.workspace}
      isLoading={isLoading}
      notFound={notFound}
      action={
        <Button
          variant="ghost"
          size="sm"
          onClick={() => window.location.reload()}
          disabled={activityLoading}
        >
          <RefreshCw
            className={`h-4 w-4 ${activityLoading ? "animate-spin" : ""}`}
          />
          Refresh
        </Button>
      }
    >
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
          Workspace Activity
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
          title="Could not load workspace activity"
          message={error}
          onRetry={() => window.location.reload()}
        />
      ) : activityLoading ? (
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
          title="No workspace activity yet"
          description="Activity across projects and team members in this workspace will appear here."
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
          {nextCursor && (
            <div className="border-t border-[var(--color-border-primary)] p-4 text-center">
              <Button
                variant="ghost"
                size="sm"
                onClick={loadMore}
                disabled={loadingMore}
              >
                {loadingMore ? "Loading…" : "Load more"}
              </Button>
            </div>
          )}
        </Card>
      )}
    </WorkspacePageLayout>
  );
}

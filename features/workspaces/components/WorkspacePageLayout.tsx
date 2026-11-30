"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FolderKanban, Users } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Skeleton } from "@/components/feedback/Skeleton";
import { workspaceNav } from "@/lib/constants/navigation";
import type { Project, User, Workspace } from "@/types";

export interface WorkspacePayload {
  workspace: Workspace;
  projects: Project[];
  members: User[];
}

export function useWorkspaceData(workspaceId: string) {
  const [data, setData] = React.useState<WorkspacePayload | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [notFound, setNotFound] = React.useState(false);

  React.useEffect(() => {
    if (!workspaceId) return;
    const controller = new AbortController();

    fetch(`/api/workspaces/${workspaceId}`, { signal: controller.signal })
      .then(async (res) => {
        if (res.status === 404) {
          setNotFound(true);
          return null;
        }
        if (!res.ok) throw new Error("Failed to load workspace");
        return (await res.json()) as WorkspacePayload;
      })
      .then((payload) => {
        if (payload?.workspace) {
          setData(payload);
        } else if (payload !== null) {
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
          setIsLoading(false);
        }
      });

    return () => controller.abort();
  }, [workspaceId]);

  return { data, setData, isLoading, notFound };
}

export function WorkspacePageLayout({
  workspaceId,
  workspace,
  isLoading,
  notFound,
  action,
  children,
}: {
  workspaceId: string;
  workspace: Workspace | null | undefined;
  isLoading: boolean;
  notFound: boolean;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  if (isLoading) {
    return (
      <AppShell>
        <div className="p-6 max-w-[1400px] mx-auto space-y-6">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </AppShell>
    );
  }

  if (notFound || !workspace) {
    return (
      <AppShell>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <h2 className="text-xl font-semibold text-[var(--color-text-primary)]">
              Workspace not found
            </h2>
            <p className="text-[var(--color-text-secondary)] mt-2">
              The workspace you are looking for does not exist.
            </p>
            <Link
              href="/dashboard"
              className="text-sm text-[var(--color-accent-primary)] hover:underline mt-2 inline-block"
            >
              Back to dashboard
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="p-6 max-w-[1400px] mx-auto">
        <div className="flex items-start justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">
              {workspace.name}
            </h1>
            {workspace.description && (
              <p className="text-[var(--color-text-secondary)] mt-1">
                {workspace.description}
              </p>
            )}
            <div className="flex items-center gap-4 mt-3 text-sm text-[var(--color-text-muted)]">
              <span className="flex items-center gap-1.5 font-mono">
                <Users className="h-4 w-4" />
                {workspace.memberCount ?? 0} members
              </span>
              <span className="flex items-center gap-1.5 font-mono">
                <FolderKanban className="h-4 w-4" />
                {workspace.projectCount ?? 0} projects
              </span>
            </div>
          </div>
          {action}
        </div>

        <nav
          className="flex items-center gap-1 mb-8 overflow-x-auto pb-2"
          aria-label="Workspace navigation"
        >
          {workspaceNav.map((item) => {
            const href = `/workspaces/${workspaceId}${item.href}`;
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

        {children}
      </div>
    </AppShell>
  );
}

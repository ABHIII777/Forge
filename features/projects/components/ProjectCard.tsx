"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CalendarDays,
  MoreHorizontal,
  Pencil,
  Trash2,
  Activity,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Progress } from "@/components/ui/Progress";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/DropdownMenu";
import { formatDate, formatRelativeTime } from "@/lib/utils";
import { PROJECT_STATUS_META } from "../lib/projectStatus";
import type { ProjectListItem } from "../types";

interface ProjectCardProps {
  project: ProjectListItem;
  isLive?: boolean;
  onEdit: (project: ProjectListItem) => void;
  onDelete: (project: ProjectListItem) => void;
}

export function ProjectCard({
  project,
  isLive = false,
  onEdit,
  onDelete,
}: ProjectCardProps) {
  const meta = PROJECT_STATUS_META[project.status];
  const href = `/workspaces/${project.workspaceId}/projects/${project.id}`;

  return (
    <Card
      variant="hover"
      className={
        isLive
          ? "h-full border-[var(--color-accent-secondary)]/70 p-5"
          : "h-full p-5"
      }
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="rounded-[var(--radius-sm)] border border-[var(--color-border-primary)] bg-[var(--color-bg-secondary)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--color-text-muted)]">
            {project.key || "—"}
          </span>
          <Badge variant={meta.variant} size="sm">
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: meta.dot }}
            />
            {meta.label}
          </Badge>
          {isLive && (
            <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wide text-[var(--color-accent-secondary)]">
              <Activity className="h-3 w-3" />
              Updated
            </span>
          )}
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="-mr-2 -mt-1 h-8 w-8 shrink-0 px-0"
              aria-label={`Actions for ${project.name}`}
            >
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem asChild>
              <Link href={href}>
                <ArrowUpRight className="mr-2 h-4 w-4" />
                Open project
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onEdit(project)}>
              <Pencil className="mr-2 h-4 w-4" />
              Edit project
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => onDelete(project)}
              className="text-[var(--color-status-error)] focus:text-[var(--color-status-error)]"
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Delete project
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <Link
        href={href}
        className="mt-4 block truncate text-base font-semibold text-[var(--color-text-primary)] transition-colors hover:text-[var(--color-accent-primary)]"
      >
        {project.name}
      </Link>

      <p className="mt-1 line-clamp-2 min-h-10 text-sm leading-5 text-[var(--color-text-secondary)]">
        {project.description?.trim() || "No description yet."}
      </p>

      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between gap-3">
          <span className="text-xs text-[var(--color-text-muted)]">
            Progress
          </span>
          <span className="font-mono text-xs text-[var(--color-text-secondary)]">
            {project.progress}%
          </span>
        </div>
        <Progress
          value={project.progress}
          aria-label={`${project.name} progress`}
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border-primary)] pt-3 text-xs text-[var(--color-text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <CalendarDays className="h-3.5 w-3.5" />
          Created {formatDate(project.createdAt)}
        </span>
        <span className="font-mono">
          Updated {formatRelativeTime(project.updatedAt)}
        </span>
      </div>
    </Card>
  );
}

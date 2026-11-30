import type { BadgeProps } from "@/components/ui/Badge";
import type { ProjectStatus } from "@/types";

export const PROJECT_STATUS_ORDER: ProjectStatus[] = [
  "planning",
  "active",
  "on_hold",
  "completed",
  "archived",
];

export const PROJECT_STATUS_META: Record<
  ProjectStatus,
  { label: string; variant: BadgeProps["variant"]; dot: string }
> = {
  planning: {
    label: "Planning",
    variant: "info",
    dot: "var(--color-status-info)",
  },
  active: {
    label: "Active",
    variant: "success",
    dot: "var(--color-status-success)",
  },
  on_hold: {
    label: "On hold",
    variant: "warning",
    dot: "var(--color-status-warning)",
  },
  completed: {
    label: "Completed",
    variant: "secondary",
    dot: "var(--color-accent-secondary)",
  },
  archived: {
    label: "Archived",
    variant: "default",
    dot: "var(--color-text-muted)",
  },
};

export function isProjectStatus(value: unknown): value is ProjectStatus {
  return (
    typeof value === "string" &&
    (PROJECT_STATUS_ORDER as string[]).includes(value)
  );
}

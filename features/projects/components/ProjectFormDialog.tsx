"use client";

import * as React from "react";
import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { useAppDispatch } from "@/lib/store/hooks";
import { PROJECT_STATUS_META, PROJECT_STATUS_ORDER } from "../lib/projectStatus";
import { createProject, updateProject } from "../store/projectsSlice";
import type {
  ProjectFormValues,
  ProjectListItem,
  WorkspaceOption,
} from "../types";
import type { ProjectStatus } from "@/types";

interface ProjectFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project: ProjectListItem | null;
  workspaces: WorkspaceOption[];
}

function generateKey(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0))
    .join("")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 6);
}

function initialValues(
  project: ProjectListItem | null,
  workspaces: WorkspaceOption[],
): ProjectFormValues {
  if (project) {
    return {
      name: project.name,
      key: project.key,
      description: project.description ?? "",
      status: project.status,
      progress: project.progress,
      workspaceId: project.workspaceId,
    };
  }

  return {
    name: "",
    key: "",
    description: "",
    status: "planning",
    progress: 0,
    workspaceId: workspaces[0]?.id ?? "",
  };
}

export function ProjectFormDialog({
  open,
  onOpenChange,
  project,
  workspaces,
}: ProjectFormDialogProps) {
  const dispatch = useAppDispatch();
  const [values, setValues] = React.useState<ProjectFormValues>(() =>
    initialValues(project, workspaces),
  );
  const [errors, setErrors] = React.useState<
    Partial<Record<keyof ProjectFormValues, string>>
  >({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const isEditing = Boolean(project);
  const selectedWorkspaceId =
    values.workspaceId || workspaces[0]?.id || "";

  const updateField = <K extends keyof ProjectFormValues>(
    field: K,
    value: ProjectFormValues[K],
  ) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleNameChange = (name: string) => {
    setValues((current) => {
      const keyWasGenerated =
        current.key === "" || current.key === generateKey(current.name);

      return {
        ...current,
        name,
        key: keyWasGenerated ? generateKey(name) : current.key,
      };
    });
    setErrors((current) => ({ ...current, name: undefined }));
  };

  const handleKeyChange = (key: string) => {
    updateField(
      "key",
      key.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6),
    );
  };

  const validate = () => {
    const next: Partial<Record<keyof ProjectFormValues, string>> = {};

    if (values.name.trim().length < 3) {
      next.name = "Name must be at least 3 characters.";
    }

    if (!/^[A-Z0-9]{2,6}$/.test(values.key)) {
      next.key = "Use 2 to 6 uppercase letters or numbers.";
    }

    const description = values.description.trim();
    if (description.length > 0 && description.length < 10) {
      next.description = "Add at least 10 characters or leave it empty.";
    }

    if (!isEditing && !selectedWorkspaceId) {
      next.workspaceId = "Create a workspace before adding a project.";
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validate()) return;

    setSaving(true);
    setFormError(null);

    const payload = {
      name: values.name.trim(),
      key: values.key,
      description: values.description.trim(),
      status: values.status,
      progress: values.progress,
    };

    try {
      if (project) {
        await dispatch(
          updateProject({ id: project.id, changes: payload }),
        ).unwrap();
      } else {
        await dispatch(
          createProject({ ...payload, workspaceId: selectedWorkspaceId }),
        ).unwrap();
      }

      onOpenChange(false);
    } catch (error) {
      setFormError(
        typeof error === "string"
          ? error
          : "Something went wrong. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit project" : "Create a new project"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update the project details and current status."
              : "Add a project to track its status and progress."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_120px]">
            <Input
              label="Project name"
              placeholder="Website redesign"
              value={values.name}
              onChange={(event) => handleNameChange(event.target.value)}
              error={errors.name}
              autoFocus
              required
            />
            <Input
              label="Key"
              placeholder="WEB"
              value={values.key}
              onChange={(event) => handleKeyChange(event.target.value)}
              className="font-mono uppercase"
              error={errors.key}
              maxLength={6}
              required
            />
          </div>

          <Textarea
            label="Description"
            placeholder="What is this project about?"
            value={values.description}
            onChange={(event) =>
              updateField("description", event.target.value)
            }
            error={errors.description}
            rows={3}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="project-status"
                className="mb-1.5 block text-sm font-medium text-[var(--color-text-primary)]"
              >
                Status
              </label>
              <select
                id="project-status"
                value={values.status}
                onChange={(event) =>
                  updateField(
                    "status",
                    event.target.value as ProjectStatus,
                  )
                }
                className="input-base"
              >
                {PROJECT_STATUS_ORDER.map((status) => (
                  <option key={status} value={status}>
                    {PROJECT_STATUS_META[status].label}
                  </option>
                ))}
              </select>
            </div>

            {isEditing ? (
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="project-progress"
                    className="text-sm font-medium text-[var(--color-text-primary)]"
                  >
                    Progress
                  </label>
                  <span className="font-mono text-xs text-[var(--color-text-muted)]">
                    {values.progress}%
                  </span>
                </div>
                <input
                  id="project-progress"
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={values.progress}
                  onChange={(event) =>
                    updateField("progress", Number(event.target.value))
                  }
                  className="h-9 w-full accent-[var(--color-accent-primary)]"
                />
              </div>
            ) : (
              <div>
                <label
                  htmlFor="project-workspace"
                  className="mb-1.5 block text-sm font-medium text-[var(--color-text-primary)]"
                >
                  Workspace
                </label>
                <select
                  id="project-workspace"
                  value={selectedWorkspaceId}
                  onChange={(event) =>
                    updateField("workspaceId", event.target.value)
                  }
                  className="input-base"
                  disabled={workspaces.length === 0}
                >
                  {workspaces.length === 0 ? (
                    <option value="">No workspaces available</option>
                  ) : (
                    workspaces.map((workspace) => (
                      <option key={workspace.id} value={workspace.id}>
                        {workspace.name}
                      </option>
                    ))
                  )}
                </select>
                {errors.workspaceId && (
                  <p
                    className="mt-1.5 text-sm text-[var(--color-status-error)]"
                    role="alert"
                  >
                    {errors.workspaceId}
                  </p>
                )}
              </div>
            )}
          </div>

          {formError && (
            <p
              className="rounded-[var(--radius-md)] border border-[var(--color-status-error)]/40 bg-[var(--color-status-error)]/10 px-3 py-2 text-sm text-[var(--color-status-error)]"
              role="alert"
            >
              {formError}
            </p>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              {isEditing ? "Save changes" : "Create project"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

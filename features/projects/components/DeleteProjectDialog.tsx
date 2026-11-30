"use client";

import * as React from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import { useAppDispatch } from "@/lib/store/hooks";
import { deleteProject } from "../store/projectsSlice";
import type { ProjectListItem } from "../types";

interface DeleteProjectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project: ProjectListItem | null;
}

export function DeleteProjectDialog({
  open,
  onOpenChange,
  project,
}: DeleteProjectDialogProps) {
  const dispatch = useAppDispatch();
  const [deleting, setDeleting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleDelete = async () => {
    if (!project) return;

    setDeleting(true);
    setError(null);

    try {
      await dispatch(deleteProject(project.id)).unwrap();
      onOpenChange(false);
    } catch (reason) {
      setError(
        typeof reason === "string"
          ? reason
          : "Could not delete the project. Please try again.",
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-status-error)]/15 text-[var(--color-status-error)]">
              <AlertTriangle className="h-4 w-4" />
            </span>
            Delete project
          </DialogTitle>
          <DialogDescription>
            This permanently removes{" "}
            <span className="font-semibold text-[var(--color-text-primary)]">
              {project?.name}
            </span>{" "}
            and its related data. This action cannot be undone.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <p
            className="rounded-[var(--radius-md)] border border-[var(--color-status-error)]/40 bg-[var(--color-status-error)]/10 px-3 py-2 text-sm text-[var(--color-status-error)]"
            role="alert"
          >
            {error}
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
          <Button
            type="button"
            variant="danger"
            loading={deleting}
            onClick={handleDelete}
          >
            Delete project
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

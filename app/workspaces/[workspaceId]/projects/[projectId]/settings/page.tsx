"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, usePathname, useRouter } from "next/navigation";
import { Save, Trash2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Skeleton } from "@/components/feedback/Skeleton";
import { projectNav } from "@/lib/constants/navigation";
import {
  PROJECT_STATUS_META,
  PROJECT_STATUS_ORDER,
} from "@/features/projects/lib/projectStatus";
import type { Project, ProjectStatus } from "@/types";

export default function ProjectSettingsPage() {
  const params = useParams();
  const pathname = usePathname();
  const router = useRouter();
  const workspaceId = params.workspaceId as string;
  const projectId = params.projectId as string;

  const [project, setProject] = React.useState<Project | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [notFound, setNotFound] = React.useState(false);

  const [name, setName] = React.useState("");
  const [key, setKey] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [status, setStatus] = React.useState<ProjectStatus>("planning");
  const [progress, setProgress] = React.useState(0);

  const [isSaving, setIsSaving] = React.useState(false);
  const [saveError, setSaveError] = React.useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = React.useState(false);

  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [isDeleting, setIsDeleting] = React.useState(false);
  const [deleteError, setDeleteError] = React.useState<string | null>(null);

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
        const row = (data?.project ?? null) as Project | null;
        if (!row) {
          if (data !== null) setNotFound(true);
          return;
        }
        setProject(row);
        setName(row.name);
        setKey(row.key);
        setDescription(row.description ?? "");
        setStatus(row.status);
        setProgress(row.progress);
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
  }, [projectId]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveError(null);
    setSaveSuccess(false);

    try {
      const res = await fetch(`/api/projects/${projectId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          key: key.trim().toUpperCase(),
          description: description.trim() || null,
          status,
          progress: Math.min(100, Math.max(0, Math.round(progress))),
        }),
      });

      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setSaveError(
          (body as { error?: string })?.error ?? "Failed to update project",
        );
        return;
      }

      if (body?.project) {
        setProject(body.project as Project);
      }
      setSaveSuccess(true);
    } catch {
      setSaveError("Network error while saving settings");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    setDeleteError(null);

    try {
      const res = await fetch(`/api/projects/${projectId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setDeleteError(
          (body as { error?: string })?.error ?? "Failed to delete project",
        );
        return;
      }
      router.push("/projects");
    } catch {
      setDeleteError("Network error while deleting project");
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return (
      <AppShell>
        <div className="p-6 max-w-[1400px] mx-auto space-y-4">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-72 w-full" />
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

        <div className="max-w-2xl space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>General Settings</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSave} className="space-y-4">
                {saveError && (
                  <div className="rounded-[var(--radius-md)] border border-[var(--color-status-error)]/40 bg-[var(--color-status-error)]/10 px-3 py-2 text-sm text-[var(--color-status-error)]">
                    {saveError}
                  </div>
                )}
                {saveSuccess && (
                  <div className="rounded-[var(--radius-md)] border border-[var(--color-status-success)]/40 bg-[var(--color-status-success)]/10 px-3 py-2 text-sm text-[var(--color-status-success)]">
                    Project settings saved.
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <Input
                      label="Project name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                  <Input
                    label="Project key"
                    value={key}
                    onChange={(e) => setKey(e.target.value.toUpperCase())}
                    required
                    maxLength={10}
                  />
                </div>

                <Textarea
                  label="Description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  placeholder="Describe this project's goals and scope..."
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="project-status"
                      className="block text-sm font-medium text-[var(--color-text-primary)] mb-1.5"
                    >
                      Status
                    </label>
                    <select
                      id="project-status"
                      value={status}
                      onChange={(e) =>
                        setStatus(e.target.value as ProjectStatus)
                      }
                      className="input-base w-full"
                    >
                      {PROJECT_STATUS_ORDER.map((s) => (
                        <option key={s} value={s}>
                          {PROJECT_STATUS_META[s].label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="project-progress"
                      className="block text-sm font-medium text-[var(--color-text-primary)] mb-1.5"
                    >
                      Progress ({progress}%)
                    </label>
                    <input
                      id="project-progress"
                      type="range"
                      min={0}
                      max={100}
                      value={progress}
                      onChange={(e) => setProgress(Number(e.target.value))}
                      className="w-full accent-[var(--color-accent-primary)] mt-2"
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <Button type="submit" variant="primary" disabled={isSaving}>
                    <Save className="h-4 w-4" />
                    {isSaving ? "Saving…" : "Save changes"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card className="border-[var(--color-status-error)]/40">
            <CardHeader>
              <CardTitle className="text-[var(--color-status-error)]">
                Danger Zone
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-[var(--color-text-secondary)]">
                Permanently delete this project and all of its issues and
                discussions. This action cannot be undone.
              </p>

              {deleteError && (
                <div className="rounded-[var(--radius-md)] border border-[var(--color-status-error)]/40 bg-[var(--color-status-error)]/10 px-3 py-2 text-sm text-[var(--color-status-error)]">
                  {deleteError}
                </div>
              )}

              {!confirmDelete ? (
                <Button
                  variant="danger"
                  onClick={() => setConfirmDelete(true)}
                >
                  <Trash2 className="h-4 w-4" />
                  Delete project
                </Button>
              ) : (
                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    variant="danger"
                    onClick={handleDelete}
                    disabled={isDeleting}
                  >
                    {isDeleting ? "Deleting…" : "Confirm delete project"}
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => setConfirmDelete(false)}
                    disabled={isDeleting}
                  >
                    Cancel
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}

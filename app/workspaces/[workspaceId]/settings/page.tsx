"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import {
  useWorkspaceData,
  WorkspacePageLayout,
} from "@/features/workspaces/components/WorkspacePageLayout";
import type { Workspace } from "@/types";

export default function WorkspaceSettingsPage() {
  const params = useParams();
  const router = useRouter();
  const workspaceId = params.workspaceId as string;
  const { data, setData, isLoading, notFound } = useWorkspaceData(workspaceId);

  const [name, setName] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [initializedFor, setInitializedFor] = React.useState<string | null>(
    null,
  );

  const [isSaving, setIsSaving] = React.useState(false);
  const [saveError, setSaveError] = React.useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = React.useState(false);

  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [isDeleting, setIsDeleting] = React.useState(false);
  const [deleteError, setDeleteError] = React.useState<string | null>(null);

  if (data?.workspace && initializedFor !== data.workspace.id) {
    setInitializedFor(data.workspace.id);
    setName(data.workspace.name);
    setSlug(data.workspace.slug);
    setDescription(data.workspace.description ?? "");
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveError(null);
    setSaveSuccess(false);

    try {
      const res = await fetch(`/api/workspaces/${workspaceId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          slug: slug.trim().toLowerCase(),
          description: description.trim() || null,
        }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setSaveError(
          (body as { error?: string })?.error ?? "Failed to update workspace",
        );
        return;
      }

      if (body?.workspace && data) {
        setData({
          ...data,
          workspace: { ...data.workspace, ...(body.workspace as Workspace) },
        });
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
      const res = await fetch(`/api/workspaces/${workspaceId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setDeleteError(
          (body as { error?: string })?.error ?? "Failed to delete workspace",
        );
        return;
      }
      router.push("/dashboard");
    } catch {
      setDeleteError("Network error while deleting workspace");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <WorkspacePageLayout
      workspaceId={workspaceId}
      workspace={data?.workspace}
      isLoading={isLoading}
      notFound={notFound}
    >
      <div className="max-w-2xl space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Workspace Settings</CardTitle>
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
                  Workspace settings saved.
                </div>
              )}

              <Input
                label="Workspace name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />

              <Input
                label="Workspace slug"
                value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase())}
                required
              />

              <Textarea
                label="Description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                placeholder="Describe this workspace..."
              />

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
              Permanently delete this workspace and all of its projects, issues,
              and discussions. This action cannot be undone.
            </p>

            {deleteError && (
              <div className="rounded-[var(--radius-md)] border border-[var(--color-status-error)]/40 bg-[var(--color-status-error)]/10 px-3 py-2 text-sm text-[var(--color-status-error)]">
                {deleteError}
              </div>
            )}

            {!confirmDelete ? (
              <Button variant="danger" onClick={() => setConfirmDelete(true)}>
                <Trash2 className="h-4 w-4" />
                Delete workspace
              </Button>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  variant="danger"
                  onClick={handleDelete}
                  disabled={isDeleting}
                >
                  {isDeleting ? "Deleting…" : "Confirm delete workspace"}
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
    </WorkspacePageLayout>
  );
}

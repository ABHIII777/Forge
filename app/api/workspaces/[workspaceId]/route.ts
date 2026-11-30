import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { project, user, workspace, workspaceMember } from "@/db/schema";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ workspaceId: string }> },
) {
  const { workspaceId } = await params;
  const check = z.string().uuid().safeParse(workspaceId);
  if (!check.success) {
    return NextResponse.json({ error: "Invalid workspaceId" }, { status: 400 });
  }

  try {
    const [ws] = await db
      .select()
      .from(workspace)
      .where(eq(workspace.id, check.data))
      .limit(1);

    if (!ws) {
      return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
    }

    const [projects, memberRows] = await Promise.all([
      db.query.project.findMany({
        where: eq(project.workspaceId, check.data),
        orderBy: (p, { desc }) => [desc(p.createdAt)],
      }),
      db
        .select({
          id: user.id,
          displayName: user.displayName,
          username: user.username,
          avatarUrl: user.avatarUrl,
          isOnline: user.isOnline,
          role: workspaceMember.role,
        })
        .from(workspaceMember)
        .innerJoin(user, eq(workspaceMember.userId, user.id))
        .where(eq(workspaceMember.workspaceId, check.data)),
    ]);

    return NextResponse.json(
      {
        workspace: {
          ...ws,
          memberCount: memberRows.length,
          projectCount: projects.length,
        },
        projects,
        members: memberRows,
      },
      { status: 200 },
    );
  } catch (err) {
    console.error("Failed to load workspace:", err);
    return NextResponse.json(
      { error: "Failed to load workspace" },
      { status: 500 },
    );
  }
}

const updateWorkspaceSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(60)
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase alphanumeric with hyphens")
    .optional(),
  description: z.string().max(500).nullable().optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ workspaceId: string }> },
) {
  const { workspaceId } = await params;
  const check = z.string().uuid().safeParse(workspaceId);
  if (!check.success) {
    return NextResponse.json({ error: "Invalid workspaceId" }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  const parsed = updateWorkspaceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 },
    );
  }

  try {
    const [updated] = await db
      .update(workspace)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(workspace.id, check.data))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
    }

    return NextResponse.json({ workspace: updated }, { status: 200 });
  } catch (err) {
    console.error("Failed to update workspace:", err);
    return NextResponse.json(
      { error: "Failed to update workspace" },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ workspaceId: string }> },
) {
  const { workspaceId } = await params;
  const check = z.string().uuid().safeParse(workspaceId);
  if (!check.success) {
    return NextResponse.json({ error: "Invalid workspaceId" }, { status: 400 });
  }

  try {
    const [deleted] = await db
      .delete(workspace)
      .where(eq(workspace.id, check.data))
      .returning({ id: workspace.id });

    if (!deleted) {
      return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
    }

    return NextResponse.json({ id: deleted.id }, { status: 200 });
  } catch (err) {
    console.error("Failed to delete workspace:", err);
    return NextResponse.json(
      { error: "Failed to delete workspace" },
      { status: 500 },
    );
  }
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { issue, project, projectMember } from "@/db/schema";
import { updateProjectSchema } from "@/lib/validators";
import { logActivity } from "@/lib/activity";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ projectId: string }> },
) {
  const { projectId } = await params;
  const check = z.string().uuid().safeParse(projectId);
  if (!check.success) {
    return NextResponse.json({ error: "Invalid projectId" }, { status: 400 });
  }

  try {
    const row = await db.query.project.findFirst({
      where: eq(project.id, check.data),
    });
    if (!row) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const issues = await db.query.issue.findMany({
      where: eq(issue.projectId, check.data),
      orderBy: (i, { asc }) => [asc(i.number)],
      limit: 50,
    });

    const members = await db
      .select({ userId: projectMember.userId })
      .from(projectMember)
      .where(eq(projectMember.projectId, check.data));

    const open = issues.filter((i) => i.status !== "done").length;

    return NextResponse.json(
      {
        project: row,
        issues,
        counts: { open, total: issues.length, members: members.length },
      },
      { status: 200 },
    );
  } catch {
    return NextResponse.json({ error: "Failed to load project" }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ projectId: string }> },
) {
  const { projectId } = await params;
  const check = z.string().uuid().safeParse(projectId);
  if (!check.success) {
    return NextResponse.json({ error: "Invalid projectId" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = updateProjectSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const [existing] = await db
    .select()
    .from(project)
    .where(eq(project.id, check.data))
    .limit(1);

  if (!existing) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  try {
    const [updated] = await db
      .update(project)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(project.id, check.data))
      .returning();

    try {
      await logActivity(db, {
        projectId: updated.id,
        userId: updated.ownerId,
        type: "project.updated",
        description: `updated project ${updated.name}`,
        metadata: {
          projectId: updated.id,
          fields: Object.keys(parsed.data),
        },
      });
    } catch (err) {
      console.error("Failed to log activity for project update", err);
    }

    const wsPort = process.env.WS_PORT ?? "3001";
    void fetch(`http://localhost:${wsPort}/broadcast`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        projectId: updated.id,
        status: updated.status,
        progress: updated.progress,
        updatedAt: updated.updatedAt.toISOString(),
      }),
      signal: AbortSignal.timeout(500),
    }).catch(() => undefined);

    return NextResponse.json({ project: updated }, { status: 200 });
  } catch (e) {
    if (pgErrorCode(e) === "23505") {
      return NextResponse.json({ error: "Project key already exists" }, { status: 409 });
    }
    throw e;
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ projectId: string }> },
) {
  const { projectId } = await params;
  const check = z.string().uuid().safeParse(projectId);
  if (!check.success) {
    return NextResponse.json({ error: "Invalid projectId" }, { status: 400 });
  }

  try {
    const [deleted] = await db
      .delete(project)
      .where(eq(project.id, check.data))
      .returning({ id: project.id });

    if (!deleted) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    return NextResponse.json({ id: deleted.id }, { status: 200 });
  } catch {
    return NextResponse.json({ error: "Failed to delete project" }, { status: 500 });
  }
}

function pgErrorCode(e: unknown): string | undefined {
  if (typeof e !== "object" || e === null) return undefined;
  const rec = e as Record<string, unknown>;
  if (typeof rec.code === "string") return rec.code;
  const cause = rec.cause;
  if (typeof cause === "object" && cause !== null && typeof (cause as Record<string, unknown>).code === "string") {
    return (cause as Record<string, unknown>).code as string;
  }
  return undefined;
}

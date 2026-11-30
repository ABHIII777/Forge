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

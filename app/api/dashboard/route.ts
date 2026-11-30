import { NextResponse } from "next/server";
import { and, count, desc, eq, inArray, ne } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import {
  issue,
  project,
  projectMember,
  user,
  workspace,
  workspaceMember,
} from "@/db/schema";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const rawWorkspaceId = searchParams.get("workspaceId");

  if (rawWorkspaceId && rawWorkspaceId !== "all") {
    const check = z.string().uuid().safeParse(rawWorkspaceId);
    if (!check.success) {
      return NextResponse.json(
        { error: "Invalid workspaceId" },
        { status: 400 },
      );
    }
  }

  try {
    // TODO(auth): scope everything to the signed-in user instead of the first user.
    const [me] = await db
      .select({
        id: user.id,
        displayName: user.displayName,
        username: user.username,
        email: user.email,
        avatarUrl: user.avatarUrl,
        role: user.role,
        isOnline: user.isOnline,
      })
      .from(user)
      .limit(1);
    if (!me) {
      return NextResponse.json({ error: "No users exist" }, { status: 404 });
    }

    const workspaces = await db
      .select({ id: workspace.id, name: workspace.name, slug: workspace.slug })
      .from(workspace)
      .orderBy(workspace.createdAt);

    const activeWorkspaceId =
      rawWorkspaceId === "all"
        ? null
        : rawWorkspaceId ?? workspaces[0]?.id ?? null;

    const workspaceProjectsRaw = await db
      .select()
      .from(project)
      .where(
        activeWorkspaceId
          ? eq(project.workspaceId, activeWorkspaceId)
          : undefined,
      )
      .orderBy(desc(project.updatedAt));

    const projectIds = workspaceProjectsRaw.map((p) => p.id);

    const recentProjects = await Promise.all(
      workspaceProjectsRaw.map(async (p) => {
        const [[open], [members], [total]] = await Promise.all([
          db
            .select({ value: count() })
            .from(issue)
            .where(and(eq(issue.projectId, p.id), ne(issue.status, "done"))),
          db
            .select({ value: count() })
            .from(projectMember)
            .where(eq(projectMember.projectId, p.id)),
          db
            .select({ value: count() })
            .from(issue)
            .where(eq(issue.projectId, p.id)),
        ]);
        return {
          ...p,
          openIssueCount: open.value,
          memberCount: members.value,
          issueCount: total.value,
        };
      }),
    );

    const activeProjectsCount = workspaceProjectsRaw.filter(
      (p) => p.status === "active",
    ).length;

    let openIssuesCount = 0;
    let assignedToMeCount = 0;
    let pendingReviewsCount = 0;

    if (!activeWorkspaceId) {
      const [[openIssues], [assignedToMe], [pendingReviews]] =
        await Promise.all([
          db
            .select({ value: count() })
            .from(issue)
            .where(ne(issue.status, "done")),
          db
            .select({ value: count() })
            .from(issue)
            .where(and(eq(issue.assigneeId, me.id), ne(issue.status, "done"))),
          db
            .select({ value: count() })
            .from(issue)
            .where(eq(issue.status, "review")),
        ]);
      openIssuesCount = openIssues.value;
      assignedToMeCount = assignedToMe.value;
      pendingReviewsCount = pendingReviews.value;
    } else if (projectIds.length > 0) {
      const [[openIssues], [assignedToMe], [pendingReviews]] =
        await Promise.all([
          db
            .select({ value: count() })
            .from(issue)
            .where(
              and(
                inArray(issue.projectId, projectIds),
                ne(issue.status, "done"),
              ),
            ),
          db
            .select({ value: count() })
            .from(issue)
            .where(
              and(
                inArray(issue.projectId, projectIds),
                eq(issue.assigneeId, me.id),
                ne(issue.status, "done"),
              ),
            ),
          db
            .select({ value: count() })
            .from(issue)
            .where(
              and(
                inArray(issue.projectId, projectIds),
                eq(issue.status, "review"),
              ),
            ),
        ]);
      openIssuesCount = openIssues.value;
      assignedToMeCount = assignedToMe.value;
      pendingReviewsCount = pendingReviews.value;
    }

    const assignedIssues =
      activeWorkspaceId && projectIds.length === 0
        ? []
        : await db
            .select({
              id: issue.id,
              number: issue.number,
              title: issue.title,
              status: issue.status,
              priority: issue.priority,
              projectId: issue.projectId,
              reporterId: issue.reporterId,
              updatedAt: issue.updatedAt,
              projectKey: project.key,
              projectName: project.name,
              workspaceId: project.workspaceId,
            })
            .from(issue)
            .innerJoin(project, eq(issue.projectId, project.id))
            .where(
              activeWorkspaceId
                ? eq(project.workspaceId, activeWorkspaceId)
                : undefined,
            )
            .orderBy(desc(issue.updatedAt))
            .limit(12);

    const onlineUsers = activeWorkspaceId
      ? await db
          .select({
            id: user.id,
            displayName: user.displayName,
            username: user.username,
            avatarUrl: user.avatarUrl,
            role: user.role,
            isOnline: user.isOnline,
          })
          .from(workspaceMember)
          .innerJoin(user, eq(workspaceMember.userId, user.id))
          .where(eq(workspaceMember.workspaceId, activeWorkspaceId))
          .limit(12)
      : await db
          .select({
            id: user.id,
            displayName: user.displayName,
            username: user.username,
            avatarUrl: user.avatarUrl,
            role: user.role,
            isOnline: user.isOnline,
          })
          .from(user)
          .where(eq(user.isOnline, true))
          .limit(8);

    const teamOnlineCount = onlineUsers.filter((u) => u.isOnline).length;

    return NextResponse.json(
      {
        user: me,
        selectedWorkspaceId: activeWorkspaceId,
        stats: {
          activeProjects: activeProjectsCount,
          openIssues: openIssuesCount,
          assignedToMe: assignedToMeCount,
          teamOnline: teamOnlineCount,
          pendingReviews: pendingReviewsCount,
        },
        workspaces,
        recentProjects,
        assignedIssues,
        onlineUsers,
      },
      { status: 200 },
    );
  } catch (err) {
    console.error("Failed to load dashboard", err);
    return NextResponse.json(
      { error: "Failed to load dashboard" },
      { status: 500 },
    );
  }
}

import { NextResponse } from "next/server";
import { eq, ilike, or } from "drizzle-orm";
import { db } from "@/lib/db";
import { discussion, issue, project, user } from "@/db/schema";

interface SearchResultItem {
  id: string;
  type: "project" | "issue" | "discussion" | "user";
  title: string;
  subtitle: string;
  url: string;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") ?? "").trim();

  if (!q) {
    return NextResponse.json({ results: [] }, { status: 200 });
  }

  const pattern = `%${q}%`;

  try {
    const [projects, issues, discussions, users] = await Promise.all([
      db
        .select({
          id: project.id,
          workspaceId: project.workspaceId,
          name: project.name,
          key: project.key,
          status: project.status,
        })
        .from(project)
        .where(or(ilike(project.name, pattern), ilike(project.key, pattern)))
        .limit(5),
      db
        .select({
          id: issue.id,
          projectId: issue.projectId,
          number: issue.number,
          title: issue.title,
          status: issue.status,
          projectKey: project.key,
          workspaceId: project.workspaceId,
        })
        .from(issue)
        .innerJoin(project, eq(issue.projectId, project.id))
        .where(ilike(issue.title, pattern))
        .limit(5),
      db
        .select({
          id: discussion.id,
          workspaceId: discussion.workspaceId,
          projectId: discussion.projectId,
          title: discussion.title,
          category: discussion.category,
        })
        .from(discussion)
        .where(ilike(discussion.title, pattern))
        .limit(5),
      db
        .select({
          id: user.id,
          displayName: user.displayName,
          username: user.username,
        })
        .from(user)
        .where(
          or(
            ilike(user.displayName, pattern),
            ilike(user.username, pattern),
          ),
        )
        .limit(5),
    ]);

    const results: SearchResultItem[] = [
      ...projects.map((p) => ({
        id: p.id,
        type: "project" as const,
        title: p.name,
        subtitle: `${p.key} · ${p.status.replace("_", " ")}`,
        url: `/workspaces/${p.workspaceId}/projects/${p.id}`,
      })),
      ...issues.map((i) => ({
        id: i.id,
        type: "issue" as const,
        title: i.title,
        subtitle: `${i.projectKey}-${i.number} · ${i.status.replace("_", " ")}`,
        url: `/workspaces/${i.workspaceId}/projects/${i.projectId}/issues/${i.id}`,
      })),
      ...discussions.map((d) => ({
        id: d.id,
        type: "discussion" as const,
        title: d.title,
        subtitle: d.category,
        url: d.projectId
          ? `/workspaces/${d.workspaceId}/projects/${d.projectId}/discussions/${d.id}`
          : `/discussions/${d.id}`,
      })),
      ...users.map((u) => ({
        id: u.id,
        type: "user" as const,
        title: u.displayName,
        subtitle: `@${u.username}`,
        url: "/team",
      })),
    ];

    return NextResponse.json({ results }, { status: 200 });
  } catch (err) {
    console.error("Global search failed:", err);
    return NextResponse.json({ error: "Search failed" }, { status: 500 });
  }
}

"use client";

import * as React from "react";
import Link from "next/link";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Avatar } from "@/components/ui/Avatar";
import { Separator } from "@/components/ui/Separator";
import { AppShell } from "@/components/layout/AppShell";
import { formatDate, formatRelativeTime } from "@/lib/utils";
import type { Issue, Project, User } from "@/types";
import { useActivity } from "@/hooks/useActivity";
import { ExternalLink, Globe, Calendar } from "lucide-react";

export default function ProfilePage() {
  const [user, setUser] = React.useState<User | null>(null);
  const [userProjects, setUserProjects] = React.useState<Project[]>([]);
  const [issues, setIssues] = React.useState<Issue[]>([]);
  const { items: activities } = useActivity({ limit: 5 });

  React.useEffect(() => {
    const controller = new AbortController();

    Promise.all([
      fetch("/api/users/me", { signal: controller.signal }).then((r) =>
        r.ok ? r.json() : null,
      ),
      fetch("/api/projects", { signal: controller.signal }).then((r) =>
        r.ok ? r.json() : null,
      ),
      fetch("/api/issues", { signal: controller.signal }).then((r) =>
        r.ok ? r.json() : null,
      ),
    ])
      .then(([userData, projectsData, issuesData]) => {
        if (userData?.user) setUser(userData.user as User);
        if (Array.isArray(projectsData?.projects)) {
          setUserProjects(projectsData.projects as Project[]);
        }
        if (Array.isArray(issuesData?.issues)) {
          setIssues(issuesData.issues as Issue[]);
        }
      })
      .catch(() => undefined);

    return () => controller.abort();
  }, []);

  const closedIssuesCount = issues.filter((i) => i.status === "done").length;

  return (
    <AppShell>
      <div className="p-6 max-w-[1400px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Profile Card */}
          <div className="lg:col-span-1">
            <Card>
              <CardContent className="text-center">
                <Avatar name={user?.displayName} size="xl" className="mx-auto" />
                <h1 className="text-xl font-bold text-[var(--color-text-primary)] mt-4">{user?.displayName ?? "Not signed in"}</h1>
                <p className="text-sm text-[var(--color-text-muted)] font-mono">@{user?.username ?? "-"}</p>
                {user?.bio && <p className="text-sm text-[var(--color-text-secondary)] mt-2">{user.bio}</p>}
                <div className="flex items-center justify-center gap-4 mt-4 text-sm text-[var(--color-text-muted)]">
                  <span className="flex items-center gap-1"><Calendar className="h-4 w-4" />Joined {user ? formatDate(user.createdAt) : "-"}</span>
                </div>
                <div className="flex items-center justify-center gap-3 mt-4">
                  <Button variant="ghost" size="sm" aria-label="GitHub"><ExternalLink className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="sm" aria-label="Social"><ExternalLink className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="sm" aria-label="Website"><Globe className="h-4 w-4" /></Button>
                </div>
                <Link href="/settings" className="block mt-4">
                  <Button variant="secondary" className="w-full">Edit Profile</Button>
                </Link>
              </CardContent>
            </Card>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <Card className="p-4 text-center">
                <p className="text-2xl font-bold font-mono text-[var(--color-text-primary)]">{userProjects.length}</p>
                <p className="text-xs text-[var(--color-text-muted)]">Projects</p>
              </Card>
              <Card className="p-4 text-center">
                <p className="text-2xl font-bold font-mono text-[var(--color-text-primary)]">{closedIssuesCount}</p>
                <p className="text-xs text-[var(--color-text-muted)]">Issues Closed</p>
              </Card>
              <Card className="p-4 text-center">
                <p className="text-2xl font-bold font-mono text-[var(--color-text-primary)]">{issues.length}</p>
                <p className="text-xs text-[var(--color-text-muted)]">Total Issues</p>
              </Card>
              <Card className="p-4 text-center">
                <p className="text-2xl font-bold font-mono text-[var(--color-text-primary)]">{activities.length}</p>
                <p className="text-xs text-[var(--color-text-muted)]">Recent Activity</p>
              </Card>
            </div>

            {/* Projects */}
            <Card>
              <CardHeader>
                <CardTitle>Projects</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {userProjects.length === 0 ? (
                    <p className="text-sm text-[var(--color-text-muted)]">No projects yet.</p>
                  ) : (
                    userProjects.map((project) => (
                      <Link
                        key={project.id}
                        href={`/workspaces/${project.workspaceId}/projects/${project.id}`}
                        className="flex items-center gap-4 p-3 bg-[var(--color-bg-tertiary)] rounded-[var(--radius-md)] border-2 border-[var(--color-border-primary)] hover:border-[var(--color-border-secondary)] transition-colors"
                      >
                        <div className="w-10 h-10 rounded-[var(--radius-md)] bg-[var(--color-accent-primary-muted)] flex items-center justify-center">
                          <span className="text-sm font-bold font-mono text-[var(--color-accent-primary)]">{project.key}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-[var(--color-text-primary)]">{project.name}</p>
                          <p className="text-xs text-[var(--color-text-muted)]">{project.progress}% complete</p>
                        </div>
                        <Badge variant={project.status === "active" ? "success" : "info"} size="sm">{project.status.replace("_", " ")}</Badge>
                      </Link>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Recent Activity */}
            <Card>
              <CardHeader>
                <CardTitle>Recent Activity</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {activities.length === 0 ? (
                    <p className="text-sm text-[var(--color-text-muted)]">No recent activity.</p>
                  ) : (
                    activities.map((activity, idx) => (
                      <React.Fragment key={activity.id}>
                        {idx > 0 && <Separator />}
                        <div className="flex items-start gap-3">
                          <Avatar name={activity.user?.displayName} size="sm" />
                          <div>
                            <p className="text-sm text-[var(--color-text-primary)]">
                              <span className="font-medium">{activity.user?.displayName ?? "Someone"}</span>{" "}
                              {activity.description}
                            </p>
                            <p className="text-xs text-[var(--color-text-muted)] font-mono">
                              {formatRelativeTime(activity.createdAt)}
                            </p>
                          </div>
                        </div>
                      </React.Fragment>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
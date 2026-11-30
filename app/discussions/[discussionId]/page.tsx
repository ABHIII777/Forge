"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Eye, Lock, MessageCircle, Pin, Send } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Textarea } from "@/components/ui/Textarea";
import { Skeleton } from "@/components/feedback/Skeleton";
import { formatRelativeTime } from "@/lib/utils";
import type { Discussion, DiscussionReply, User as AppUser } from "@/types";

export default function GlobalDiscussionDetailPage() {
  const params = useParams();
  const discussionId = params.discussionId as string;

  const [discussion, setDiscussion] = React.useState<Discussion | null>(null);
  const [replies, setReplies] = React.useState<DiscussionReply[]>([]);
  const [usersById, setUsersById] = React.useState<Record<string, AppUser>>({});
  const [isLoading, setIsLoading] = React.useState(Boolean(discussionId));
  const [notFound, setNotFound] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [replyContent, setReplyContent] = React.useState("");
  const [isReplying, setIsReplying] = React.useState(false);
  const [replyError, setReplyError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!discussionId) return;
    const controller = new AbortController();

    fetch(`/api/discussion/${discussionId}`, { signal: controller.signal })
      .then((res) => {
        if (res.status === 404) {
          setNotFound(true);
          return null;
        }
        if (!res.ok) throw new Error("Failed to load discussion");
        return res.json();
      })
      .then((data) => {
        if (!data) return;
        setDiscussion((data?.discussion ?? null) as Discussion | null);
        setReplies((data?.replies ?? []) as DiscussionReply[]);
        if (!data?.discussion) setNotFound(true);
      })
      .catch((err) => {
        if (err?.name === "AbortError") return;
        setError("Failed to load discussion");
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => controller.abort();
  }, [discussionId]);

  React.useEffect(() => {
    const controller = new AbortController();
    fetch("/api/users", { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : { users: [] }))
      .then((data) => {
        const rows = (data.users ?? []) as AppUser[];
        setUsersById(Object.fromEntries(rows.map((u) => [u.id, u])));
      })
      .catch(() => undefined);

    return () => controller.abort();
  }, []);

  const handleReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyContent.trim() || isReplying) return;
    setIsReplying(true);
    setReplyError(null);

    try {
      const res = await fetch(`/api/discussion/${discussionId}/replies`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: replyContent.trim() }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setReplyError(
          (body as { error?: string })?.error ?? "Failed to post reply",
        );
        return;
      }
      if (body?.reply) {
        setReplies((prev) => [...prev, body.reply as DiscussionReply]);
      }
      setReplyContent("");
    } catch {
      setReplyError("Network error while posting reply");
    } finally {
      setIsReplying(false);
    }
  };

  if (isLoading) {
    return (
      <AppShell>
        <div className="p-6 max-w-4xl mx-auto space-y-4">
          <Skeleton className="h-6 w-36" />
          <Skeleton className="h-44 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      </AppShell>
    );
  }

  if (notFound || !discussion) {
    return (
      <AppShell>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <h2 className="text-xl font-semibold text-[var(--color-text-primary)]">
              Discussion not found
            </h2>
            <p className="text-[var(--color-text-secondary)] mt-2">
              {error ?? "The discussion you are looking for does not exist."}
            </p>
            <Link
              href="/discussions"
              className="text-sm text-[var(--color-accent-primary)] hover:underline mt-3 inline-block"
            >
              Back to discussions
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  const author = usersById[discussion.authorId] ?? null;

  return (
    <AppShell>
      <div className="p-6 max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/discussions"
            className="inline-flex items-center gap-1.5 text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
          >
            <ArrowLeft className="h-4 w-4" />
            All discussions
          </Link>

          {discussion.projectId && (
            <Link
              href={`/workspaces/${discussion.workspaceId}/projects/${discussion.projectId}/discussions/${discussion.id}`}
              className="text-xs font-mono text-[var(--color-accent-secondary)] hover:underline"
            >
              Open in project →
            </Link>
          )}
        </div>

        <Card className="p-6">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <Badge variant="info" size="sm">
              {discussion.category}
            </Badge>
            {discussion.isPinned && (
              <Badge variant="secondary" size="sm">
                <Pin className="h-3 w-3" />
                Pinned
              </Badge>
            )}
            {discussion.isLocked && (
              <Badge variant="warning" size="sm">
                <Lock className="h-3 w-3" />
                Locked
              </Badge>
            )}
          </div>

          <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">
            {discussion.title}
          </h1>

          <div className="flex items-center gap-3 mt-3 text-xs text-[var(--color-text-muted)]">
            <Avatar name={author?.displayName} size="xs" />
            <span className="font-medium text-[var(--color-text-secondary)]">
              {author?.displayName ?? "Unknown"}
            </span>
            <span>·</span>
            <span className="font-mono">
              {formatRelativeTime(discussion.createdAt)}
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <MessageCircle className="h-3.5 w-3.5" />
              {replies.length} replies
            </span>
            <span className="inline-flex items-center gap-1">
              <Eye className="h-3.5 w-3.5" />
              {discussion.viewsCount} views
            </span>
          </div>

          <div className="mt-5 whitespace-pre-wrap text-sm leading-6 text-[var(--color-text-primary)]">
            {discussion.content}
          </div>
        </Card>

        <div className="space-y-3">
          <h2 className="text-base font-semibold text-[var(--color-text-primary)]">
            Replies ({replies.length})
          </h2>

          {replies.length === 0 ? (
            <Card className="p-6 text-center text-sm text-[var(--color-text-muted)]">
              No replies yet. Be the first to respond.
            </Card>
          ) : (
            replies.map((reply) => {
              const replyAuthor = usersById[reply.authorId] ?? null;
              return (
                <Card key={reply.id} className="p-4">
                  <div className="flex items-center gap-2.5 mb-2">
                    <Avatar name={replyAuthor?.displayName} size="xs" />
                    <span className="text-sm font-medium text-[var(--color-text-primary)]">
                      {replyAuthor?.displayName ?? "Unknown"}
                    </span>
                    <span className="text-xs font-mono text-[var(--color-text-muted)]">
                      {formatRelativeTime(reply.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm text-[var(--color-text-secondary)] whitespace-pre-wrap">
                    {reply.content}
                  </p>
                </Card>
              );
            })
          )}
        </div>

        {!discussion.isLocked && (
          <Card className="p-5">
            <form onSubmit={handleReplySubmit} className="space-y-3">
              <Textarea
                label="Add a reply"
                value={replyContent}
                onChange={(e) => setReplyContent(e.target.value)}
                placeholder="Write your reply..."
                rows={3}
                required
              />
              {replyError && (
                <p className="text-xs text-[var(--color-status-error)]">
                  {replyError}
                </p>
              )}
              <Button type="submit" variant="primary" disabled={isReplying}>
                <Send className="h-4 w-4" />
                {isReplying ? "Posting…" : "Post reply"}
              </Button>
            </form>
          </Card>
        )}
      </div>
    </AppShell>
  );
}

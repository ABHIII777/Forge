"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FolderKanban,
  AlertCircle,
  MessageSquare,
  Users,
  Activity,
  Settings,
  User,
  Plus,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import type { Workspace } from "@/types";
import { CreateProjectModal } from "@/features/projects/components/CreateProjectModal";
import { WorkspaceList } from "@/features/workspaces/components/WorkspaceList";
import {
  CreateWorkspaceModal,
  type CreateWorkspaceInput,
} from "@/features/workspaces/components/CreateWorkspaceModal";

interface SidebarProps {
  mobileOpen: boolean;
  onMobileClose: () => void;
}

const primaryNavItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/issues", label: "Issues", icon: AlertCircle },
  { href: "/activity", label: "Activity", icon: Activity },
  { href: "/team", label: "Team", icon: Users },
  { href: "/discussions", label: "Discussions", icon: MessageSquare },
];

const secondaryNavItems = [
  { href: "/settings", label: "Settings", icon: Settings },
  { href: "/profile", label: "Profile", icon: User },
];

export function Sidebar({ mobileOpen, onMobileClose }: SidebarProps) {
  const pathname = usePathname();
  const [workspaces, setWorkspaces] = React.useState<Workspace[]>([]);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = React.useState<
    string | undefined
  >(undefined);
  const [isCreateModalOpen, setIsCreateModalOpen] = React.useState(false);
  const [isCreateWorkspaceOpen, setIsCreateWorkspaceOpen] =
    React.useState(false);

  const selectedWorkspace = workspaces.find(
    (w) => w.id === selectedWorkspaceId,
  );

  React.useEffect(() => {
    fetch("/api/workspaces")
      .then((res) => (res.ok ? res.json() : { workspaces: [] }))
      .then((data) => {
        const rows = (data.workspaces ?? []) as Workspace[];
        setWorkspaces(rows);
        setSelectedWorkspaceId((prev) => prev ?? rows[0]?.id);
      })
      .catch((err) => console.log(err));
  }, []);

  const handleCreateWorkspace = async (input: CreateWorkspaceInput) => {
    const now = new Date();
    const draft: Workspace = {
      id: `ws_${Date.now()}`,
      name: input.name,
      slug: input.slug,
      description: input.description,
      ownerId: "",
      memberCount: 1,
      projectCount: 0,
      createdAt: now,
      updatedAt: now,
    };
    setWorkspaces((prev) => [...prev, draft]);
    setSelectedWorkspaceId(draft.id);

    try {
      const payload: Record<string, string> = { name: input.name };
      if (input.slug) payload.slug = input.slug;
      if (input.description) payload.description = input.description;

      const res = await fetch("/api/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        console.error("Workspace creation failed", data);
        return;
      }
      setWorkspaces((prev) =>
        prev.map((w) => (w.id === draft.id ? data.workspace : w)),
      );
      setSelectedWorkspaceId(data.workspace.id);
    } catch (err) {
      console.error("Workspace creation failed", err);
    }
  };

  return (
    <>
      {/* Desktop Floating Icon Rail (Planex style) */}
      <aside
        className="hidden lg:flex fixed left-4 top-20 bottom-6 z-30 w-[56px] flex-col items-center justify-between pointer-events-none"
        aria-label="Main navigation"
      >
        <div className="pointer-events-auto flex flex-col items-center gap-1.5 rounded-2xl border border-[var(--color-border-primary)] bg-[var(--color-bg-elevated)] p-1.5 shadow-[var(--shadow-hard)]">
          {primaryNavItems.map((item) => {
            const isActive =
              pathname === item.href || pathname?.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                title={item.label}
                aria-label={item.label}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex h-10 w-10 items-center justify-center rounded-xl transition-all",
                  isActive
                    ? "bg-[var(--color-accent-primary)] text-[var(--color-text-inverse)] shadow-xs"
                    : "text-[var(--color-text-muted)] hover:bg-[var(--color-bg-tertiary)] hover:text-[var(--color-text-primary)]",
                )}
              >
                <item.icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setIsCreateWorkspaceOpen(true)}
            title="New Workspace"
            aria-label="New Workspace"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[var(--color-text-muted)] transition-all hover:bg-[var(--color-bg-tertiary)] hover:text-[var(--color-text-primary)]"
          >
            <Plus className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </button>
        </div>

        <div className="pointer-events-auto flex flex-col items-center gap-1.5 rounded-2xl border border-[var(--color-border-primary)] bg-[var(--color-bg-elevated)] p-1.5 shadow-[var(--shadow-hard)]">
          {secondaryNavItems.map((item) => {
            const isActive =
              pathname === item.href || pathname?.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                title={item.label}
                aria-label={item.label}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex h-10 w-10 items-center justify-center rounded-xl transition-all",
                  isActive
                    ? "bg-[var(--color-accent-primary)] text-[var(--color-text-inverse)] shadow-xs"
                    : "text-[var(--color-text-muted)] hover:bg-[var(--color-bg-tertiary)] hover:text-[var(--color-text-primary)]",
                )}
              >
                <item.icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
              </Link>
            );
          })}
        </div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      <aside
        className={cn(
          "fixed left-0 top-0 z-40 h-screen w-64 border-r border-[var(--color-border-primary)] bg-[var(--color-bg-elevated)] transition-transform duration-200 flex flex-col lg:hidden",
          mobileOpen
            ? "translate-x-0"
            : "-translate-x-full pointer-events-none",
        )}
        aria-label="Mobile navigation"
      >
        <div className="flex items-center border-b border-[var(--color-border-primary)] h-16 px-4">
          <Link
            href="/"
            className="flex items-center gap-2.5"
            aria-label="Forge Home"
            onClick={onMobileClose}
          >
            <div className="w-8 h-8 bg-[var(--color-accent-primary)] rounded-xl flex items-center justify-center">
              <span className="text-[var(--color-text-inverse)] font-bold text-sm">
                F
              </span>
            </div>
            <span className="text-lg font-bold tracking-tight text-[var(--color-text-primary)]">
              Forge
            </span>
          </Link>
          <button
            type="button"
            onClick={onMobileClose}
            className="ml-auto rounded-lg p-1.5 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-bg-tertiary)] hover:text-[var(--color-text-primary)]"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <WorkspaceList
          workspaces={workspaces}
          selectedId={selectedWorkspaceId}
          collapsed={false}
          onSelect={(id) => {
            setSelectedWorkspaceId(id);
            onMobileClose();
          }}
          onNew={() => setIsCreateWorkspaceOpen(true)}
        />

        <div className="p-3 border-b border-[var(--color-border-primary)]">
          <Button
            variant="primary"
            size="md"
            className="w-full"
            onClick={() => setIsCreateModalOpen(true)}
          >
            <Plus className="h-4 w-4" />
            <span>New Project</span>
          </Button>
        </div>

        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
          {[...primaryNavItems, ...secondaryNavItems].map((item) => {
            const isActive =
              pathname === item.href || pathname?.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={isActive ? "sidebar-link-active" : "sidebar-link"}
                aria-current={isActive ? "page" : undefined}
                onClick={onMobileClose}
              >
                <item.icon className="h-5 w-5 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>

      <CreateProjectModal
        open={isCreateModalOpen}
        onOpenChange={setIsCreateModalOpen}
        defaultWorkspaceId={selectedWorkspace?.id}
      />
      <CreateWorkspaceModal
        open={isCreateWorkspaceOpen}
        onOpenChange={setIsCreateWorkspaceOpen}
        onCreate={handleCreateWorkspace}
      />
    </>
  );
}

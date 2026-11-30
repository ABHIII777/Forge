"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  Search,
  Settings,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Avatar } from "@/components/ui/Avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/DropdownMenu";
import type { User as AppUser } from "@/types";

interface HeaderProps {
  onSearchOpen: () => void;
  onMenuToggle: () => void;
}

export function Header({ onSearchOpen, onMenuToggle }: HeaderProps) {
  const [currentUser, setCurrentUser] = React.useState<AppUser | null>(null);

  React.useEffect(() => {
    const controller = new AbortController();
    fetch("/api/users/me", { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user) setCurrentUser(data.user as AppUser);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  return (
    <header className="sticky top-0 z-20 h-16 bg-[var(--color-bg-primary)]/90 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
        {/* Left: Brand & Mobile Menu */}
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={onMenuToggle}
            className="-ml-2 px-2 lg:hidden"
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" strokeWidth={1.75} />
          </Button>

          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 text-[var(--color-text-primary)]"
            aria-label="Forge Dashboard"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--color-accent-primary)] text-[var(--color-text-inverse)] shadow-xs">
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                className="h-4 w-4"
                aria-hidden="true"
              >
                <path d="M12 2L14.8 9.2L22 12L14.8 14.8L12 22L9.2 14.8L2 12L9.2 9.2L12 2Z" />
              </svg>
            </div>
            <span className="text-lg font-bold tracking-tight">Forge</span>
          </Link>
        </div>

        {/* Center: Pill Search Bar */}
        <button
          type="button"
          onClick={onSearchOpen}
          aria-label="Open search (⌘K)"
          className="hidden sm:flex w-full max-w-md items-center gap-2.5 rounded-full border border-[var(--color-border-primary)] bg-[var(--color-bg-elevated)] px-4 py-2 text-sm text-[var(--color-text-muted)] shadow-2xs transition-all hover:border-[var(--color-border-secondary)]"
        >
          <Search className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span className="flex-1 text-left truncate">
            Search projects, tasks, members..
          </span>
          <kbd className="hidden md:inline-flex items-center rounded-md bg-[var(--color-bg-tertiary)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--color-text-muted)]">
            ⌘K
          </kbd>
        </button>

        {/* Right: User Chip + Action Circles */}
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={onSearchOpen}
            className="sm:hidden h-9 w-9 rounded-full p-0 bg-[var(--color-bg-elevated)] border border-[var(--color-border-primary)]"
            aria-label="Search"
          >
            <Search className="h-4 w-4" strokeWidth={1.75} />
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="User menu"
                className="flex items-center gap-2.5 rounded-full py-1 pl-1 pr-2.5 transition-colors hover:bg-[var(--color-bg-elevated)]"
              >
                <Avatar name={currentUser?.displayName} size="sm" />
                <div className="hidden md:flex flex-col items-start leading-tight">
                  <span className="text-sm font-semibold text-[var(--color-text-primary)]">
                    {currentUser?.displayName ?? "Account"}
                  </span>
                  <span className="text-[11px] text-[var(--color-text-muted)] capitalize">
                    {currentUser?.role ?? "member"}
                  </span>
                </div>
                <ChevronDown
                  className="h-3.5 w-3.5 text-[var(--color-text-muted)]"
                  strokeWidth={1.75}
                />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium text-[var(--color-text-primary)]">
                    {currentUser?.displayName ?? "Not signed in"}
                  </p>
                  <p className="text-xs text-[var(--color-text-muted)] font-mono">
                    @{currentUser?.username ?? "-"}
                  </p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/profile">
                  <User className="mr-2 h-4 w-4" strokeWidth={1.75} />
                  Profile
                  <DropdownMenuShortcut>⌘P</DropdownMenuShortcut>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/settings">
                  <Settings className="mr-2 h-4 w-4" strokeWidth={1.75} />
                  Settings
                  <DropdownMenuShortcut>⌘,</DropdownMenuShortcut>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem>
                <LogOut className="mr-2 h-4 w-4" strokeWidth={1.75} />
                Log out
                <DropdownMenuShortcut>⌘Q</DropdownMenuShortcut>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Link
            href="/activity"
            aria-label="Activity monitor"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--color-border-primary)] bg-[var(--color-bg-elevated)] text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-border-secondary)] hover:text-[var(--color-text-primary)]"
          >
            <Bell className="h-4 w-4" strokeWidth={1.75} />
          </Link>

          <Link
            href="/settings"
            aria-label="Settings"
            className="hidden sm:flex h-9 w-9 items-center justify-center rounded-full border border-[var(--color-border-primary)] bg-[var(--color-bg-elevated)] text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-border-secondary)] hover:text-[var(--color-text-primary)]"
          >
            <Settings className="h-4 w-4" strokeWidth={1.75} />
          </Link>
        </div>
      </div>
    </header>
  );
}

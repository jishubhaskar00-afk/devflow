"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  BookOpen,
  Bug,
  Check,
  CheckCheck,
  ChevronDown,
  Code2,
  FlaskConical,
  FolderKanban,
  GitBranch,
  LayoutDashboard,
  ListTodo,
  Loader2,
  LogOut,
  Menu,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  Users,
  Workflow,
  X,
} from "lucide-react";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/theme-context";
import { cn } from "@/lib/utils";
import { NotificationItem } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "My Projects", href: "/projects", icon: FolderKanban },
  { label: "GitHub Repositories", href: "/repositories", icon: GitBranch },
  { label: "AI Code Review", href: "/code-review", icon: Code2 },
  { label: "Bug Tracker", href: "/bugs", icon: Bug },
  { label: "Tasks & Boards", href: "/tasks", icon: ListTodo },
  { label: "Documentation", href: "/documentation", icon: BookOpen },
  { label: "Team Workspace", href: "/team", icon: Users },
  { label: "Testing Reports", href: "/testing", icon: FlaskConical },
  { label: "Notifications", href: "/notifications", icon: Bell },
  { label: "Settings", href: "/settings", icon: Settings },
];

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { status, user, workspaces, activeWorkspace, setActiveWorkspaceId, logout, refreshSessionUser } =
    useAuth();
  const { theme, toggleTheme } = useTheme();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [wsDropdownOpen, setWsDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [quickCreateOpen, setQuickCreateOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [notifLoading, setNotifLoading] = useState(false);

  const [createWsOpen, setCreateWsOpen] = useState(false);
  const [newWsName, setNewWsName] = useState("");
  const [creatingWs, setCreatingWs] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") {
      const next = encodeURIComponent(pathname || "/dashboard");
      router.replace(`/login?next=${next}`);
    }
  }, [status, pathname, router]);

  useEffect(() => {
    if (status !== "authenticated") return;
    let mounted = true;
    setNotifLoading(true);
    apiRequest<NotificationItem[]>("/dashboard/notifications")
      .then((items) => {
        if (mounted) setNotifications(items);
      })
      .catch(() => {
        // Non-fatal in shell header
      })
      .finally(() => {
        if (mounted) setNotifLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [status, activeWorkspace?.id]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.is_read).length,
    [notifications]
  );

  const filteredRoutes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return NAV_ITEMS;
    return NAV_ITEMS.filter((item) => item.label.toLowerCase().includes(q));
  }, [searchQuery]);

  const handleMarkAllRead = async () => {
    try {
      await apiRequest("/dashboard/notifications/read-all", { method: "POST" });
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch {
      // Ignore transient error
    }
  };

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWsName.trim() || creatingWs) return;
    setCreatingWs(true);
    try {
      const created = await apiRequest<{ id: string }>("/workspaces", {
        method: "POST",
        body: JSON.stringify({ name: newWsName.trim() }),
      });
      await refreshSessionUser();
      setActiveWorkspaceId(created.id);
      setNewWsName("");
      setCreateWsOpen(false);
      setWsDropdownOpen(false);
    } finally {
      setCreatingWs(false);
    }
  };

  const handleLogout = async () => {
    setProfileOpen(false);
    await logout();
    router.replace("/login");
  };

  if (status === "loading" || status === "unauthenticated" || !user) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-background text-foreground">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
          <p className="text-sm text-muted">Loading workspace...</p>
        </div>
      </div>
    );
  }

  const initials = user.full_name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");

  return (
    <div className="min-h-dvh flex bg-background text-foreground">
      {/* Mobile Sidebar Backdrop */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 flex flex-col border-r border-border bg-sidebar transition-transform duration-200 lg:static lg:translate-x-0",
          mobileNavOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="h-16 flex items-center justify-between px-5 border-b border-border shrink-0">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center shadow-glow">
              <Workflow className="h-4 w-4 text-white" />
            </div>
            <div>
              <span className="font-bold text-base tracking-tight block leading-none">DevFlow</span>
              <span className="text-[11px] text-muted">Developer Workspace</span>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="lg:hidden rounded-lg p-1.5 text-muted hover:text-foreground"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Workspace Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileNavOpen(false)}
                className={cn(
                  "flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-primary/15 text-primary border border-primary/25"
                    : "text-muted hover:text-foreground hover:bg-slate-100 dark:hover:bg-slate-800/60"
                )}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.href === "/notifications" && unreadCount > 0 && (
                  <span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-white">
                    {unreadCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-border">
          <div className="rounded-xl bg-background/80 border border-border p-3 text-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-medium truncate">{activeWorkspace?.name || "Workspace"}</span>
              <Badge variant="primary" className="capitalize text-[10px]">
                {activeWorkspace?.role || "owner"}
              </Badge>
            </div>
            <p className="text-[11px] text-muted truncate">
              {user.github_connected ? `GitHub: @${user.github_username}` : "GitHub not linked"}
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation */}
        <header className="h-16 sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-border bg-sidebar/90 backdrop-blur-md px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden rounded-lg border border-border p-2 text-muted hover:text-foreground"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>

            {/* Workspace Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setWsDropdownOpen((p) => !p);
                  setNotifOpen(false);
                  setProfileOpen(false);
                  setQuickCreateOpen(false);
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-1.5 text-xs sm:text-sm font-medium hover:border-primary/50 transition-colors max-w-[200px]"
              >
                <span className="h-2 w-2 rounded-full bg-success shrink-0" />
                <span className="truncate">{activeWorkspace?.name || "Select workspace"}</span>
                <ChevronDown className="h-3.5 w-3.5 text-muted shrink-0" />
              </button>

              {wsDropdownOpen && (
                <div className="absolute left-0 mt-2 w-64 rounded-xl border border-border bg-card p-1.5 shadow-xl z-50">
                  <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
                    Workspaces
                  </div>
                  <div className="max-h-56 overflow-y-auto space-y-0.5">
                    {workspaces.map((ws) => (
                      <button
                        key={ws.id}
                        type="button"
                        onClick={() => {
                          setActiveWorkspaceId(ws.id);
                          setWsDropdownOpen(false);
                        }}
                        className="w-full flex items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <div className="min-w-0">
                          <p className="font-medium truncate">{ws.name}</p>
                          <p className="text-[11px] text-muted capitalize">{ws.role}</p>
                        </div>
                        {ws.id === activeWorkspace?.id && <Check className="h-3.5 w-3.5 text-primary shrink-0" />}
                      </button>
                    ))}
                  </div>
                  <div className="border-t border-border mt-1.5 pt-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setCreateWsOpen(true);
                        setWsDropdownOpen(false);
                      }}
                      className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-primary hover:bg-primary/10"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>New workspace</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Global Search */}
            <div className="relative hidden md:block w-64 xl:w-80">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted" />
              <Input
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onBlur={() => setTimeout(() => setSearchOpen(false), 150)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
                placeholder="Search workspace modules..."
                aria-label="Global search"
                className="h-9 pl-9 text-xs bg-background"
              />
              {searchOpen && (
                <div className="absolute left-0 right-0 mt-1.5 rounded-xl border border-border bg-card p-1.5 shadow-xl z-50">
                  {filteredRoutes.length === 0 ? (
                    <p className="px-3 py-2 text-xs text-muted">No matching pages found.</p>
                  ) : (
                    filteredRoutes.slice(0, 6).map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.href}
                          type="button"
                          onMouseDown={() => {
                            router.push(item.href);
                            setSearchQuery("");
                            setSearchOpen(false);
                          }}
                          className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
                        >
                          <Icon className="h-3.5 w-3.5 text-primary" />
                          <span>{item.label}</span>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            {/* Quick Create */}
            <div className="relative">
              <Button
                size="sm"
                onClick={() => {
                  setQuickCreateOpen((p) => !p);
                  setNotifOpen(false);
                  setProfileOpen(false);
                  setWsDropdownOpen(false);
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Quick Create</span>
              </Button>
              {quickCreateOpen && (
                <div className="absolute right-0 mt-2 w-52 rounded-xl border border-border bg-card p-1.5 shadow-xl z-50">
                  <button
                    type="button"
                    onClick={() => {
                      setQuickCreateOpen(false);
                      setCreateWsOpen(true);
                    }}
                    className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
                  >
                    <Plus className="h-3.5 w-3.5 text-primary" />
                    <span>New Workspace</span>
                  </button>
                  <Link
                    href="/projects"
                    onClick={() => setQuickCreateOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <FolderKanban className="h-3.5 w-3.5 text-primary" />
                    <span>New Project</span>
                  </Link>
                  <Link
                    href="/bugs"
                    onClick={() => setQuickCreateOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Bug className="h-3.5 w-3.5 text-warning" />
                    <span>Report Bug</span>
                  </Link>
                  <Link
                    href="/code-review"
                    onClick={() => setQuickCreateOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Code2 className="h-3.5 w-3.5 text-secondary" />
                    <span>AI Code Review</span>
                  </Link>
                </div>
              )}
            </div>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              className="rounded-lg border border-border bg-card p-2 text-muted hover:text-foreground transition-colors"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-indigo-500" />
              )}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((p) => !p);
                  setProfileOpen(false);
                  setQuickCreateOpen(false);
                  setWsDropdownOpen(false);
                }}
                aria-label="Notifications"
                className="relative rounded-lg border border-border bg-card p-2 text-muted hover:text-foreground transition-colors"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 min-w-4 rounded-full bg-primary px-1 text-[10px] font-bold text-white flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-border bg-card shadow-xl z-50 overflow-hidden">
                  <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-border">
                    <span className="text-xs font-semibold">Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        <span>Mark all read</span>
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-border">
                    {notifLoading ? (
                      <div className="p-4 text-xs text-muted flex items-center gap-2">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>Loading...</span>
                      </div>
                    ) : notifications.length === 0 ? (
                      <div className="p-4 text-xs text-muted">No notifications yet.</div>
                    ) : (
                      notifications.slice(0, 6).map((n) => (
                        <div key={n.id} className={cn("p-3 text-xs space-y-1", !n.is_read && "bg-primary/5")}>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold">{n.title}</span>
                            {!n.is_read && <span className="h-2 w-2 rounded-full bg-primary shrink-0" />}
                          </div>
                          <p className="text-muted leading-relaxed">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                  <Link
                    href="/notifications"
                    onClick={() => setNotifOpen(false)}
                    className="block text-center py-2 text-xs font-medium text-primary border-t border-border hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    View all notifications
                  </Link>
                </div>
              )}
            </div>

            {/* User Profile Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((p) => !p);
                  setNotifOpen(false);
                  setQuickCreateOpen(false);
                  setWsDropdownOpen(false);
                }}
                className="flex items-center gap-2 rounded-xl border border-border bg-card pl-1.5 pr-2.5 py-1 hover:border-primary/50 transition-colors"
              >
                <div className="h-7 w-7 rounded-lg bg-gradient-to-br from-primary to-secondary text-white text-xs font-bold flex items-center justify-center">
                  {initials || "DF"}
                </div>
                <span className="hidden sm:inline text-xs font-medium max-w-[120px] truncate">
                  {user.full_name}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-muted" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-xl border border-border bg-card p-1.5 shadow-xl z-50">
                  <div className="px-2.5 py-2 border-b border-border mb-1">
                    <p className="text-xs font-semibold truncate">{user.full_name}</p>
                    <p className="text-[11px] text-muted truncate">{user.email}</p>
                  </div>
                  <Link
                    href="/settings"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Settings className="h-3.5 w-3.5 text-muted" />
                    <span>Account Settings</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-error hover:bg-error/10 text-left"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>

      {/* Create Workspace Modal */}
      {createWsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Create Workspace</h2>
              <button
                type="button"
                onClick={() => setCreateWsOpen(false)}
                className="text-muted hover:text-foreground"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateWorkspace} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="new-ws-name" className="block text-xs font-medium">
                  Workspace name
                </label>
                <Input
                  id="new-ws-name"
                  placeholder="Core Platform Team"
                  value={newWsName}
                  onChange={(e) => setNewWsName(e.target.value)}
                  required
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setCreateWsOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" loading={creatingWs}>
                  Create Workspace
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

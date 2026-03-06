"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { cn } from "@/lib/utils";
import { useCurrentSession } from "@/hooks/use-session";
import { useChatStore } from "@/store/chat-store";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  MessageSquare,
  Plus,
  Settings,
  Users,
  Bot,
  BarChart3,
  Key,
  Shield,
  FileText,
  Zap,
  Brain,
  LogOut,
  ChevronLeft,
  Search,
  Cog,
} from "lucide-react";

const mainNavItems = [
  { href: "/chat", label: "Chat", icon: MessageSquare },
  { href: "/conversations", label: "History", icon: FileText },
];

const adminNavItems = [
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/roles", label: "Roles", icon: Shield },
  { href: "/admin/bots", label: "Bots", icon: Bot },
  { href: "/admin/providers", label: "Providers", icon: Zap },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/admin/api-keys", label: "API Keys", icon: Key },
  { href: "/admin/audit", label: "Audit Log", icon: FileText },
  { href: "/admin/settings", label: "Settings", icon: Cog },
];

const userNavItems = [
  { href: "/settings/profile", label: "Profile", icon: Settings },
  { href: "/settings/preferences", label: "Preferences", icon: Brain },
  { href: "/settings/memory", label: "Memory", icon: Brain },
];

interface Conversation {
  id: string;
  title: string;
  updatedAt: string;
  bot: { name: string };
}

export function Sidebar() {
  const pathname = usePathname();
  const { user, organizationName, role } = useCurrentSession();
  const { isSidebarOpen, toggleSidebar, setSelectedConversation } = useChatStore();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  const isAdmin = role === "Owner" || role === "Admin" || role === "Manager";

  useEffect(() => {
    fetchConversations();
  }, []);

  const fetchConversations = async () => {
    try {
      const res = await fetch("/api/conversations");
      if (res.ok) {
        const data = await res.json();
        setConversations(data);
      }
    } catch {
      // silently fail
    }
  };

  const filteredConversations = conversations.filter((c) =>
    c.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <aside
      className={cn(
        "flex flex-col h-screen bg-zinc-50 dark:bg-zinc-900 border-r border-zinc-200 dark:border-zinc-800 transition-all duration-300",
        isSidebarOpen ? "w-72" : "w-0 overflow-hidden"
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
            <Bot className="h-4 w-4 text-white" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Nexus AI
            </h2>
            <p className="text-xs text-zinc-500 truncate max-w-[140px]">
              {organizationName}
            </p>
          </div>
        </div>
        <button
          onClick={toggleSidebar}
          className="p-1.5 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-400 cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
      </div>

      {/* New Chat */}
      <div className="p-3">
        <Link href="/chat">
          <Button variant="primary" className="w-full justify-start gap-2">
            <Plus className="h-4 w-4" />
            New Conversation
          </Button>
        </Link>
      </div>

      {/* Search */}
      <div className="px-3 pb-2">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
          <input
            type="text"
            placeholder="Search conversations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-sm rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* Conversations */}
      <div className="flex-1 overflow-y-auto px-3">
        <div className="mb-2">
          <p className="text-xs font-medium text-zinc-400 uppercase tracking-wider px-2 py-1">
            Recent Chats
          </p>
          {filteredConversations.length === 0 ? (
            <p className="text-xs text-zinc-400 px-2 py-4 text-center">
              No conversations yet
            </p>
          ) : (
            <div className="space-y-0.5">
              {filteredConversations.map((conv) => (
                <Link
                  key={conv.id}
                  href={`/chat?id=${conv.id}`}
                  onClick={() => setSelectedConversation(conv.id)}
                  className={cn(
                    "flex items-center gap-2 px-2 py-2 rounded-lg text-sm transition-colors",
                    "hover:bg-zinc-200 dark:hover:bg-zinc-800",
                    "text-zinc-700 dark:text-zinc-300"
                  )}
                >
                  <MessageSquare className="h-4 w-4 shrink-0 text-zinc-400" />
                  <span className="truncate">{conv.title}</span>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Main Nav */}
        <div className="mb-2 mt-4">
          <p className="text-xs font-medium text-zinc-400 uppercase tracking-wider px-2 py-1">
            Navigation
          </p>
          {mainNavItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2 px-2 py-2 rounded-lg text-sm transition-colors",
                pathname === item.href
                  ? "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-300 font-medium"
                  : "text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-800"
              )}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              {item.label}
            </Link>
          ))}
        </div>

        {/* Admin */}
        {isAdmin && (
          <div className="mb-2 mt-4">
            <p className="text-xs font-medium text-zinc-400 uppercase tracking-wider px-2 py-1">
              Administration
            </p>
            {adminNavItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2 px-2 py-2 rounded-lg text-sm transition-colors",
                  pathname === item.href
                    ? "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-300 font-medium"
                    : "text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-800"
                )}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            ))}
          </div>
        )}

        {/* Settings */}
        <div className="mb-2 mt-4">
          <p className="text-xs font-medium text-zinc-400 uppercase tracking-wider px-2 py-1">
            Settings
          </p>
          {userNavItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2 px-2 py-2 rounded-lg text-sm transition-colors",
                pathname === item.href
                  ? "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-300 font-medium"
                  : "text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-800"
              )}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              {item.label}
            </Link>
          ))}
        </div>
      </div>

      {/* User section */}
      <div className="p-3 border-t border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-3">
          <Avatar name={user?.name ?? ""} size="sm" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
              {user?.name}
            </p>
            <p className="text-xs text-zinc-500 truncate">{role}</p>
          </div>
          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="p-1.5 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-400 hover:text-red-500 cursor-pointer"
            title="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}

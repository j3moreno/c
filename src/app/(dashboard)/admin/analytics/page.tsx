"use client";

import { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { PageLoader } from "@/components/ui/loading";
import {
  MessageSquare,
  Users,
  Bot,
  Paperclip,
  DollarSign,
  TrendingUp,
} from "lucide-react";

interface AnalyticsData {
  overview: {
    totalConversations: number;
    totalMessages: number;
    activeUsers: number;
    totalBots: number;
    totalAttachments: number;
    totalCost: number;
  };
  messagesByDay: Record<string, number>;
  costByProvider: Record<string, number>;
  messagesByRole: { role: string; count: number }[];
}

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/analytics")
      .then((r) => r.json())
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader />;
  if (!data) return <div className="p-6 text-zinc-500">Failed to load analytics</div>;

  const statCards = [
    {
      label: "Total Conversations",
      value: data.overview.totalConversations,
      icon: MessageSquare,
      color: "bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400",
    },
    {
      label: "Total Messages",
      value: data.overview.totalMessages,
      icon: TrendingUp,
      color: "bg-green-100 dark:bg-green-900/50 text-green-600 dark:text-green-400",
    },
    {
      label: "Active Users",
      value: data.overview.activeUsers,
      icon: Users,
      color: "bg-purple-100 dark:bg-purple-900/50 text-purple-600 dark:text-purple-400",
    },
    {
      label: "Active Bots",
      value: data.overview.totalBots,
      icon: Bot,
      color: "bg-orange-100 dark:bg-orange-900/50 text-orange-600 dark:text-orange-400",
    },
    {
      label: "Files Uploaded",
      value: data.overview.totalAttachments,
      icon: Paperclip,
      color: "bg-pink-100 dark:bg-pink-900/50 text-pink-600 dark:text-pink-400",
    },
    {
      label: "Est. Cost",
      value: `$${data.overview.totalCost.toFixed(2)}`,
      icon: DollarSign,
      color: "bg-amber-100 dark:bg-amber-900/50 text-amber-600 dark:text-amber-400",
    },
  ];

  const days = Object.entries(data.messagesByDay)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-14);

  const maxMessages = Math.max(...days.map(([, v]) => v), 1);

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
          Analytics
        </h1>
        <p className="text-sm text-zinc-500 mt-1">
          Organization usage and metrics
        </p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {statCards.map((stat) => (
          <Card key={stat.label} className="p-4">
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center mb-3 ${stat.color}`}>
              <stat.icon className="h-4.5 w-4.5" />
            </div>
            <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
              {stat.value}
            </p>
            <p className="text-xs text-zinc-500 mt-0.5">{stat.label}</p>
          </Card>
        ))}
      </div>

      {/* Messages Chart (simple bar chart) */}
      <Card className="p-6">
        <CardHeader className="p-0 mb-6">
          <CardTitle>Messages per Day (last 14 days)</CardTitle>
        </CardHeader>
        <div className="flex items-end gap-1 h-48">
          {days.length === 0 ? (
            <p className="text-sm text-zinc-400 mx-auto self-center">
              No message data yet
            </p>
          ) : (
            days.map(([day, count]) => (
              <div key={day} className="flex-1 flex flex-col items-center gap-1">
                <span className="text-xs text-zinc-500">{count}</span>
                <div
                  className="w-full bg-indigo-500 dark:bg-indigo-600 rounded-t-sm min-h-[2px] transition-all"
                  style={{ height: `${(count / maxMessages) * 100}%` }}
                />
                <span className="text-[10px] text-zinc-400 -rotate-45 origin-top-left whitespace-nowrap">
                  {day.slice(5)}
                </span>
              </div>
            ))
          )}
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Messages by Role */}
        <Card className="p-6">
          <CardHeader className="p-0 mb-4">
            <CardTitle>Messages by Role</CardTitle>
          </CardHeader>
          <div className="space-y-3">
            {data.messagesByRole.map(({ role, count }) => {
              const total = data.overview.totalMessages || 1;
              const pct = ((count / total) * 100).toFixed(1);
              return (
                <div key={role}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-zinc-600 dark:text-zinc-400">{role}</span>
                    <span className="font-medium text-zinc-900 dark:text-zinc-100">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full bg-zinc-100 dark:bg-zinc-800 rounded-full h-2">
                    <div
                      className="bg-indigo-500 h-2 rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
            {data.messagesByRole.length === 0 && (
              <p className="text-sm text-zinc-400">No data yet</p>
            )}
          </div>
        </Card>

        {/* Cost by Provider */}
        <Card className="p-6">
          <CardHeader className="p-0 mb-4">
            <CardTitle>Cost by Provider</CardTitle>
          </CardHeader>
          <div className="space-y-3">
            {Object.entries(data.costByProvider).map(([provider, cost]) => (
              <div key={provider} className="flex justify-between items-center">
                <span className="text-sm text-zinc-600 dark:text-zinc-400 capitalize">
                  {provider}
                </span>
                <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  ${cost.toFixed(4)}
                </span>
              </div>
            ))}
            {Object.keys(data.costByProvider).length === 0 && (
              <p className="text-sm text-zinc-400">No usage data yet</p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

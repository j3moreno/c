"use client";

import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageLoader } from "@/components/ui/loading";
import { EmptyState } from "@/components/ui/empty-state";
import { FileText, ChevronLeft, ChevronRight } from "lucide-react";
import { formatRelativeTime } from "@/lib/utils";

interface AuditLogEntry {
  id: string;
  action: string;
  entity: string;
  entityId?: string;
  details: Record<string, unknown>;
  user?: { name: string; email: string };
  createdAt: string;
}

export default function AuditPage() {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const loadLogs = (p: number) => {
    setLoading(true);
    fetch(`/api/audit-logs?page=${p}&limit=25`)
      .then((r) => r.json())
      .then((data) => {
        setLogs(data.logs || []);
        setTotalPages(data.totalPages || 1);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadLogs(page); }, [page]);

  if (loading) return <PageLoader />;

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Audit Log</h1>
        <p className="text-sm text-zinc-500 mt-1">Track all actions in your organization</p>
      </div>

      {logs.length === 0 ? (
        <EmptyState icon={FileText} title="No audit logs yet" description="Actions will be tracked here automatically" />
      ) : (
        <>
          <Card className="p-0 overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800">
                  <th className="text-left text-xs font-medium text-zinc-500 uppercase px-6 py-3">Action</th>
                  <th className="text-left text-xs font-medium text-zinc-500 uppercase px-6 py-3">Entity</th>
                  <th className="text-left text-xs font-medium text-zinc-500 uppercase px-6 py-3">User</th>
                  <th className="text-left text-xs font-medium text-zinc-500 uppercase px-6 py-3">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                    <td className="px-6 py-3">
                      <Badge variant={log.action === "delete" ? "danger" : log.action === "create" ? "success" : "default"}>
                        {log.action}
                      </Badge>
                    </td>
                    <td className="px-6 py-3 text-sm text-zinc-700 dark:text-zinc-300">{log.entity}</td>
                    <td className="px-6 py-3 text-sm text-zinc-500">{log.user?.name || "System"}</td>
                    <td className="px-6 py-3 text-sm text-zinc-500">{formatRelativeTime(log.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          <div className="flex items-center justify-between">
            <p className="text-sm text-zinc-500">Page {page} of {totalPages}</p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setPage(page - 1)} disabled={page <= 1}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" onClick={() => setPage(page + 1)} disabled={page >= totalPages}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

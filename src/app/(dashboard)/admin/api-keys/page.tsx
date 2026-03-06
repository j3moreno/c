"use client";

import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import { PageLoader } from "@/components/ui/loading";
import { Key, Plus, Copy, Check } from "lucide-react";
import { toast } from "sonner";
import { formatDate } from "@/lib/utils";

interface ApiKeyItem {
  id: string;
  name: string;
  key: string;
  scopes: string[];
  isActive: boolean;
  lastUsedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
}

const SCOPE_OPTIONS = [
  "conversations:read",
  "conversations:write",
  "messages:read",
  "messages:write",
  "bots:read",
  "analytics:read",
  "organization:read",
];

export default function ApiKeysPage() {
  const [keys, setKeys] = useState<ApiKeyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newKey, setNewKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: "", scopes: [] as string[] });

  const loadKeys = () => {
    fetch("/api/api-keys")
      .then((r) => r.json())
      .then(setKeys)
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadKeys(); }, []);

  const handleCreate = async () => {
    if (!form.name) return;
    setCreating(true);
    try {
      const res = await fetch("/api/api-keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, scopes: form.scopes.length ? form.scopes : SCOPE_OPTIONS }),
      });
      if (res.ok) {
        const data = await res.json();
        setNewKey(data.key);
        loadKeys();
      } else {
        const data = await res.json();
        toast.error(data.error || "Failed");
      }
    } catch {
      toast.error("Something went wrong");
    } finally {
      setCreating(false);
    }
  };

  const copyKey = () => {
    if (newKey) {
      navigator.clipboard.writeText(newKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (loading) return <PageLoader />;

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">API Keys</h1>
          <p className="text-sm text-zinc-500 mt-1">Manage API access for external integrations</p>
        </div>
        <Button onClick={() => { setShowCreate(true); setNewKey(null); setForm({ name: "", scopes: [] }); }}>
          <Plus className="h-4 w-4 mr-2" />
          Create Key
        </Button>
      </div>

      {keys.length === 0 ? (
        <EmptyState
          icon={Key}
          title="No API keys"
          description="Create an API key to integrate with external services"
          actionLabel="Create Key"
          onAction={() => setShowCreate(true)}
        />
      ) : (
        <Card className="p-0 overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800">
                <th className="text-left text-xs font-medium text-zinc-500 uppercase tracking-wider px-6 py-3">Name</th>
                <th className="text-left text-xs font-medium text-zinc-500 uppercase tracking-wider px-6 py-3">Key</th>
                <th className="text-left text-xs font-medium text-zinc-500 uppercase tracking-wider px-6 py-3">Status</th>
                <th className="text-left text-xs font-medium text-zinc-500 uppercase tracking-wider px-6 py-3">Last Used</th>
                <th className="text-left text-xs font-medium text-zinc-500 uppercase tracking-wider px-6 py-3">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {keys.map((k) => (
                <tr key={k.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                  <td className="px-6 py-4 text-sm font-medium text-zinc-900 dark:text-zinc-100">{k.name}</td>
                  <td className="px-6 py-4 text-sm text-zinc-500 font-mono">{k.key}</td>
                  <td className="px-6 py-4">
                    <Badge variant={k.isActive ? "success" : "danger"}>
                      {k.isActive ? "Active" : "Revoked"}
                    </Badge>
                  </td>
                  <td className="px-6 py-4 text-sm text-zinc-500">
                    {k.lastUsedAt ? formatDate(k.lastUsedAt) : "Never"}
                  </td>
                  <td className="px-6 py-4 text-sm text-zinc-500">{formatDate(k.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {/* Create Modal */}
      <Modal open={showCreate} onClose={() => setShowCreate(false)} title={newKey ? "API Key Created" : "Create API Key"}>
        {newKey ? (
          <div className="space-y-4">
            <p className="text-sm text-zinc-500">
              Copy this key now. You won&apos;t be able to see it again.
            </p>
            <div className="flex items-center gap-2 p-3 rounded-lg bg-zinc-100 dark:bg-zinc-800">
              <code className="flex-1 text-sm font-mono break-all text-zinc-900 dark:text-zinc-100">
                {newKey}
              </code>
              <button onClick={copyKey} className="p-1.5 rounded hover:bg-zinc-200 dark:hover:bg-zinc-700 cursor-pointer">
                {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4 text-zinc-400" />}
              </button>
            </div>
            <Button onClick={() => setShowCreate(false)} className="w-full">
              Done
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <Input
              id="keyName"
              label="Key Name"
              placeholder="Production API"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">Scopes</label>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {SCOPE_OPTIONS.map((scope) => (
                  <label key={scope} className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
                    <input
                      type="checkbox"
                      checked={form.scopes.includes(scope)}
                      onChange={(e) => {
                        setForm({
                          ...form,
                          scopes: e.target.checked
                            ? [...form.scopes, scope]
                            : form.scopes.filter((s) => s !== scope),
                        });
                      }}
                      className="rounded border-zinc-300"
                    />
                    {scope}
                  </label>
                ))}
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <Button variant="secondary" onClick={() => setShowCreate(false)} className="flex-1">Cancel</Button>
              <Button onClick={handleCreate} loading={creating} disabled={!form.name} className="flex-1">Create Key</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

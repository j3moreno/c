"use client";

import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import { PageLoader } from "@/components/ui/loading";
import { Bot, Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

interface BotItem {
  id: string;
  name: string;
  description?: string;
  category: string;
  systemPrompt?: string;
  isActive: boolean;
  createdAt: string;
}

const CATEGORIES = [
  { value: "general", label: "General" },
  { value: "sales", label: "Sales" },
  { value: "support", label: "Support" },
  { value: "marketing", label: "Marketing" },
  { value: "legal", label: "Legal" },
  { value: "hr", label: "Human Resources" },
  { value: "custom", label: "Custom" },
];

export default function BotsPage() {
  const [bots, setBots] = useState<BotItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    name: "",
    description: "",
    category: "general",
    systemPrompt: "",
  });

  const loadBots = () => {
    fetch("/api/bots")
      .then((r) => r.json())
      .then(setBots)
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadBots(); }, []);

  const handleCreate = async () => {
    if (!form.name) return;
    setCreating(true);
    try {
      const res = await fetch("/api/bots", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        toast.success("Bot created!");
        setShowCreate(false);
        setForm({ name: "", description: "", category: "general", systemPrompt: "" });
        loadBots();
      } else {
        const data = await res.json();
        toast.error(data.error || "Failed to create bot");
      }
    } catch {
      toast.error("Something went wrong");
    } finally {
      setCreating(false);
    }
  };

  if (loading) return <PageLoader />;

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Bots</h1>
          <p className="text-sm text-zinc-500 mt-1">Create and manage AI assistants</p>
        </div>
        <Button onClick={() => setShowCreate(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Create Bot
        </Button>
      </div>

      {bots.length === 0 ? (
        <EmptyState
          icon={Bot}
          title="No bots yet"
          description="Create your first AI bot to start chatting"
          actionLabel="Create Bot"
          onAction={() => setShowCreate(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {bots.map((bot) => (
            <Card key={bot.id} className="p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between mb-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center">
                    <Bot className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                  </div>
                  <Badge variant={bot.isActive ? "success" : "danger"}>
                    {bot.isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>
                <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">
                  {bot.name}
                </h3>
                {bot.description && (
                  <p className="text-sm text-zinc-500 mt-1 line-clamp-2">
                    {bot.description}
                  </p>
                )}
                <Badge className="mt-2">{bot.category}</Badge>
              </div>
              <div className="flex gap-2 mt-4 pt-4 border-t border-zinc-100 dark:border-zinc-800">
                <Button variant="ghost" size="sm" className="flex-1">
                  <Pencil className="h-3.5 w-3.5 mr-1" />
                  Edit
                </Button>
                <Button variant="ghost" size="sm">
                  <Trash2 className="h-3.5 w-3.5 text-red-500" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create Modal */}
      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Create Bot">
        <div className="space-y-4">
          <Input
            id="botName"
            label="Bot Name"
            placeholder="Sales Assistant"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <Input
            id="botDescription"
            label="Description"
            placeholder="Helps with sales inquiries..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <Select
            id="botCategory"
            label="Category"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            options={CATEGORIES}
          />
          <Textarea
            id="systemPrompt"
            label="System Prompt"
            placeholder="You are a helpful sales assistant..."
            value={form.systemPrompt}
            onChange={(e) => setForm({ ...form, systemPrompt: e.target.value })}
            rows={4}
          />
          <div className="flex gap-3 pt-2">
            <Button variant="secondary" onClick={() => setShowCreate(false)} className="flex-1">
              Cancel
            </Button>
            <Button onClick={handleCreate} loading={creating} disabled={!form.name} className="flex-1">
              Create Bot
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

"use client";

import { useState, useEffect } from "react";
import { Card, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import { PageLoader } from "@/components/ui/loading";
import { Brain, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

interface Memory {
  id: string;
  type: string;
  key: string;
  value: string;
  createdAt: string;
  updatedAt: string;
}

export default function MemoryPage() {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ type: "LONG_TERM", key: "", value: "" });

  const load = () => {
    fetch("/api/memory")
      .then((r) => r.json())
      .then(setMemories)
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async () => {
    if (!form.key || !form.value) return;
    try {
      const res = await fetch("/api/memory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        toast.success("Memory saved!");
        setShowCreate(false);
        setForm({ type: "LONG_TERM", key: "", value: "" });
        load();
      }
    } catch {
      toast.error("Failed");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await fetch(`/api/memory?id=${id}`, { method: "DELETE" });
      setMemories(memories.filter((m) => m.id !== id));
      toast.success("Memory deleted");
    } catch {
      toast.error("Failed to delete");
    }
  };

  if (loading) return <PageLoader />;

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Memory</h1>
          <p className="text-sm text-zinc-500 mt-1">Manage what the AI remembers about you</p>
        </div>
        <Button onClick={() => setShowCreate(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Memory
        </Button>
      </div>

      {memories.length === 0 ? (
        <EmptyState
          icon={Brain}
          title="No memories saved"
          description="Add facts about yourself for the AI to remember across conversations"
          actionLabel="Add Memory"
          onAction={() => setShowCreate(true)}
        />
      ) : (
        <div className="space-y-3">
          {memories.map((memory) => (
            <Card key={memory.id} className="p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-sm text-zinc-900 dark:text-zinc-100">
                      {memory.key}
                    </span>
                    <Badge variant={memory.type === "LONG_TERM" ? "info" : memory.type === "SEMANTIC" ? "success" : "default"}>
                      {memory.type.replace("_", " ")}
                    </Badge>
                  </div>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400 whitespace-pre-wrap">
                    {memory.value}
                  </p>
                </div>
                <button
                  onClick={() => handleDelete(memory.id)}
                  className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-zinc-400 hover:text-red-500 cursor-pointer shrink-0 ml-2"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Add Memory">
        <div className="space-y-4">
          <Select
            id="memType"
            label="Type"
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value })}
            options={[
              { value: "LONG_TERM", label: "Long Term" },
              { value: "SHORT_TERM", label: "Short Term" },
              { value: "SEMANTIC", label: "Semantic" },
            ]}
          />
          <Input
            id="memKey"
            label="Key"
            placeholder="e.g., Occupation, Language, Timezone"
            value={form.key}
            onChange={(e) => setForm({ ...form, key: e.target.value })}
          />
          <Textarea
            id="memValue"
            label="Value"
            placeholder="Software Engineer at Acme Inc."
            value={form.value}
            onChange={(e) => setForm({ ...form, value: e.target.value })}
            rows={3}
          />
          <div className="flex gap-3 pt-2">
            <Button variant="secondary" onClick={() => setShowCreate(false)} className="flex-1">Cancel</Button>
            <Button onClick={handleCreate} disabled={!form.key || !form.value} className="flex-1">Save Memory</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

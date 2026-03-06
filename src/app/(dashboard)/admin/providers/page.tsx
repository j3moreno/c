"use client";

import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import { PageLoader } from "@/components/ui/loading";
import { Zap, Plus } from "lucide-react";
import { toast } from "sonner";

interface Provider {
  id: string;
  name: string;
  provider: string;
  models: string[];
  isActive: boolean;
  createdAt: string;
}

const PROVIDER_OPTIONS = [
  { value: "openai", label: "OpenAI" },
  { value: "anthropic", label: "Anthropic" },
  { value: "google", label: "Google AI" },
  { value: "mistral", label: "Mistral" },
  { value: "deepseek", label: "DeepSeek" },
  { value: "custom", label: "Custom (OpenAI-compatible)" },
];

const DEFAULT_MODELS: Record<string, string[]> = {
  openai: ["gpt-4o", "gpt-4o-mini", "gpt-4-turbo", "o1", "o1-mini"],
  anthropic: ["claude-sonnet-4-20250514", "claude-haiku-4-5-20251001", "claude-opus-4-20250514"],
  google: ["gemini-2.0-flash", "gemini-2.0-pro", "gemini-1.5-flash"],
  mistral: ["mistral-large-latest", "mistral-medium-latest", "mistral-small-latest"],
  deepseek: ["deepseek-chat", "deepseek-coder"],
  custom: [],
};

export default function ProvidersPage() {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    name: "",
    provider: "openai",
    apiKey: "",
    baseUrl: "",
    models: [] as string[],
  });

  const loadProviders = () => {
    fetch("/api/providers")
      .then((r) => r.json())
      .then(setProviders)
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadProviders(); }, []);

  const handleCreate = async () => {
    if (!form.name || !form.apiKey) return;
    setCreating(true);
    try {
      const res = await fetch("/api/providers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          baseUrl: form.baseUrl || null,
          models: form.models.length ? form.models : DEFAULT_MODELS[form.provider] || [],
        }),
      });
      if (res.ok) {
        toast.success("Provider configured!");
        setShowCreate(false);
        setForm({ name: "", provider: "openai", apiKey: "", baseUrl: "", models: [] });
        loadProviders();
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

  if (loading) return <PageLoader />;

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
            AI Providers
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Configure AI providers and API keys
          </p>
        </div>
        <Button onClick={() => setShowCreate(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Provider
        </Button>
      </div>

      {providers.length === 0 ? (
        <EmptyState
          icon={Zap}
          title="No providers configured"
          description="Add an AI provider to start using chatbots"
          actionLabel="Add Provider"
          onAction={() => setShowCreate(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {providers.map((p) => (
            <Card key={p.id} className="p-5">
              <div className="flex items-start justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/50 flex items-center justify-center">
                  <Zap className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                </div>
                <Badge variant={p.isActive ? "success" : "danger"}>
                  {p.isActive ? "Active" : "Inactive"}
                </Badge>
              </div>
              <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">
                {p.name}
              </h3>
              <p className="text-sm text-zinc-500 mt-0.5">{p.provider}</p>
              <div className="flex flex-wrap gap-1 mt-3">
                {(p.models as string[]).slice(0, 3).map((m) => (
                  <Badge key={m} variant="info">{m}</Badge>
                ))}
                {(p.models as string[]).length > 3 && (
                  <Badge>+{(p.models as string[]).length - 3} more</Badge>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create Modal */}
      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Add AI Provider">
        <div className="space-y-4">
          <Input
            id="providerName"
            label="Display Name"
            placeholder="My OpenAI Key"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <Select
            id="providerType"
            label="Provider"
            value={form.provider}
            onChange={(e) => setForm({ ...form, provider: e.target.value })}
            options={PROVIDER_OPTIONS}
          />
          <Input
            id="providerApiKey"
            label="API Key"
            type="password"
            placeholder="sk-..."
            value={form.apiKey}
            onChange={(e) => setForm({ ...form, apiKey: e.target.value })}
          />
          {(form.provider === "custom" || form.provider === "deepseek") && (
            <Input
              id="providerBaseUrl"
              label="Base URL"
              placeholder="https://api.example.com/v1"
              value={form.baseUrl}
              onChange={(e) => setForm({ ...form, baseUrl: e.target.value })}
            />
          )}
          <div>
            <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
              Available Models
            </p>
            <div className="flex flex-wrap gap-1.5">
              {(DEFAULT_MODELS[form.provider] || []).map((m) => (
                <Badge key={m} variant="info">{m}</Badge>
              ))}
              {(DEFAULT_MODELS[form.provider] || []).length === 0 && (
                <p className="text-xs text-zinc-400">Models will be auto-detected</p>
              )}
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <Button variant="secondary" onClick={() => setShowCreate(false)} className="flex-1">
              Cancel
            </Button>
            <Button onClick={handleCreate} loading={creating} disabled={!form.name || !form.apiKey} className="flex-1">
              Add Provider
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

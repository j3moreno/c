"use client";

import { useState, useEffect } from "react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Bot, Zap } from "lucide-react";

interface BotOption {
  id: string;
  name: string;
  description?: string;
  category: string;
}

interface ProviderOption {
  id: string;
  name: string;
  provider: string;
  models: string[];
}

interface NewChatDialogProps {
  open: boolean;
  onClose: () => void;
  onCreateConversation: (data: {
    botId: string;
    providerConfigId?: string;
    model?: string;
    title?: string;
    systemPrompt?: string;
    temperature?: number;
  }) => void;
}

export function NewChatDialog({
  open,
  onClose,
  onCreateConversation,
}: NewChatDialogProps) {
  const [bots, setBots] = useState<BotOption[]>([]);
  const [providers, setProviders] = useState<ProviderOption[]>([]);
  const [selectedBot, setSelectedBot] = useState("");
  const [selectedProvider, setSelectedProvider] = useState("");
  const [selectedModel, setSelectedModel] = useState("");
  const [title, setTitle] = useState("");
  const [systemPrompt, setSystemPrompt] = useState("");
  const [temperature, setTemperature] = useState(0.7);
  const [showAdvanced, setShowAdvanced] = useState(false);

  useEffect(() => {
    if (open) {
      fetch("/api/bots")
        .then((r) => r.json())
        .then(setBots)
        .catch(() => {});
      fetch("/api/providers")
        .then((r) => r.json())
        .then(setProviders)
        .catch(() => {});
    }
  }, [open]);

  const currentProvider = providers.find((p) => p.id === selectedProvider);
  const models = (currentProvider?.models as string[]) || [];

  const handleCreate = () => {
    if (!selectedBot) return;
    onCreateConversation({
      botId: selectedBot,
      providerConfigId: selectedProvider || undefined,
      model: selectedModel || undefined,
      title: title || undefined,
      systemPrompt: systemPrompt || undefined,
      temperature,
    });
    // Reset
    setTitle("");
    setSystemPrompt("");
    setSelectedBot("");
    setSelectedProvider("");
    setSelectedModel("");
    setTemperature(0.7);
    setShowAdvanced(false);
  };

  return (
    <Modal open={open} onClose={onClose} title="New Conversation">
      <div className="space-y-4">
        <Input
          id="title"
          label="Title (optional)"
          placeholder="Conversation title..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        {/* Bot selection */}
        <div>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
            Select Bot
          </label>
          <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto">
            {bots.map((bot) => (
              <button
                key={bot.id}
                onClick={() => setSelectedBot(bot.id)}
                className={`flex items-center gap-2 p-3 rounded-lg border text-left text-sm transition-all cursor-pointer ${
                  selectedBot === bot.id
                    ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20"
                    : "border-zinc-200 dark:border-zinc-700 hover:border-zinc-300"
                }`}
              >
                <Bot className="h-4 w-4 text-indigo-500 shrink-0" />
                <div className="min-w-0">
                  <p className="font-medium truncate text-zinc-900 dark:text-zinc-100">
                    {bot.name}
                  </p>
                  <p className="text-xs text-zinc-500 truncate">
                    {bot.category}
                  </p>
                </div>
              </button>
            ))}
          </div>
          {bots.length === 0 && (
            <p className="text-sm text-zinc-400 py-4 text-center">
              No bots available. Create one in the admin panel.
            </p>
          )}
        </div>

        {/* Provider selection */}
        {providers.length > 0 && (
          <Select
            id="provider"
            label="AI Provider"
            value={selectedProvider}
            onChange={(e) => {
              setSelectedProvider(e.target.value);
              setSelectedModel("");
            }}
            options={[
              { value: "", label: "Select provider..." },
              ...providers.map((p) => ({
                value: p.id,
                label: `${p.name} (${p.provider})`,
              })),
            ]}
          />
        )}

        {models.length > 0 && (
          <Select
            id="model"
            label="Model"
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value)}
            options={[
              { value: "", label: "Default model" },
              ...models.map((m) => ({ value: m, label: m })),
            ]}
          />
        )}

        {/* Advanced */}
        <button
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="text-sm text-indigo-600 hover:text-indigo-700 font-medium cursor-pointer"
        >
          {showAdvanced ? "Hide" : "Show"} advanced options
        </button>

        {showAdvanced && (
          <div className="space-y-3 border-t border-zinc-200 dark:border-zinc-800 pt-3">
            <Textarea
              id="systemPrompt"
              label="System Prompt Override"
              placeholder="Custom instructions for this conversation..."
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              rows={3}
            />
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                Temperature: {temperature}
              </label>
              <input
                type="range"
                min="0"
                max="2"
                step="0.1"
                value={temperature}
                onChange={(e) => setTemperature(parseFloat(e.target.value))}
                className="w-full"
              />
            </div>
          </div>
        )}

        <div className="flex gap-3 pt-2">
          <Button variant="secondary" onClick={onClose} className="flex-1">
            Cancel
          </Button>
          <Button
            onClick={handleCreate}
            disabled={!selectedBot}
            className="flex-1"
          >
            Start Chat
          </Button>
        </div>
      </div>
    </Modal>
  );
}

"use client";

import { useState, useEffect } from "react";
import { Card, CardTitle, CardDescription } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { PageLoader } from "@/components/ui/loading";
import { toast } from "sonner";

const PREFERENCE_FIELDS = [
  { key: "response_tone", label: "Response Tone", options: ["Professional", "Casual", "Friendly", "Formal", "Technical"] },
  { key: "language", label: "Preferred Language", options: ["English", "Spanish", "French", "German", "Portuguese", "Chinese", "Japanese"] },
  { key: "response_length", label: "Response Length", options: ["Concise", "Medium", "Detailed", "Comprehensive"] },
  { key: "area", label: "Professional Area", options: ["Engineering", "Marketing", "Sales", "Support", "Legal", "Finance", "HR", "Design", "General"] },
  { key: "communication_style", label: "Communication Style", options: ["Direct", "Explanatory", "Step-by-step", "Socratic"] },
  { key: "format", label: "Preferred Format", options: ["Plain text", "Markdown", "Bullet points", "Structured"] },
];

export default function PreferencesPage() {
  const [prefs, setPrefs] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/preferences")
      .then((r) => r.json())
      .then((data: { key: string; value: string }[]) => {
        const map: Record<string, string> = {};
        data.forEach((p) => { map[p.key] = p.value; });
        setPrefs(map);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      for (const [key, value] of Object.entries(prefs)) {
        if (value) {
          await fetch("/api/preferences", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ key, value }),
          });
        }
      }
      toast.success("Preferences saved!");
    } catch {
      toast.error("Failed to save preferences");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <PageLoader />;

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
          Preferences
        </h1>
        <p className="text-sm text-zinc-500 mt-1">
          Customize how AI responds to you
        </p>
      </div>

      <Card>
        <CardTitle>AI Response Preferences</CardTitle>
        <CardDescription>
          These preferences will be included in the context for all your conversations
        </CardDescription>
        <div className="space-y-4 mt-4">
          {PREFERENCE_FIELDS.map((field) => (
            <Select
              key={field.key}
              id={field.key}
              label={field.label}
              value={prefs[field.key] || ""}
              onChange={(e) => setPrefs({ ...prefs, [field.key]: e.target.value })}
              options={[
                { value: "", label: "Not set" },
                ...field.options.map((o) => ({ value: o, label: o })),
              ]}
            />
          ))}
          <Button onClick={handleSave} loading={saving}>
            Save Preferences
          </Button>
        </div>
      </Card>
    </div>
  );
}

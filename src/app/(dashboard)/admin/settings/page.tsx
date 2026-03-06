"use client";

import { Card, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Settings } from "lucide-react";

export default function OrgSettingsPage() {
  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
          Organization Settings
        </h1>
        <p className="text-sm text-zinc-500 mt-1">
          Configure your organization
        </p>
      </div>

      <Card>
        <CardTitle>General</CardTitle>
        <CardDescription>Update your organization details</CardDescription>
        <div className="space-y-4 mt-4">
          <Input id="orgName" label="Organization Name" placeholder="Acme Inc." />
          <Input id="orgSlug" label="Slug" placeholder="acme-inc" disabled />
          <Button>Save Changes</Button>
        </div>
      </Card>

      <Card>
        <CardTitle>Branding</CardTitle>
        <CardDescription>Customize the look and feel</CardDescription>
        <div className="space-y-4 mt-4">
          <Input id="logo" label="Logo URL" placeholder="https://..." />
          <Input id="primaryColor" label="Primary Color" placeholder="#4f46e5" />
          <Button>Save Branding</Button>
        </div>
      </Card>

      <Card>
        <CardTitle>Danger Zone</CardTitle>
        <CardDescription>Irreversible actions</CardDescription>
        <div className="mt-4">
          <Button variant="danger">Delete Organization</Button>
        </div>
      </Card>
    </div>
  );
}

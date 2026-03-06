"use client";

import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageLoader } from "@/components/ui/loading";
import { Shield, Users } from "lucide-react";

interface Role {
  id: string;
  name: string;
  description?: string;
  isSystem: boolean;
  permissions: { permission: { key: string; name: string; category: string } }[];
  _count: { members: number };
}

export default function RolesPage() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/organizations/roles")
      .then((r) => r.json())
      .then(setRoles)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader />;

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
          Roles & Permissions
        </h1>
        <p className="text-sm text-zinc-500 mt-1">
          Manage access control for your organization
        </p>
      </div>

      <div className="space-y-4">
        {roles.map((role) => (
          <Card key={role.id} className="p-5">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center">
                  <Shield className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">
                    {role.name}
                  </h3>
                  {role.description && (
                    <p className="text-sm text-zinc-500">{role.description}</p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="info">
                  <Users className="h-3 w-3 mr-1" />
                  {role._count.members} members
                </Badge>
                {role.isSystem && <Badge>System</Badge>}
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {role.permissions.map((rp) => (
                <Badge key={rp.permission.key} variant="default">
                  {rp.permission.name}
                </Badge>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

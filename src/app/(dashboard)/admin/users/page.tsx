"use client";

import { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import { PageLoader } from "@/components/ui/loading";
import { Users, UserPlus, Shield, MoreVertical } from "lucide-react";
import { toast } from "sonner";
import { formatDate } from "@/lib/utils";

interface Member {
  id: string;
  isActive: boolean;
  joinedAt: string;
  user: { id: string; name: string; email: string; image?: string };
  role: { id: string; name: string };
}

interface RoleOption {
  id: string;
  name: string;
}

export default function UsersPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [showInvite, setShowInvite] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("");
  const [inviting, setInviting] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch("/api/organizations/users").then((r) => r.json()),
      fetch("/api/organizations/roles").then((r) => r.json()),
    ])
      .then(([m, r]) => {
        setMembers(m);
        setRoles(r);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleInvite = async () => {
    if (!inviteEmail || !inviteRole) return;
    setInviting(true);
    try {
      const res = await fetch("/api/organizations/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: inviteEmail, roleId: inviteRole }),
      });
      if (res.ok) {
        toast.success("Invitation sent!");
        setShowInvite(false);
        setInviteEmail("");
        setInviteRole("");
      } else {
        const data = await res.json();
        toast.error(data.error || "Failed to send invitation");
      }
    } catch {
      toast.error("Something went wrong");
    } finally {
      setInviting(false);
    }
  };

  if (loading) return <PageLoader />;

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
            Users
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Manage your organization members
          </p>
        </div>
        <Button onClick={() => setShowInvite(true)}>
          <UserPlus className="h-4 w-4 mr-2" />
          Invite User
        </Button>
      </div>

      <Card className="p-0 overflow-hidden">
        {members.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No members yet"
            description="Invite team members to start collaborating"
            actionLabel="Invite User"
            onAction={() => setShowInvite(true)}
          />
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800">
                <th className="text-left text-xs font-medium text-zinc-500 uppercase tracking-wider px-6 py-3">
                  User
                </th>
                <th className="text-left text-xs font-medium text-zinc-500 uppercase tracking-wider px-6 py-3">
                  Role
                </th>
                <th className="text-left text-xs font-medium text-zinc-500 uppercase tracking-wider px-6 py-3">
                  Status
                </th>
                <th className="text-left text-xs font-medium text-zinc-500 uppercase tracking-wider px-6 py-3">
                  Joined
                </th>
                <th className="px-6 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {members.map((member) => (
                <tr key={member.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <Avatar name={member.user.name} size="sm" src={member.user.image} />
                      <div>
                        <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                          {member.user.name}
                        </p>
                        <p className="text-xs text-zinc-500">{member.user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <Badge variant={member.role.name === "Owner" ? "info" : "default"}>
                      <Shield className="h-3 w-3 mr-1" />
                      {member.role.name}
                    </Badge>
                  </td>
                  <td className="px-6 py-4">
                    <Badge variant={member.isActive ? "success" : "danger"}>
                      {member.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </td>
                  <td className="px-6 py-4 text-sm text-zinc-500">
                    {formatDate(member.joinedAt)}
                  </td>
                  <td className="px-6 py-4">
                    <button className="p-1 rounded hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-400 cursor-pointer">
                      <MoreVertical className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      {/* Invite Modal */}
      <Modal open={showInvite} onClose={() => setShowInvite(false)} title="Invite User">
        <div className="space-y-4">
          <Input
            id="inviteEmail"
            label="Email Address"
            type="email"
            placeholder="colleague@company.com"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
          />
          <Select
            id="inviteRole"
            label="Role"
            value={inviteRole}
            onChange={(e) => setInviteRole(e.target.value)}
            options={[
              { value: "", label: "Select role..." },
              ...roles.map((r) => ({ value: r.id, label: r.name })),
            ]}
          />
          <div className="flex gap-3 pt-2">
            <Button variant="secondary" onClick={() => setShowInvite(false)} className="flex-1">
              Cancel
            </Button>
            <Button onClick={handleInvite} loading={inviting} disabled={!inviteEmail || !inviteRole} className="flex-1">
              Send Invitation
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

"use client";

import { useCurrentSession } from "@/hooks/use-session";
import { Card, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

export default function ProfilePage() {
  const { user, role, organizationName } = useCurrentSession();

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
          Profile
        </h1>
        <p className="text-sm text-zinc-500 mt-1">Manage your personal settings</p>
      </div>

      <Card>
        <div className="flex items-center gap-4 mb-6">
          <Avatar name={user?.name ?? ""} size="lg" />
          <div>
            <p className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              {user?.name}
            </p>
            <p className="text-sm text-zinc-500">{user?.email}</p>
            <div className="flex gap-2 mt-1">
              <Badge variant="info">{role}</Badge>
              <Badge>{organizationName}</Badge>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <Input id="name" label="Full Name" defaultValue={user?.name ?? ""} />
          <Input id="email" label="Email" defaultValue={user?.email ?? ""} disabled />
          <Button>Update Profile</Button>
        </div>
      </Card>

      <Card>
        <CardTitle>Change Password</CardTitle>
        <div className="space-y-4 mt-4">
          <Input id="currentPassword" label="Current Password" type="password" />
          <Input id="newPassword" label="New Password" type="password" />
          <Input id="confirmPassword" label="Confirm New Password" type="password" />
          <Button>Change Password</Button>
        </div>
      </Card>
    </div>
  );
}

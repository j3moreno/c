import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { type PermissionKey } from "./constants";

export async function getCurrentUser() {
  const session = await auth();
  if (!session?.user?.id) return null;
  return session;
}

export async function requireAuth() {
  const session = await getCurrentUser();
  if (!session) {
    throw new Error("Unauthorized");
  }
  return session;
}

export async function requirePermission(permission: PermissionKey) {
  const session = await requireAuth();
  const permissions = (session as any).permissions as string[] | undefined;

  if (!permissions?.includes(permission)) {
    throw new Error("Forbidden: insufficient permissions");
  }

  return session;
}

export async function hasPermission(
  userId: string,
  organizationId: string,
  permission: PermissionKey
): Promise<boolean> {
  const membership = await db.organizationMember.findUnique({
    where: {
      userId_organizationId: { userId, organizationId },
    },
    include: {
      role: {
        include: {
          permissions: {
            include: { permission: true },
          },
        },
      },
    },
  });

  if (!membership || !membership.isActive) return false;

  return membership.role.permissions.some(
    (rp) => rp.permission.key === permission
  );
}

export function checkSessionPermission(
  session: any,
  permission: PermissionKey
): boolean {
  return session?.permissions?.includes(permission) ?? false;
}

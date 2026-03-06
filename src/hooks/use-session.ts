"use client";

import { useSession as useNextAuthSession } from "next-auth/react";

export function useCurrentSession() {
  const { data: session, status } = useNextAuthSession();

  return {
    session,
    user: session?.user,
    organizationId: (session as any)?.organizationId as string | undefined,
    organizationName: (session as any)?.organizationName as string | undefined,
    role: (session as any)?.role as string | undefined,
    permissions: ((session as any)?.permissions ?? []) as string[],
    isLoading: status === "loading",
    isAuthenticated: status === "authenticated",
  };
}

export function useHasPermission(permission: string): boolean {
  const { permissions } = useCurrentSession();
  return permissions.includes(permission);
}

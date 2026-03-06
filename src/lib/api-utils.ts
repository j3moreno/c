import { NextResponse } from "next/server";
import { ZodSchema, ZodError } from "zod";
import { auth } from "@/lib/auth";
import { type PermissionKey } from "@/lib/permissions";
import { db } from "@/lib/db";

export function jsonResponse(data: unknown, status = 200) {
  return NextResponse.json(data, { status });
}

export function errorResponse(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function parseBody<T>(
  request: Request,
  schema: ZodSchema<T>
): Promise<T> {
  const body = await request.json();
  return schema.parse(body);
}

export async function withAuth(
  handler: (session: any) => Promise<NextResponse>
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return errorResponse("Unauthorized", 401);
    }
    return await handler(session);
  } catch (error) {
    if (error instanceof ZodError) {
      return errorResponse(error.errors[0]?.message ?? "Validation error", 422);
    }
    console.error("API Error:", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    return errorResponse(message, 500);
  }
}

export async function withPermission(
  permission: PermissionKey,
  handler: (session: any) => Promise<NextResponse>
) {
  return withAuth(async (session) => {
    const permissions = session.permissions as string[] | undefined;
    if (!permissions?.includes(permission)) {
      return errorResponse("Forbidden: insufficient permissions", 403);
    }
    return handler(session);
  });
}

export async function withApiKey(
  handler: (orgId: string, scopes: string[]) => Promise<NextResponse>
) {
  return async (request: Request) => {
    const authHeader = request.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return errorResponse("Missing API key", 401);
    }

    const key = authHeader.slice(7);
    const apiKey = await db.apiKey.findUnique({ where: { key } });

    if (!apiKey || !apiKey.isActive) {
      return errorResponse("Invalid API key", 401);
    }

    if (apiKey.expiresAt && apiKey.expiresAt < new Date()) {
      return errorResponse("API key expired", 401);
    }

    await db.apiKey.update({
      where: { id: apiKey.id },
      data: { lastUsedAt: new Date() },
    });

    return handler(apiKey.organizationId, apiKey.scopes as string[]);
  };
}

export async function createAuditLog(
  organizationId: string,
  action: string,
  entity: string,
  entityId?: string,
  userId?: string,
  details?: Record<string, unknown>
) {
  await db.auditLog.create({
    data: {
      organizationId,
      action,
      entity,
      entityId,
      userId,
      details: (details ?? {}) as any,
    },
  });
}

export async function trackAnalytics(
  organizationId: string,
  event: string,
  userId?: string,
  properties?: Record<string, unknown>
) {
  await db.analyticsEvent.create({
    data: {
      organizationId,
      event,
      userId: userId ?? null,
      properties: (properties ?? {}) as any,
    },
  });
}

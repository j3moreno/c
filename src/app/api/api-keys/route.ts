import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { createApiKeySchema } from "@/lib/validations";
import { generateApiKey } from "@/lib/utils";
import { createAuditLog } from "@/lib/api-utils";
import bcrypt from "bcryptjs";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const orgId = (session as any).organizationId;
  const permissions = (session as any).permissions as string[];
  if (!permissions?.includes("manage_api_keys")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const apiKeys = await db.apiKey.findMany({
    where: { organizationId: orgId },
    select: {
      id: true,
      name: true,
      key: true,
      scopes: true,
      isActive: true,
      lastUsedAt: true,
      expiresAt: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });

  // Mask keys (show only first 8 + last 4 chars)
  const masked = apiKeys.map((k) => ({
    ...k,
    key: k.key.slice(0, 8) + "..." + k.key.slice(-4),
  }));

  return NextResponse.json(masked);
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const orgId = (session as any).organizationId;
  const permissions = (session as any).permissions as string[];
  if (!permissions?.includes("manage_api_keys")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const data = createApiKeySchema.parse(body);

    const key = generateApiKey();
    const hashedKey = await bcrypt.hash(key, 10);

    const apiKey = await db.apiKey.create({
      data: {
        name: data.name,
        key,
        hashedKey,
        scopes: data.scopes,
        organizationId: orgId,
        expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
      },
    });

    await createAuditLog(orgId, "create", "api_key", apiKey.id, session.user.id);

    // Return full key only on creation
    return NextResponse.json({ id: apiKey.id, name: apiKey.name, key }, { status: 201 });
  } catch (error: any) {
    if (error.name === "ZodError") {
      return NextResponse.json({ error: error.errors[0]?.message }, { status: 422 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

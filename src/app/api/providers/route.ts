import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { createProviderSchema } from "@/lib/validations";
import { createAuditLog } from "@/lib/api-utils";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const orgId = (session as any).organizationId;
  if (!orgId) return NextResponse.json([]);

  const providers = await db.providerConfig.findMany({
    where: { organizationId: orgId, isActive: true },
    select: {
      id: true,
      provider: true,
      name: true,
      models: true,
      isActive: true,
      baseUrl: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(providers);
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const orgId = (session as any).organizationId;
  const permissions = (session as any).permissions as string[];
  if (!permissions?.includes("configure_providers")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const data = createProviderSchema.parse(body);

    const providerConfig = await db.providerConfig.create({
      data: {
        provider: data.provider,
        name: data.name,
        apiKey: data.apiKey,
        baseUrl: data.baseUrl,
        models: data.models ?? [],
        organizationId: orgId,
      },
    });

    await createAuditLog(orgId, "create", "provider_config", providerConfig.id, session.user.id);

    return NextResponse.json(
      { id: providerConfig.id, provider: providerConfig.provider, name: providerConfig.name },
      { status: 201 }
    );
  } catch (error: any) {
    if (error.name === "ZodError") {
      return NextResponse.json({ error: error.errors[0]?.message }, { status: 422 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

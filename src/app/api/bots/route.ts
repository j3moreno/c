import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { createBotSchema } from "@/lib/validations";
import { createAuditLog } from "@/lib/api-utils";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const orgId = (session as any).organizationId;
  if (!orgId) return NextResponse.json([]);

  const bots = await db.bot.findMany({
    where: { organizationId: orgId, isActive: true },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(bots);
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const orgId = (session as any).organizationId;
  const permissions = (session as any).permissions as string[];
  if (!permissions?.includes("create_bots")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const data = createBotSchema.parse(body);

    const bot = await db.bot.create({
      data: {
        name: data.name,
        description: data.description,
        systemPrompt: data.systemPrompt,
        category: data.category ?? "general",
        avatar: data.avatar,
        organization: { connect: { id: orgId } },
      },
    });

    await createAuditLog(orgId, "create", "bot", bot.id, session.user.id);
    return NextResponse.json(bot, { status: 201 });
  } catch (error: any) {
    if (error.name === "ZodError") {
      return NextResponse.json({ error: error.errors[0]?.message }, { status: 422 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

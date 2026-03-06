import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { createConversationSchema } from "@/lib/validations";
import { createAuditLog, trackAnalytics } from "@/lib/api-utils";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const orgId = (session as any).organizationId;
  if (!orgId) {
    return NextResponse.json({ error: "No organization" }, { status: 400 });
  }

  const conversations = await db.conversation.findMany({
    where: {
      organizationId: orgId,
      userId: session.user.id,
      status: { not: "DELETED" },
    },
    include: {
      bot: { select: { name: true, avatar: true, category: true } },
      providerConfig: { select: { provider: true, name: true } },
      _count: { select: { messages: true } },
    },
    orderBy: { updatedAt: "desc" },
  });

  return NextResponse.json(conversations);
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const orgId = (session as any).organizationId;
  if (!orgId) {
    return NextResponse.json({ error: "No organization" }, { status: 400 });
  }

  try {
    const body = await request.json();
    const data = createConversationSchema.parse(body);

    const conversation = await db.conversation.create({
      data: {
        title: data.title ?? "New Conversation",
        organizationId: orgId,
        userId: session.user.id,
        botId: data.botId,
        providerConfigId: data.providerConfigId,
        model: data.model,
        temperature: data.temperature ?? 0.7,
        systemPrompt: data.systemPrompt,
        maxTokens: data.maxTokens,
      },
      include: {
        bot: { select: { name: true, avatar: true } },
      },
    });

    await createAuditLog(orgId, "create", "conversation", conversation.id, session.user.id);
    await trackAnalytics(orgId, "conversation_created", session.user.id, {
      botId: data.botId,
    });

    return NextResponse.json(conversation, { status: 201 });
  } catch (error: any) {
    if (error.name === "ZodError") {
      return NextResponse.json({ error: error.errors[0]?.message }, { status: 422 });
    }
    console.error("Create conversation error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

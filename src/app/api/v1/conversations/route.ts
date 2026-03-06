import { NextResponse } from "next/server";
import { db } from "@/lib/db";

async function validateApiKey(request: Request) {
  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;

  const key = authHeader.slice(7);
  const apiKey = await db.apiKey.findUnique({ where: { key } });

  if (!apiKey || !apiKey.isActive) return null;
  if (apiKey.expiresAt && apiKey.expiresAt < new Date()) return null;

  await db.apiKey.update({
    where: { id: apiKey.id },
    data: { lastUsedAt: new Date() },
  });

  return { organizationId: apiKey.organizationId, scopes: apiKey.scopes as string[] };
}

export async function GET(request: Request) {
  const auth = await validateApiKey(request);
  if (!auth) {
    return NextResponse.json({ error: "Invalid API key" }, { status: 401 });
  }

  if (!auth.scopes.includes("conversations:read")) {
    return NextResponse.json({ error: "Insufficient scope" }, { status: 403 });
  }

  const conversations = await db.conversation.findMany({
    where: { organizationId: auth.organizationId, status: "ACTIVE" },
    include: {
      bot: { select: { name: true, category: true } },
      _count: { select: { messages: true } },
    },
    orderBy: { updatedAt: "desc" },
    take: 50,
  });

  return NextResponse.json({ data: conversations });
}

export async function POST(request: Request) {
  const auth = await validateApiKey(request);
  if (!auth) {
    return NextResponse.json({ error: "Invalid API key" }, { status: 401 });
  }

  if (!auth.scopes.includes("conversations:write")) {
    return NextResponse.json({ error: "Insufficient scope" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { botId, title, model, temperature } = body;

    if (!botId) {
      return NextResponse.json({ error: "botId is required" }, { status: 400 });
    }

    // Get the first user in the org as the conversation owner
    const member = await db.organizationMember.findFirst({
      where: { organizationId: auth.organizationId },
    });

    if (!member) {
      return NextResponse.json({ error: "No users in organization" }, { status: 400 });
    }

    const conversation = await db.conversation.create({
      data: {
        title: title || "API Conversation",
        organizationId: auth.organizationId,
        userId: member.userId,
        botId,
        model,
        temperature: temperature ?? 0.7,
      },
    });

    return NextResponse.json({ data: conversation }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

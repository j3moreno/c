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

  if (!auth.scopes.includes("messages:read")) {
    return NextResponse.json({ error: "Insufficient scope" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const conversationId = searchParams.get("conversationId");

  if (!conversationId) {
    return NextResponse.json({ error: "conversationId is required" }, { status: 400 });
  }

  const conversation = await db.conversation.findUnique({
    where: { id: conversationId },
  });

  if (!conversation || conversation.organizationId !== auth.organizationId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const messages = await db.message.findMany({
    where: { conversationId },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      role: true,
      content: true,
      model: true,
      tokenCount: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ data: messages });
}

export async function POST(request: Request) {
  const auth = await validateApiKey(request);
  if (!auth) {
    return NextResponse.json({ error: "Invalid API key" }, { status: 401 });
  }

  if (!auth.scopes.includes("messages:write")) {
    return NextResponse.json({ error: "Insufficient scope" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { conversationId, content } = body;

    if (!conversationId || !content) {
      return NextResponse.json({ error: "conversationId and content are required" }, { status: 400 });
    }

    const conversation = await db.conversation.findUnique({
      where: { id: conversationId },
    });

    if (!conversation || conversation.organizationId !== auth.organizationId) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const message = await db.message.create({
      data: {
        conversationId,
        role: "USER",
        content,
        userId: conversation.userId,
      },
    });

    return NextResponse.json({ data: message }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

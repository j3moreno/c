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

  if (!auth.scopes.includes("bots:read")) {
    return NextResponse.json({ error: "Insufficient scope" }, { status: 403 });
  }

  const bots = await db.bot.findMany({
    where: { organizationId: auth.organizationId, isActive: true },
    select: {
      id: true,
      name: true,
      description: true,
      category: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ data: bots });
}

import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const conversation = await db.conversation.findUnique({
    where: { id },
    include: {
      bot: true,
      providerConfig: { select: { id: true, provider: true, name: true, models: true } },
      messages: {
        orderBy: { createdAt: "asc" },
        include: {
          attachments: true,
          voiceNote: true,
        },
      },
    },
  });

  if (!conversation) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (conversation.userId !== session.user.id) {
    const orgId = (session as any).organizationId;
    const permissions = (session as any).permissions as string[];
    if (conversation.organizationId !== orgId || !permissions?.includes("view_all_conversations")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  return NextResponse.json(conversation);
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body = await request.json();

  const conversation = await db.conversation.findUnique({ where: { id } });
  if (!conversation || conversation.userId !== session.user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const updated = await db.conversation.update({
    where: { id },
    data: {
      title: body.title ?? conversation.title,
      status: body.status ?? conversation.status,
      model: body.model ?? conversation.model,
      temperature: body.temperature ?? conversation.temperature,
    },
  });

  return NextResponse.json(updated);
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const conversation = await db.conversation.findUnique({ where: { id } });

  if (!conversation || conversation.userId !== session.user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await db.conversation.update({
    where: { id },
    data: { status: "DELETED" },
  });

  return NextResponse.json({ success: true });
}

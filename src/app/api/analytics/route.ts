import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const orgId = (session as any).organizationId;
  const permissions = (session as any).permissions as string[];
  if (!permissions?.includes("view_analytics")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const [
    totalConversations,
    totalMessages,
    activeUsers,
    totalBots,
    totalAttachments,
    recentMessages,
    usageRecords,
    messagesByRole,
  ] = await Promise.all([
    db.conversation.count({ where: { organizationId: orgId, status: "ACTIVE" } }),
    db.message.count({
      where: { conversation: { organizationId: orgId } },
    }),
    db.organizationMember.count({ where: { organizationId: orgId, isActive: true } }),
    db.bot.count({ where: { organizationId: orgId, isActive: true } }),
    db.attachment.count({ where: { organizationId: orgId } }),
    db.message.groupBy({
      by: ["createdAt"],
      where: {
        conversation: { organizationId: orgId },
        createdAt: { gte: thirtyDaysAgo },
      },
      _count: true,
    }),
    db.usageRecord.findMany({
      where: { organizationId: orgId, date: { gte: thirtyDaysAgo } },
      orderBy: { date: "asc" },
    }),
    db.message.groupBy({
      by: ["role"],
      where: { conversation: { organizationId: orgId } },
      _count: true,
    }),
  ]);

  // Aggregate messages by day
  const messagesByDay: Record<string, number> = {};
  for (const msg of recentMessages) {
    const day = msg.createdAt.toISOString().split("T")[0];
    messagesByDay[day] = (messagesByDay[day] || 0) + msg._count;
  }

  // Aggregate cost by provider
  const costByProvider: Record<string, number> = {};
  let totalCost = 0;
  for (const record of usageRecords) {
    costByProvider[record.provider] = (costByProvider[record.provider] || 0) + record.cost;
    totalCost += record.cost;
  }

  return NextResponse.json({
    overview: {
      totalConversations,
      totalMessages,
      activeUsers,
      totalBots,
      totalAttachments,
      totalCost,
    },
    messagesByDay,
    costByProvider,
    messagesByRole: messagesByRole.map((m) => ({
      role: m.role,
      count: m._count,
    })),
    usageRecords,
  });
}

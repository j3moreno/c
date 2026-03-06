import { NextResponse } from "next/server";
import { streamText } from "ai";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getAIProvider, getDefaultModel } from "@/lib/ai/providers";
import { sendMessageSchema } from "@/lib/validations";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { content, attachmentIds } = sendMessageSchema.parse(body);
    const conversationId = body.conversationId;

    if (!conversationId) {
      return NextResponse.json({ error: "conversationId is required" }, { status: 400 });
    }

    // Load conversation with bot and provider
    const conversation = await db.conversation.findUnique({
      where: { id: conversationId },
      include: {
        bot: true,
        providerConfig: true,
        messages: {
          orderBy: { createdAt: "asc" },
          take: 50,
        },
      },
    });

    if (!conversation || conversation.userId !== session.user.id) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
    }

    // Save user message
    const userMessage = await db.message.create({
      data: {
        conversationId,
        userId: session.user.id,
        role: "USER",
        content,
      },
    });

    // Link attachments if any
    if (attachmentIds?.length) {
      await db.attachment.updateMany({
        where: { id: { in: attachmentIds } },
        data: { messageId: userMessage.id, conversationId },
      });
    }

    // Load user memories for context
    const memories = await db.memory.findMany({
      where: { userId: session.user.id, type: "LONG_TERM" },
      take: 10,
    });

    const preferences = await db.userPreference.findMany({
      where: { userId: session.user.id },
    });

    // Build messages for AI
    const systemParts: string[] = [];
    if (conversation.bot.systemPrompt) {
      systemParts.push(conversation.bot.systemPrompt);
    }
    if (conversation.systemPrompt) {
      systemParts.push(conversation.systemPrompt);
    }
    if (memories.length > 0) {
      systemParts.push(
        "User memories:\n" +
          memories.map((m) => `- ${m.key}: ${m.value}`).join("\n")
      );
    }
    if (preferences.length > 0) {
      systemParts.push(
        "User preferences:\n" +
          preferences.map((p) => `- ${p.key}: ${p.value}`).join("\n")
      );
    }

    const aiMessages = conversation.messages.map((m) => ({
      role: m.role.toLowerCase() as "user" | "assistant" | "system",
      content: m.content,
    }));
    aiMessages.push({ role: "user", content });

    // Get provider
    if (!conversation.providerConfig) {
      // Save a fallback response
      const assistantMsg = await db.message.create({
        data: {
          conversationId,
          role: "ASSISTANT",
          content:
            "No AI provider configured for this conversation. Please configure a provider in the admin panel.",
        },
      });
      return NextResponse.json({ userMessage, assistantMessage: assistantMsg });
    }

    const provider = getAIProvider(
      conversation.providerConfig.provider,
      conversation.providerConfig.apiKey,
      conversation.providerConfig.baseUrl
    );

    const model =
      conversation.model ||
      getDefaultModel(conversation.providerConfig.provider);

    // Stream response
    const result = streamText({
      model: provider(model),
      system: systemParts.join("\n\n") || undefined,
      messages: aiMessages,
      temperature: conversation.temperature ?? 0.7,
      maxTokens: conversation.maxTokens ?? undefined,
      async onFinish({ text, usage }) {
        // Save assistant message
        await db.message.create({
          data: {
            conversationId,
            role: "ASSISTANT",
            content: text,
            model,
            tokenCount: (usage?.promptTokens ?? 0) + (usage?.completionTokens ?? 0),
          },
        });

        // Update conversation title if first message
        if (conversation.messages.length === 0) {
          const title =
            content.length > 60 ? content.slice(0, 57) + "..." : content;
          await db.conversation.update({
            where: { id: conversationId },
            data: { title },
          });
        }

        // Track usage
        if (usage) {
          const orgId = conversation.organizationId;
          const today = new Date();
          today.setHours(0, 0, 0, 0);

          await db.usageRecord.create({
            data: {
              organizationId: orgId,
              provider: conversation.providerConfig!.provider,
              model,
              inputTokens: usage.promptTokens ?? 0,
              outputTokens: usage.completionTokens ?? 0,
              cost: 0, // TODO: calculate based on model pricing
              date: today,
            },
          });
        }
      },
    });

    return result.toDataStreamResponse();
  } catch (error: any) {
    if (error.name === "ZodError") {
      return NextResponse.json({ error: error.errors[0]?.message }, { status: 422 });
    }
    console.error("Message error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

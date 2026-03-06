"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useChat } from "ai/react";
import { useCurrentSession } from "@/hooks/use-session";
import { useChatStore } from "@/store/chat-store";
import { MessageBubble } from "@/components/chat/message-bubble";
import { ChatInput } from "@/components/chat/chat-input";
import { NewChatDialog } from "@/components/chat/new-chat-dialog";
import { TypingIndicator } from "@/components/ui/loading";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { MessageSquare, Plus, PanelLeft, Settings2 } from "lucide-react";

interface ConversationMessage {
  id: string;
  role: "USER" | "ASSISTANT" | "SYSTEM";
  content: string;
  createdAt: string;
  attachments?: { id: string; fileName: string; fileType: string }[];
  voiceNote?: { id: string; duration?: number; transcript?: string };
}

export default function ChatPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user } = useCurrentSession();
  const { isSidebarOpen, toggleSidebar, setSelectedConversation } = useChatStore();

  const [conversationId, setConversationId] = useState<string | null>(
    searchParams.get("id")
  );
  const [historyMessages, setHistoryMessages] = useState<ConversationMessage[]>([]);
  const [showNewChat, setShowNewChat] = useState(false);
  const [botName, setBotName] = useState("AI Assistant");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const {
    messages: streamMessages,
    input,
    setInput,
    isLoading: isStreaming,
    append,
  } = useChat({
    api: "/api/messages",
    body: { conversationId },
    id: conversationId ?? undefined,
  });

  // Load conversation
  useEffect(() => {
    const id = searchParams.get("id");
    if (id) {
      setConversationId(id);
      setSelectedConversation(id);
      loadConversation(id);
    } else {
      setConversationId(null);
      setHistoryMessages([]);
    }
  }, [searchParams]);

  const loadConversation = async (id: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/conversations/${id}`);
      if (res.ok) {
        const data = await res.json();
        setHistoryMessages(data.messages || []);
        setBotName(data.bot?.name || "AI Assistant");
      }
    } catch {
      // error
    } finally {
      setLoading(false);
    }
  };

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [historyMessages, streamMessages]);

  const handleSend = useCallback(
    async (content: string) => {
      if (!conversationId) return;
      append({
        role: "user",
        content,
      });
    },
    [conversationId, append]
  );

  const handleCreateConversation = async (data: {
    botId: string;
    providerConfigId?: string;
    model?: string;
    title?: string;
    systemPrompt?: string;
    temperature?: number;
  }) => {
    try {
      const res = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        const conv = await res.json();
        setShowNewChat(false);
        router.push(`/chat?id=${conv.id}`);
      }
    } catch {
      // error
    }
  };

  // All messages: history + streaming
  const allMessages = conversationId
    ? [
        ...historyMessages.map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          createdAt: m.createdAt,
          attachments: m.attachments,
          voiceNote: m.voiceNote,
        })),
        ...streamMessages
          .filter(
            (sm) => !historyMessages.some((hm) => hm.content === sm.content && hm.role === sm.role.toUpperCase())
          )
          .map((m) => ({
            id: m.id,
            role: m.role.toUpperCase() as "USER" | "ASSISTANT",
            content: m.content,
            createdAt: new Date().toISOString(),
          })),
      ]
    : [];

  return (
    <div className="flex flex-col h-full">
      {/* Top bar */}
      <header className="flex items-center justify-between px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
        <div className="flex items-center gap-3">
          {!isSidebarOpen && (
            <button
              onClick={toggleSidebar}
              className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 cursor-pointer"
            >
              <PanelLeft className="h-5 w-5" />
            </button>
          )}
          <div>
            <h1 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {conversationId ? botName : "Chat"}
            </h1>
            {conversationId && (
              <p className="text-xs text-zinc-500">
                {allMessages.length} messages
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setShowNewChat(true)}
          >
            <Plus className="h-4 w-4" />
          </Button>
          {conversationId && (
            <Button variant="ghost" size="icon">
              <Settings2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-6">
        {!conversationId ? (
          <EmptyState
            icon={MessageSquare}
            title="Start a conversation"
            description="Create a new conversation to start chatting with an AI assistant"
            actionLabel="New Conversation"
            onAction={() => setShowNewChat(true)}
          />
        ) : allMessages.length === 0 && !loading ? (
          <EmptyState
            icon={MessageSquare}
            title="No messages yet"
            description="Send a message to start the conversation"
          />
        ) : (
          allMessages.map((msg, i) => (
            <MessageBubble
              key={msg.id || i}
              role={msg.role}
              content={msg.content}
              createdAt={msg.createdAt}
              userName={user?.name ?? undefined}
              botName={botName}
              attachments={(msg as any).attachments}
              voiceNote={(msg as any).voiceNote}
              isStreaming={
                isStreaming &&
                i === allMessages.length - 1 &&
                msg.role === "ASSISTANT"
              }
            />
          ))
        )}
        {isStreaming &&
          allMessages.length > 0 &&
          allMessages[allMessages.length - 1]?.role === "USER" && (
            <TypingIndicator />
          )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      {conversationId && (
        <ChatInput
          onSend={handleSend}
          disabled={isStreaming}
          placeholder={`Message ${botName}...`}
        />
      )}

      {/* New Chat Dialog */}
      <NewChatDialog
        open={showNewChat}
        onClose={() => setShowNewChat(false)}
        onCreateConversation={handleCreateConversation}
      />
    </div>
  );
}

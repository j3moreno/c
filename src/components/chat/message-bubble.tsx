"use client";

import { cn } from "@/lib/utils";
import { formatRelativeTime } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { Bot, User, Paperclip, Mic } from "lucide-react";

interface MessageBubbleProps {
  role: "USER" | "ASSISTANT" | "SYSTEM";
  content: string;
  createdAt?: string;
  userName?: string;
  botName?: string;
  attachments?: { id: string; fileName: string; fileType: string }[];
  voiceNote?: { id: string; duration?: number; transcript?: string };
  isStreaming?: boolean;
}

export function MessageBubble({
  role,
  content,
  createdAt,
  userName,
  botName,
  attachments,
  voiceNote,
  isStreaming,
}: MessageBubbleProps) {
  const isUser = role === "USER";

  return (
    <div
      className={cn(
        "flex gap-3 animate-fade-in",
        isUser ? "flex-row-reverse" : "flex-row"
      )}
    >
      {/* Avatar */}
      <div className="shrink-0">
        {isUser ? (
          <Avatar name={userName} size="sm" />
        ) : (
          <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center">
            <Bot className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          </div>
        )}
      </div>

      {/* Content */}
      <div className={cn("max-w-[75%] space-y-1", isUser ? "items-end" : "items-start")}>
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs font-medium text-zinc-500">
            {isUser ? userName || "You" : botName || "AI Assistant"}
          </span>
          {createdAt && (
            <span className="text-xs text-zinc-400">
              {formatRelativeTime(createdAt)}
            </span>
          )}
        </div>

        {/* Attachments */}
        {attachments && attachments.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-2">
            {attachments.map((att) => (
              <div
                key={att.id}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-xs text-zinc-600 dark:text-zinc-400"
              >
                <Paperclip className="h-3 w-3" />
                <span className="truncate max-w-[150px]">{att.fileName}</span>
              </div>
            ))}
          </div>
        )}

        {/* Voice note */}
        {voiceNote && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-indigo-50 dark:bg-indigo-900/20 mb-2">
            <Mic className="h-4 w-4 text-indigo-600" />
            <span className="text-xs text-indigo-600 dark:text-indigo-400">
              Voice note{voiceNote.duration ? ` (${voiceNote.duration}s)` : ""}
            </span>
          </div>
        )}

        {/* Message */}
        <div
          className={cn(
            "rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap",
            isUser
              ? "bg-indigo-600 text-white rounded-tr-sm"
              : "bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 rounded-tl-sm"
          )}
        >
          {content}
          {isStreaming && (
            <span className="inline-block w-1.5 h-4 ml-1 bg-current animate-pulse rounded-sm" />
          )}
        </div>
      </div>
    </div>
  );
}

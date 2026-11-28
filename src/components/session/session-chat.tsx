"use client";

import * as React from "react";
import { format } from "date-fns";
import { AlertCircle, RotateCcw, Send } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export interface ChatMessageItem {
  id: string;
  booking_id: string;
  sender_id: string;
  body: string;
  created_at: string;
  pending?: boolean;
  failed?: boolean;
}

interface SessionChatProps {
  bookingId: string;
  currentUserId: string;
  isCompleted: boolean;
  isReadOnlyObserver: boolean;
  initialMessages: ChatMessageItem[];
  senderNames: Record<string, string>;
}

const URL_REGEX = /(https?:\/\/[^\s<>"']+)/g;

function createTempMessageId() {
  return `temp-${crypto.randomUUID()}`;
}

function getEpochMs() {
  return new Date().getTime();
}

function renderPlainTextWithLinks(text: string) {
  const parts = text.split(URL_REGEX);
  return parts.map((part, idx) => {
    if (part.startsWith("http://") || part.startsWith("https://")) {
      return (
        <a
          key={idx}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="underline break-all"
        >
          {part}
        </a>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function SessionChat({
  bookingId,
  currentUserId,
  isCompleted,
  isReadOnlyObserver,
  initialMessages,
  senderNames,
}: SessionChatProps) {
  const [messages, setMessages] = React.useState<ChatMessageItem[]>(initialMessages);
  const [draft, setDraft] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const lastSentAtRef = React.useRef<number>(0);
  const bottomRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  React.useEffect(() => {
    const supabase = createClient();
    const chanId = `session-messages-${bookingId}-${Math.random().toString(36).slice(2, 8)}`;

    const channel = supabase
      .channel(chanId)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `booking_id=eq.${bookingId}`,
        },
        (payload) => {
          const incoming = payload.new as ChatMessageItem;
          setMessages((prev) => {
            if (prev.some((m) => m.id === incoming.id)) {
              return prev;
            }
            // Replace matching optimistic pending message from same sender if present
            const optIdx = prev.findIndex(
              (m) =>
                m.pending &&
                m.sender_id === incoming.sender_id &&
                m.body === incoming.body
            );
            if (optIdx !== -1) {
              const next = [...prev];
              next[optIdx] = incoming;
              return next;
            }
            return [...prev, incoming];
          });
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [bookingId]);

  async function sendBody(bodyText: string, existingTempId?: string) {
    const trimmed = bodyText.trim();
    if (!trimmed) return;
    if (trimmed.length > 2000) {
      toast.error("Message must be 2000 characters or fewer.");
      return;
    }

    const now = getEpochMs();
    if (!existingTempId && now - lastSentAtRef.current < 1000) {
      toast.error("Please wait a moment before sending another message.");
      return;
    }
    lastSentAtRef.current = now;

    const tempId = existingTempId ?? createTempMessageId();

    if (existingTempId) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === existingTempId ? { ...m, pending: true, failed: false } : m
        )
      );
    } else {
      const optimistic: ChatMessageItem = {
        id: tempId,
        booking_id: bookingId,
        sender_id: currentUserId,
        body: trimmed,
        created_at: new Date().toISOString(),
        pending: true,
        failed: false,
      };
      setMessages((prev) => [...prev, optimistic]);
      setDraft("");
    }

    setSending(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("messages")
        .insert({
          booking_id: bookingId,
          body: trimmed,
        })
        .select("*")
        .single();

      if (error || !data) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === tempId ? { ...m, pending: false, failed: true } : m
          )
        );
        toast.error(error?.message ?? "Failed to send message");
        return;
      }

      const saved = data as ChatMessageItem;
      setMessages((prev) => {
        // If Realtime already inserted saved.id, just drop tempId
        if (prev.some((m) => m.id === saved.id)) {
          return prev.filter((m) => m.id !== tempId);
        }
        return prev.map((m) => (m.id === tempId ? saved : m));
      });
    } finally {
      setSending(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!isCompleted && !isReadOnlyObserver && draft.trim()) {
        void sendBody(draft);
      }
    }
  }

  return (
    <Card className="flex h-[540px] flex-col">
      <CardHeader className="border-b border-border/40 pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Session chat</CardTitle>
          {isCompleted && (
            <span className="text-xs font-medium text-foreground/70">
              Read-only history
            </span>
          )}
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-3 overflow-hidden pt-4">
        <div className="flex-1 space-y-3 overflow-y-auto pr-1">
          {messages.length === 0 ? (
            <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-border p-6 text-center text-sm text-foreground/75">
              Say hello and agree on what you will learn.
            </div>
          ) : (
            messages.map((msg) => {
              const isMine = msg.sender_id === currentUserId;
              const senderLabel = isMine
                ? "You"
                : senderNames[msg.sender_id] ?? "Participant";

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}
                >
                  <div className="mb-1 flex items-center gap-2 text-[11px] text-foreground/70">
                    <span className="font-medium">{senderLabel}</span>
                    <span>{format(new Date(msg.created_at), "p")}</span>
                  </div>
                  <div
                    className={`max-w-[85%] rounded-xl px-3.5 py-2 text-sm whitespace-pre-wrap break-words ${
                      msg.failed
                        ? "border border-destructive bg-destructive/20 text-foreground"
                        : isMine
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-foreground"
                    }`}
                  >
                    {renderPlainTextWithLinks(msg.body)}
                  </div>
                  {msg.failed && (
                    <button
                      type="button"
                      onClick={() => void sendBody(msg.body, msg.id)}
                      className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-foreground underline"
                    >
                      <AlertCircle className="h-3 w-3" />
                      Failed to send ·
                      <RotateCcw className="h-3 w-3" />
                      Retry
                    </button>
                  )}
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {!isCompleted && !isReadOnlyObserver && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendBody(draft);
            }}
            className="space-y-1.5 border-t border-border/40 pt-3"
          >
            <div className="flex gap-2">
              <Textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type a message (Enter to send, Shift+Enter for new line)..."
                rows={2}
                maxLength={2000}
                className="min-h-[60px] resize-none"
                aria-label="Chat message"
              />
              <Button
                type="submit"
                disabled={sending || !draft.trim()}
                className="self-end gap-1.5"
              >
                <Send className="h-4 w-4" />
                Send
              </Button>
            </div>
            <div className="flex justify-end text-[11px] text-foreground/65">
              {draft.length}/2000
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}

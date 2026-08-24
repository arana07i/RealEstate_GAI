"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ConversationList } from "./ConversationList";
import { ChatWindow } from "./ChatWindow";
import type { Conversation, Message } from "@/lib/types";

export default function MessagesClient() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Record<string, Message[]>>({});
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadConversations = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/messages", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Unable to load conversations");
      setConversations(payload.conversations || []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load conversations");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  const selectedConversation = useMemo(
    () => conversations.find((conversation) => conversation.id === selectedConversationId) || null,
    [conversations, selectedConversationId]
  );

  useEffect(() => {
    if (!selectedConversationId || messages[selectedConversationId]) return;

    let cancelled = false;
    void fetch(`/api/messages?conversation_id=${encodeURIComponent(selectedConversationId)}`, { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "Unable to load messages");
        if (!cancelled) setMessages((current) => ({ ...current, [selectedConversationId]: payload.messages || [] }));
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Unable to load messages");
      });

    return () => {
      cancelled = true;
    };
  }, [messages, selectedConversationId]);

  const handleSendMessage = useCallback(async (content: string, attachments?: File[]) => {
    if (!selectedConversationId || !content.trim()) return;
    if (attachments?.length) {
      setError("File attachments are not enabled until secure storage is configured.");
      return;
    }

    const response = await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversation_id: selectedConversationId, content: content.trim() }),
    });
    const payload = await response.json();
    if (!response.ok) {
      setError(payload.error || "Unable to send message");
      return;
    }

    setMessages((current) => ({
      ...current,
      [selectedConversationId]: [...(current[selectedConversationId] || []), payload.message],
    }));
    setConversations((current) => current.map((conversation) => (
      conversation.id === selectedConversationId
        ? { ...conversation, last_message: content.trim(), last_message_at: new Date().toISOString() }
        : conversation
    )));
    setError(null);
  }, [selectedConversationId]);

  return (
    <div className="flex min-h-[calc(100vh-8rem)] overflow-hidden rounded-xl border border-border bg-card">
      <div className="w-full border-r border-border md:w-80 lg:w-96">
        <ConversationList
          conversations={conversations}
          selectedConversationId={selectedConversationId}
          onSelectConversation={setSelectedConversationId}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />
      </div>
      <div className="hidden min-w-0 flex-1 md:block">
        {isLoading ? (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">Loading conversations…</div>
        ) : error ? (
          <div className="flex h-full items-center justify-center p-6 text-center text-sm text-red-600" role="alert">{error}</div>
        ) : (
          <ChatWindow
            conversation={selectedConversation}
            messages={selectedConversationId ? messages[selectedConversationId] || [] : []}
            onSendMessage={handleSendMessage}
            onTyping={() => undefined}
          />
        )}
      </div>
    </div>
  );
}

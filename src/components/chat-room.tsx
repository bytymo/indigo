"use client"

import { useEffect, useRef, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { tournamentChatTopic } from "@/lib/realtime-topics"
import { postChatMessage } from "@/actions/chat"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"

type ChatMessage = {
  id: string
  body: string
  createdAt: string
  authorMembershipId: string
  authorName: string
}

export function ChatRoom({
  tournamentId,
  initialMessages,
  viewerMembershipId,
}: {
  tournamentId: string
  initialMessages: ChatMessage[]
  viewerMembershipId: string
}) {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const supabase = createClient()
    let active = true

    async function subscribe() {
      const {
        data: { session },
      } = await supabase.auth.getSession()
      if (!active || !session) return

      supabase.realtime.setAuth(session.access_token)

      const channel = supabase.channel(tournamentChatTopic(tournamentId), {
        config: { private: true },
      })
      channel
        .on("broadcast", { event: "message" }, ({ payload }) => {
          setMessages((prev) =>
            prev.some((m) => m.id === payload.id) ? prev : [...prev, payload as ChatMessage]
          )
        })
        .subscribe((status, err) => {
          if (status !== "SUBSCRIBED") {
            console.error("Chat realtime subscription:", status, err)
          }
        })

      return channel
    }

    const channelPromise = subscribe()
    return () => {
      active = false
      channelPromise.then((channel) => {
        if (channel) supabase.removeChannel(channel)
      })
    }
  }, [tournamentId])

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight })
  }, [messages])

  return (
    <div className="flex h-[60vh] flex-col rounded-lg border">
      <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground">No messages yet.</p>
        ) : (
          messages.map((m) => (
            <div key={m.id} className="text-sm">
              <div className="flex items-baseline gap-2">
                <span className="font-medium">
                  {m.authorMembershipId === viewerMembershipId ? "You" : m.authorName}
                </span>
                <span className="text-xs text-muted-foreground">
                  {new Date(m.createdAt).toLocaleTimeString()}
                </span>
              </div>
              <p>{m.body}</p>
            </div>
          ))
        )}
      </div>

      <form action={postChatMessage} className="flex items-end gap-2 border-t p-3">
        <input type="hidden" name="tournamentId" value={tournamentId} />
        <Textarea name="body" placeholder="Message the tournament…" required className="min-h-0" />
        <Button type="submit" size="sm">
          Send
        </Button>
      </form>
    </div>
  )
}

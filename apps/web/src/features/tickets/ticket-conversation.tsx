import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/feedback/empty-state";
import { formatDate } from "@/lib/format";
import type { PublicMessageData } from "@/types/api";

interface TicketConversationProps {
  messages: PublicMessageData[];
}

export function TicketConversation({ messages }: TicketConversationProps) {
  return (
    <section aria-labelledby="conversation-heading">
      <h2
        id="conversation-heading"
        className="mb-4 text-xl font-semibold tracking-tight"
      >
        Conversation
      </h2>
      {messages.length === 0 ? (
        <EmptyState
          title="No replies yet"
          description="Send a message below and the support team will respond here."
        />
      ) : (
        <ol className="space-y-4">
          {messages.map((message) => (
            <li key={message.id}>
              <Card className="p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-sm font-semibold">{message.sender_name}</p>
                  <time
                    dateTime={message.created_at}
                    className="text-xs text-muted-foreground"
                  >
                    {formatDate(message.created_at)}
                  </time>
                </div>
                <p className="mt-3 whitespace-pre-wrap text-sm text-foreground">
                  {message.message}
                </p>
              </Card>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

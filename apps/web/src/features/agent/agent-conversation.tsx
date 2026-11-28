import { EmptyState } from "@/components/feedback/empty-state";
import { Card } from "@/components/ui/card";
import { formatDate } from "@/lib/format";
import type { PublicMessageData } from "@/types/api";

export function AgentConversation({ messages }: { messages: PublicMessageData[] }) {
  return (
    <section aria-labelledby="agent-conversation-heading">
      <div>
        <h2
          id="agent-conversation-heading"
          className="text-xl font-semibold tracking-tight"
        >
          Public conversation
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          These messages are visible to the customer.
        </p>
      </div>
      {messages.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            title="No public replies yet"
            description="Send the first public reply below to continue the conversation."
          />
        </div>
      ) : (
        <ol className="mt-4 space-y-4">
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

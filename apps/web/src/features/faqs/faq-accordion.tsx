import { useState } from "react";
import { ChevronDown } from "lucide-react";

import { SafeHtml } from "@/components/common/safe-html";
import { Badge } from "@/components/ui/badge";
import type { FaqItem } from "@/types/api";

export function FaqAccordion({ faq }: { faq: FaqItem }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-xl border border-border bg-card shadow-sm">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`faq-answer-${faq.id}`}
          onClick={() => setOpen((current) => !current)}
          className="flex w-full items-center justify-between gap-4 rounded-xl p-5 text-left font-medium text-foreground hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span>{faq.question}</span>
          <ChevronDown
            aria-hidden="true"
            className={`h-4 w-4 shrink-0 text-coral transition-transform ${open ? "rotate-180" : ""}`}
          />
        </button>
      </h3>
      {open ? (
        <div
          id={`faq-answer-${faq.id}`}
          className="border-t border-border px-5 py-4"
        >
          {faq.category ? (
            <Badge variant="secondary" className="mb-3">
              {faq.category.name}
            </Badge>
          ) : null}
          <SafeHtml
            html={faq.answer}
            className="space-y-3 text-sm leading-7 text-muted-foreground [&_a]:text-primary [&_a]:underline [&_ul]:list-disc [&_ul]:pl-6"
          />
        </div>
      ) : null}
    </div>
  );
}

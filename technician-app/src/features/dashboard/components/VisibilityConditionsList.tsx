"use client";

import { useId, useState } from "react";
import { CheckCircle2, ChevronDown, XCircle } from "lucide-react";
import type { VisibilityCondition } from "../types";

export interface VisibilityConditionsListProps {
  conditions: VisibilityCondition[];
  collapsible: boolean;
}

/**
 * Renders the 5 visibility conditions; collapses on mobile behind an accessible toggle when all pass.
 */
export function VisibilityConditionsList({ conditions, collapsible }: VisibilityConditionsListProps) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const listVisibility = collapsible ? (open ? "mt-2.5 block lg:mt-0" : "hidden lg:block") : "block";

  return (
    <div>
      {collapsible && (
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-controls={listId}
          className="flex w-full min-h-11 items-center justify-between gap-2 rounded-xl border border-border bg-elevated/50 px-3.5 py-2.5 text-xs font-bold text-foreground transition-[background-color,border-color] hover:bg-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 lg:hidden"
        >
          <span className="inline-flex min-w-0 items-center gap-2">
            <CheckCircle2 className="size-4 shrink-0 text-action-text" strokeWidth={2} aria-hidden="true" />
            <span className="truncate">
              الشروط الخمسة مكتملة (<span dir="ltr" className="tabular-nums">5/5</span>) — عرض التفاصيل
            </span>
          </span>
          <ChevronDown
            className={`size-4 shrink-0 text-muted-foreground transition-transform duration-200 motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
            strokeWidth={2}
            aria-hidden="true"
          />
        </button>
      )}

      <ul
        id={listId}
        className={`${listVisibility} divide-y divide-border rounded-xl border border-border bg-elevated/50 overflow-hidden`}
      >
        {conditions.map((cond) => (
          <li
            key={cond.key}
            className={`flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm ${cond.passed ? "" : "bg-danger/5"}`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {cond.passed ? (
                <CheckCircle2 className="size-4 shrink-0 text-action-text" strokeWidth={2} aria-hidden="true" />
              ) : (
                <XCircle className="size-4 shrink-0 text-danger-text" strokeWidth={2} aria-hidden="true" />
              )}
              <span className="font-semibold text-foreground truncate">{cond.label}</span>
            </div>
            <span className={`text-xs font-semibold shrink-0 ${cond.passed ? "text-action-text" : "text-danger-text"}`}>
              {cond.detail}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

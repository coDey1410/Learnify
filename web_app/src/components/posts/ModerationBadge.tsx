"use client";

import { ModerationStatus } from "@/types/api";

interface ModerationBadgeProps {
  status: ModerationStatus;
  showLabel?: boolean;
}

export function ModerationBadge({ status, showLabel = false }: ModerationBadgeProps) {
  switch (status) {
    case "UNDER_REVIEW":
      return (
        <span
          title="Under automated review"
          className="inline-flex items-center gap-1.5 text-xs text-amber-500"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse shrink-0" />
          {showLabel && <span className="text-[11px] font-mono">Reviewing</span>}
        </span>
      );
    case "NEEDS_REVISION":
      return (
        <span
          title="Needs revision"
          className="inline-flex items-center gap-1.5 text-xs text-[#F43F5E]"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#F43F5E] shrink-0" />
          {showLabel && <span className="text-[11px] font-mono">Needs Revision</span>}
        </span>
      );
    case "PUBLISHED":
      return (
        <span
          title="Published"
          className="inline-flex items-center gap-1.5 text-xs text-emerald-500"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
          {showLabel && <span className="text-[11px] font-mono">Published</span>}
        </span>
      );
    default:
      return null;
  }
}

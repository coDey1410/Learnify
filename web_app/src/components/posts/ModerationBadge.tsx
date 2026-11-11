"use client";

import { ModerationStatus } from "@/types/api";
import { Loader2, AlertTriangle, CheckCircle } from "lucide-react";

interface ModerationBadgeProps {
  status: ModerationStatus;
}

export function ModerationBadge({ status }: ModerationBadgeProps) {
  switch (status) {
    case "UNDER_REVIEW":
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
          <Loader2 className="w-3 h-3 animate-spin text-cyan-400" />
          <span>Reviewing...</span>
        </span>
      );
    case "NEEDS_REVISION":
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 border border-amber-500/30 text-amber-400">
          <AlertTriangle className="w-3 h-3 text-amber-400" />
          <span>Needs Revision</span>
        </span>
      );
    case "PUBLISHED":
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
          <CheckCircle className="w-3 h-3 text-emerald-400" />
          <span>Published</span>
        </span>
      );
    default:
      return null;
  }
}


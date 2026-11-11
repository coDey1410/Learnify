"use client";

import Link from "next/link";
import { AlertTriangle, ArrowRight, CheckCircle2, ShieldAlert } from "lucide-react";
import { ReviewFeedback } from "@/types/api";

interface RevisionCardProps {
  postId: string;
  feedback: ReviewFeedback | null;
  postTitle?: string;
  showEditButton?: boolean;
}

export function RevisionCard({
  postId,
  feedback,
  postTitle,
  showEditButton = true,
}: RevisionCardProps) {
  if (!feedback) return null;

  return (
    <div className="bg-amber-950/20 border border-amber-500/40 rounded-xl p-5 my-3 shadow-lg shadow-amber-950/30">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
            <ShieldAlert className="w-4 h-4 text-amber-400" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-amber-300 tracking-tight">
              AI Editorial Review - Revision Required
            </h4>
            {postTitle && (
              <p className="text-xs text-zinc-400 line-clamp-1 mt-0.5 font-medium">
                Article: &ldquo;{postTitle}&rdquo;
              </p>
            )}
          </div>
        </div>

        {showEditButton && (
          <Link
            href={`/compose?edit_post_id=${postId}`}
            className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 shadow-md shadow-amber-500/20 shrink-0"
          >
            <span>Edit & Resubmit</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>

      {/* Summary */}
      {feedback.summary && (
        <div className="mt-3 text-xs text-amber-200/90 bg-black/40 p-3 rounded-lg border border-amber-500/20 leading-relaxed">
          <span className="font-semibold text-amber-400">Review Summary: </span>
          {feedback.summary}
        </div>
      )}

      {/* Violated Criteria Tags */}
      {feedback.violated_criteria && feedback.violated_criteria.length > 0 && (
        <div className="mt-3 flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] text-zinc-400 uppercase tracking-wider font-semibold mr-1">
            Violated Criteria:
          </span>
          {feedback.violated_criteria.map((crit) => (
            <span
              key={crit}
              className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-rose-500/10 text-rose-300 border border-rose-500/30"
            >
              {crit}
            </span>
          ))}
        </div>
      )}

      {/* Actionable Fixes List */}
      {feedback.actionable_fixes && feedback.actionable_fixes.length > 0 && (
        <div className="mt-3.5">
          <h5 className="text-xs font-semibold text-zinc-300 mb-1.5 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
            <span>Actionable Fixes:</span>
          </h5>
          <ul className="space-y-1.5 pl-1">
            {feedback.actionable_fixes.map((fix, idx) => (
              <li
                key={idx}
                className="text-xs text-zinc-300 flex items-start gap-2 leading-relaxed"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <span>{fix}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}


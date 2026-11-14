"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, ChevronRight, Heart, MessageSquare } from "lucide-react";
import { PostDetailResponse } from "@/types/api";
import { formatDate } from "@/lib/utils";

interface PostLedgerRowProps {
  post: PostDetailResponse;
}

export function PostLedgerRow({ post }: PostLedgerRowProps) {
  const isCoral = post.moderation_status === "NEEDS_REVISION";
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const handleRowClick = () => {
    if (isCoral) {
      setIsDrawerOpen((prev) => !prev);
    }
  };

  const statusDot = () => {
    switch (post.moderation_status) {
      case "PUBLISHED":
        return (
          <span
            title="Published"
            className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"
          />
        );
      case "UNDER_REVIEW":
        return (
          <span
            title="Under Review"
            className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse shrink-0"
          />
        );
      case "NEEDS_REVISION":
        return (
          <span
            title="Needs Revision (Click to inspect)"
            className="w-1.5 h-1.5 rounded-full bg-[#F43F5E] shrink-0"
          />
        );
      default:
        return null;
    }
  };

  return (
    <div
      onClick={handleRowClick}
      className={`group border-b border-[#E6E4DD] dark:border-[#222225] py-3.5 px-3 transition-colors ${
        isCoral
          ? "cursor-pointer hover:bg-[#F43F5E]/[0.03]"
          : "hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
      }`}
    >
      <div className="flex items-center gap-3">
        {/* Minimal 6px status indicator dot */}
        {statusDot()}

        {/* Topic Tag */}
        {post.topic && (
          <span className="font-mono text-xs text-[#6E6D6A] dark:text-[#8A8A8E] shrink-0 hidden sm:inline">
            {post.topic.name}
          </span>
        )}

        {/* Title */}
        <span className="text-[14px] font-medium text-[#111110] dark:text-[#EDEDEC] truncate flex-1">
          {post.title}
        </span>

        {/* Metrics in font-mono */}
        <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-[#6E6D6A] dark:text-[#8A8A8E] shrink-0">
          <span className="hidden sm:inline">
            {formatDate(post.published_date)}
          </span>
          <span className="flex items-center gap-1">
            <Heart className="w-3 h-3" />
            {post.likes_count}
          </span>
          <span className="flex items-center gap-1">
            <MessageSquare className="w-3 h-3" />
            {post.comments_count}
          </span>
        </div>

        {/* Action Link */}
        <div className="shrink-0 ml-2" onClick={(e) => e.stopPropagation()}>
          {post.moderation_status === "PUBLISHED" ? (
            <Link
              href={`/p/${post.slug}`}
              className="text-xs font-mono text-[#6E6D6A] dark:text-[#8A8A8E] hover:text-[#111110] dark:hover:text-[#EDEDEC] inline-flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <span>Read</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          ) : isCoral ? (
            <button
              type="button"
              onClick={() => setIsDrawerOpen((prev) => !prev)}
              className="text-xs font-mono text-[#F43F5E] inline-flex items-center gap-1"
            >
              <span>Feedback</span>
              <ChevronRight
                className={`w-3 h-3 transition-transform ${
                  isDrawerOpen ? "rotate-90" : ""
                }`}
              />
            </button>
          ) : (
            <span className="text-xs font-mono text-amber-500/80">
              Reviewing...
            </span>
          )}
        </div>
      </div>

      {/* Collapsible Drawer for Coral (Needs Revision) Post */}
      <AnimatePresence initial={false}>
        {isCoral && isDrawerOpen && (
          <motion.div
            key="drawer"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ type: "spring", stiffness: 450, damping: 32 }}
            className="overflow-hidden"
          >
            <div className="mt-3 pt-3 pb-1 border-t border-[#E6E4DD]/60 dark:border-[#222225]/60 pl-4 space-y-3">
              {/* Summary */}
              {post.review_feedback?.summary && (
                <div className="text-xs text-[#111110] dark:text-[#EDEDEC] leading-relaxed">
                  <span className="font-semibold text-[#F43F5E]">AI Review Summary: </span>
                  {post.review_feedback.summary}
                </div>
              )}

              {/* Actionable Fixes */}
              {post.review_feedback?.actionable_fixes &&
                post.review_feedback.actionable_fixes.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-[#6E6D6A] dark:text-[#8A8A8E]">
                      Actionable Fixes:
                    </span>
                    <ul className="space-y-1 text-xs text-[#6E6D6A] dark:text-[#8A8A8E] list-disc list-inside">
                      {post.review_feedback.actionable_fixes.map((fix, idx) => (
                        <li key={idx} className="leading-relaxed">
                          {fix}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

              {/* Single "Revise in Composer →" link */}
              <div className="pt-2">
                <Link
                  href={`/compose?edit_post_id=${post.id}`}
                  className="inline-flex items-center gap-1 text-xs font-mono font-medium text-[#F43F5E] hover:underline"
                >
                  <span>Revise in Composer →</span>
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

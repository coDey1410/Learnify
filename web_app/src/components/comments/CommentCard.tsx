"use client";

import { useState } from "react";
import Link from "next/link";
import { Clock, Trash2, Loader2, User as UserIcon } from "lucide-react";
import { CommentResponse } from "@/types/api";
import { formatDateTime, formatRelativeTime } from "@/lib/utils";

interface CommentCardProps {
  comment: CommentResponse;
  currentUserId?: string;
  postAuthorId?: string;
  onDelete?: (commentId: string) => Promise<void>;
}

export function CommentCard({
  comment,
  currentUserId,
  postAuthorId,
  onDelete,
}: CommentCardProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const isCommentAuthor = currentUserId === comment.user_id;
  const isPostAuthor = currentUserId === postAuthorId;
  const canDelete = isCommentAuthor || isPostAuthor;
  const isAuthorBadge = postAuthorId === comment.user_id;

  const handleDelete = async () => {
    if (!onDelete || isDeleting) return;
    setIsDeleting(true);
    try {
      await onDelete(comment.id);
    } catch (err) {
      console.error("Failed to delete comment:", err);
      setIsDeleting(false);
      setShowConfirm(false);
    }
  };

  const initial =
    comment.author?.display_name?.charAt(0).toUpperCase() ||
    comment.author?.username?.charAt(0).toUpperCase() ||
    "U";

  return (
    <div className="group rounded-xl bg-[#0e1117] border border-[#1e2230] p-4 transition-all hover:border-[#2a3044]">
      {/* Header: Author info, Time, and Actions */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-3">
          {/* Avatar */}
          <Link
            href={`/u/${comment.author.username}`}
            className="flex-shrink-0"
            title={`View @${comment.author.username}'s profile`}
          >
            {comment.author.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={comment.author.avatar_url}
                alt={comment.author.display_name}
                className="w-8 h-8 rounded-full object-cover border border-[#2a3044]"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-xs font-bold text-emerald-400">
                {initial}
              </div>
            )}
          </Link>

          {/* Name & Time */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              <Link
                href={`/u/${comment.author.username}`}
                className="text-xs font-semibold text-zinc-200 hover:text-emerald-400 transition-colors"
              >
                {comment.author.display_name}
              </Link>
              <span className="text-[11px] text-zinc-500 font-mono">
                @{comment.author.username}
              </span>
              {isAuthorBadge && (
                <span className="px-1.5 py-0.2 rounded text-[10px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  Author
                </span>
              )}
            </div>

            <span className="hidden sm:inline text-zinc-600 text-xs">•</span>

            <span
              className="text-[11px] text-zinc-500 flex items-center gap-1 cursor-default"
              title={formatDateTime(comment.created_at)}
            >
              <Clock className="w-3 h-3 text-zinc-500" />
              <span>{formatRelativeTime(comment.created_at)}</span>
            </span>
          </div>
        </div>

        {/* Delete button (author or post author) */}
        {canDelete && onDelete && (
          <div>
            {showConfirm ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={isDeleting}
                  className="px-2 py-0.5 rounded text-[11px] font-medium bg-rose-500/20 text-rose-400 hover:bg-rose-500/30 border border-rose-500/40 transition-colors flex items-center gap-1"
                >
                  {isDeleting ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    "Confirm"
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShowConfirm(false)}
                  disabled={isDeleting}
                  className="px-2 py-0.5 rounded text-[11px] text-zinc-400 hover:text-zinc-200"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowConfirm(true)}
                title="Delete comment"
                className="opacity-0 group-hover:opacity-100 text-zinc-500 hover:text-rose-400 p-1 rounded transition-all"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Body: comment text */}
      <div className="pl-11 text-xs text-zinc-300 leading-relaxed whitespace-pre-wrap break-words">
        {comment.body}
      </div>
    </div>
  );
}


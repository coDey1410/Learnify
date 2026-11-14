"use client";

import { useState } from "react";
import Link from "next/link";
import { Trash2, Loader2, User as UserIcon } from "lucide-react";
import { CommentResponse } from "@/types/api";
import { formatRelativeTime } from "@/lib/utils";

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

  return (
    <div className="group rounded-lg bg-white dark:bg-[#121214] border border-[#E6E4DD] dark:border-[#222225] p-4 transition-colors">
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex items-center gap-2">
          <Link
            href={`/u/${comment.author.username}`}
            className="flex items-center gap-2 text-xs font-mono text-[#111110] dark:text-[#EDEDEC] hover:underline"
          >
            <div className="w-5 h-5 rounded-full bg-neutral-200 dark:bg-neutral-800 flex items-center justify-center text-[10px] text-[#6E6D6A] dark:text-[#8A8A8E]">
              {comment.author.display_name?.charAt(0).toUpperCase() || (
                <UserIcon className="w-3 h-3" />
              )}
            </div>
            <span className="font-medium">{comment.author.display_name}</span>
            <span className="text-[#6E6D6A] dark:text-[#8A8A8E]">
              (@{comment.author.username})
            </span>
          </Link>

          <span className="text-xs font-mono tabular-nums text-[#6E6D6A] dark:text-[#8A8A8E]">
            • {formatRelativeTime(comment.created_at)}
          </span>
        </div>

        {canDelete && (
          <div className="flex items-center">
            {showConfirm ? (
              <div className="flex items-center gap-2 text-xs font-mono">
                <span className="text-rose-500">Delete?</span>
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={isDeleting}
                  className="text-rose-600 font-semibold hover:underline"
                >
                  {isDeleting ? <Loader2 className="w-3 h-3 animate-spin" /> : "Yes"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowConfirm(false)}
                  className="text-[#6E6D6A] dark:text-[#8A8A8E] hover:underline"
                >
                  No
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowConfirm(true)}
                className="opacity-0 group-hover:opacity-100 transition-opacity p-1 text-[#6E6D6A] dark:text-[#8A8A8E] hover:text-rose-500 rounded"
                title="Delete comment"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      <p className="text-xs sm:text-[13px] leading-relaxed text-[#111110] dark:text-[#EDEDEC] whitespace-pre-wrap pl-7">
        {comment.body}
      </p>
    </div>
  );
}

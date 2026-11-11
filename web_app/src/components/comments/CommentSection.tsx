"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { MessageSquare, Loader2, Sparkles } from "lucide-react";
import apiClient from "@/lib/api-client";
import { PaginatedCommentsResponse, CommentResponse } from "@/types/api";
import { getApiErrorMessage } from "@/lib/utils";
import { useAuth } from "@/components/providers/AuthProvider";
import { CommentCard } from "./CommentCard";
import { CommentForm } from "./CommentForm";

interface CommentSectionProps {
  postId: string;
  postAuthorId?: string;
  initialCount?: number;
  onCommentCountChange?: (newCount: number) => void;
}

export function CommentSection({
  postId,
  postAuthorId,
  initialCount = 0,
  onCommentCountChange,
}: CommentSectionProps) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [commentCount, setCommentCount] = useState(initialCount);

  // Fetch comments
  const {
    data,
    isLoading,
    isError,
    error,
  } = useQuery<PaginatedCommentsResponse>({
    queryKey: ["post-comments", postId],
    queryFn: async () => {
      const res = await apiClient.get<PaginatedCommentsResponse>(
        `/posts/${postId}/comments?limit=50`
      );
      return res.data;
    },
    enabled: Boolean(postId),
  });

  const comments = data?.items || [];
  const currentCount = data?.items ? data.items.length : commentCount;

  // Mutation to add comment
  const addCommentMutation = useMutation({
    mutationFn: async (body: string) => {
      const res = await apiClient.post<CommentResponse>(
        `/posts/${postId}/comments`,
        { body }
      );
      return res.data;
    },
    onSuccess: (newComment) => {
      queryClient.setQueryData<PaginatedCommentsResponse>(
        ["post-comments", postId],
        (old) => {
          if (!old) {
            return {
              items: [newComment],
              next_cursor: null,
              has_more: false,
            };
          }
          return {
            ...old,
            items: [...old.items, newComment],
          };
        }
      );
      const updatedCount = currentCount + 1;
      setCommentCount(updatedCount);
      onCommentCountChange?.(updatedCount);
      queryClient.invalidateQueries({ queryKey: ["post-comments", postId] });
    },
  });

  // Mutation to delete comment
  const deleteCommentMutation = useMutation({
    mutationFn: async (commentId: string) => {
      await apiClient.delete(`/posts/${postId}/comments/${commentId}`);
      return commentId;
    },
    onSuccess: (deletedId) => {
      queryClient.setQueryData<PaginatedCommentsResponse>(
        ["post-comments", postId],
        (old) => {
          if (!old) return old;
          return {
            ...old,
            items: old.items.filter((c) => c.id !== deletedId),
          };
        }
      );
      const updatedCount = Math.max(0, currentCount - 1);
      setCommentCount(updatedCount);
      onCommentCountChange?.(updatedCount);
      queryClient.invalidateQueries({ queryKey: ["post-comments", postId] });
    },
  });

  const handlePostComment = async (body: string) => {
    try {
      await addCommentMutation.mutateAsync(body);
    } catch (err: unknown) {
      throw new Error(getApiErrorMessage(err, "Failed to submit comment."));
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      await deleteCommentMutation.mutateAsync(commentId);
    } catch (err: unknown) {
      throw new Error(getApiErrorMessage(err, "Failed to delete comment."));
    }
  };

  return (
    <section id="comments" className="mt-12 pt-8 border-t border-[#1e2230]">
      {/* Section Header */}
      <div className="flex items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
            <MessageSquare className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
              <span>Discussion</span>
              <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-[#11131a] border border-[#1e2230] text-zinc-400">
                {currentCount}
              </span>
            </h3>
            <p className="text-xs text-zinc-500">
              Share constructive thoughts, feedback, and technical insights.
            </p>
          </div>
        </div>
      </div>

      {/* Comment Creation Form */}
      <div className="mb-8">
        <CommentForm
          onSubmit={handlePostComment}
          isSubmitting={addCommentMutation.isPending}
        />
      </div>

      {/* Comments List */}
      <div className="space-y-3">
        {isLoading ? (
          <div className="py-12 flex flex-col items-center justify-center text-zinc-500">
            <Loader2 className="w-6 h-6 animate-spin text-emerald-400 mb-2" />
            <p className="text-xs">Loading discussion...</p>
          </div>
        ) : isError ? (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-center text-xs text-rose-400">
            {getApiErrorMessage(error, "Failed to load comments.")}
          </div>
        ) : comments.length === 0 ? (
          <div className="rounded-xl bg-[#0b0d13] border border-dashed border-[#1e2230] p-8 text-center">
            <Sparkles className="w-6 h-6 text-emerald-400/80 mx-auto mb-2" />
            <h4 className="text-xs font-semibold text-zinc-200 mb-1">
              No comments yet
            </h4>
            <p className="text-[11px] text-zinc-500 max-w-sm mx-auto">
              Be the first to share your thoughts, questions, or perspectives on this article!
            </p>
          </div>
        ) : (
          comments.map((comment) => (
            <CommentCard
              key={comment.id}
              comment={comment}
              currentUserId={user?.id}
              postAuthorId={postAuthorId}
              onDelete={handleDeleteComment}
            />
          ))
        )}
      </div>
    </section>
  );
}


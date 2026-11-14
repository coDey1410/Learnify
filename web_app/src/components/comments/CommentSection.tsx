"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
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
    <div>
      {/* Section Header */}
      <div className="flex items-center justify-between gap-4 mb-6">
        <h3 className="font-serif text-2xl text-[#111110] dark:text-[#EDEDEC] tracking-tight font-normal flex items-center gap-2">
          <span>Discussion</span>
          <span className="text-xs font-mono tabular-nums text-[#6E6D6A] dark:text-[#8A8A8E]">
            ({currentCount})
          </span>
        </h3>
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
          <div className="py-12 flex flex-col items-center justify-center text-[#6E6D6A] dark:text-[#8A8A8E]">
            <Loader2 className="w-5 h-5 animate-spin mb-2" />
            <p className="text-xs font-mono">Loading comments...</p>
          </div>
        ) : isError ? (
          <div className="p-3 rounded border border-rose-500/30 bg-rose-500/10 text-center text-xs text-rose-500 font-mono">
            {getApiErrorMessage(error, "Failed to load comments.")}
          </div>
        ) : comments.length === 0 ? (
          <div className="py-10 border border-dashed border-[#E6E4DD] dark:border-[#222225] rounded-lg text-center">
            <p className="text-xs font-mono text-[#6E6D6A] dark:text-[#8A8A8E]">
              No comments yet. Start the conversation above.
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
    </div>
  );
}

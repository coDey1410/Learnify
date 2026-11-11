"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  PenSquare,
  Eye,
  Loader2,
  ArrowLeft,
  Sparkles,
  Link as LinkIcon,
  RotateCcw,
} from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/components/providers/AuthProvider";
import apiClient from "@/lib/api-client";
import { TopicResponse, PostDetailResponse, PostUpdateRequest } from "@/types/api";
import { getApiErrorMessage } from "@/lib/utils";
import { ModerationBadge } from "@/components/posts/ModerationBadge";
import { RevisionCard } from "@/components/posts/RevisionCard";

const postSchema = z.object({
  topic_id: z.string().uuid("Please select a topic tag"),
  title: z
    .string()
    .min(1, "Title is required")
    .max(160, "Title cannot exceed 160 characters"),
  content_markdown: z
    .string()
    .min(1, "Post content cannot be empty"),
  is_published: z.boolean(),
});

type PostFormData = z.infer<typeof postSchema>;

function ComposeForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();

  const sourceLogId = searchParams.get("source_log_id");
  const editPostId = searchParams.get("edit_post_id");

  const [activeTab, setActiveTab] = useState<"write" | "preview">("write");
  const [serverError, setServerError] = useState<string | null>(null);

  // Auth Guard
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login");
    }
  }, [authLoading, isAuthenticated, router]);

  // Fetch topics
  const { data: topics = [] } = useQuery<TopicResponse[]>({
    queryKey: ["topics"],
    queryFn: async () => {
      const res = await apiClient.get<TopicResponse[]>("/topics/");
      return res.data;
    },
    enabled: isAuthenticated,
  });

  // If editing an existing or flagged post
  const {
    data: existingPost,
    isLoading: postLoading,
  } = useQuery<PostDetailResponse>({
    queryKey: ["editPost", editPostId],
    queryFn: async () => {
      const res = await apiClient.get<PostDetailResponse>(
        `/posts/id/${editPostId}`
      );
      return res.data;
    },
    enabled: !!editPostId && isAuthenticated,
    refetchInterval: (query) => {
      return query.state.data?.moderation_status === "UNDER_REVIEW" ? 3000 : false;
    },
  });

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<PostFormData>({
    resolver: zodResolver(postSchema),
    defaultValues: {
      topic_id: "",
      title: "",
      content_markdown: "",
      is_published: true,
    },
  });

  const contentMarkdown = watch("content_markdown");
  const selectedTopicId = watch("topic_id");

  // Prepopulate topic for new posts
  useEffect(() => {
    if (!editPostId && topics.length > 0 && !selectedTopicId) {
      setValue("topic_id", topics[0].id);
    }
  }, [editPostId, topics, selectedTopicId, setValue]);

  // Prepopulate form when editing an existing post
  useEffect(() => {
    if (existingPost) {
      setValue("title", existingPost.title);
      setValue("topic_id", existingPost.topic_id);
      setValue("content_markdown", existingPost.content_markdown);
      setValue("is_published", existingPost.is_published ?? true);
    }
  }, [existingPost, setValue]);

  // Create or Update mutation
  const mutation = useMutation({
    mutationFn: async (data: PostFormData) => {
      if (editPostId) {
        // Resubmit / Update existing post
        const updatePayload: PostUpdateRequest = {
          topic_id: data.topic_id,
          title: data.title.trim(),
          content_markdown: data.content_markdown,
        };
        const res = await apiClient.put<PostDetailResponse>(
          `/posts/${editPostId}`,
          updatePayload
        );
        return res.data;
      } else {
        // Create new post
        const trimmedSourceLogId =
          sourceLogId && sourceLogId.trim().length > 0 ? sourceLogId.trim() : null;
        const createPayload = {
          topic_id: data.topic_id,
          title: data.title.trim(),
          content_markdown: data.content_markdown,
          is_published: data.is_published,
          source_log_id: trimmedSourceLogId,
        };
        const res = await apiClient.post<PostDetailResponse>("/posts/", createPayload);
        return res.data;
      }
    },
    onSuccess: (savedPost) => {
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      queryClient.invalidateQueries({ queryKey: ["myPosts"] });
      queryClient.invalidateQueries({ queryKey: ["editPost", editPostId] });
      router.push("/dashboard");
    },
    onError: (err: unknown) => {
      setServerError(
        getApiErrorMessage(err, "Failed to save post. Please check your inputs.")
      );
    },
  });

  const onSubmit = (data: PostFormData) => {
    setServerError(null);
    mutation.mutate(data);
  };

  if (authLoading || (editPostId && postLoading)) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard"
            className="p-2 rounded-lg bg-[#11131a] border border-[#1e2230] text-zinc-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
              <PenSquare className="w-5 h-5 text-emerald-400" />
              <span>
                {editPostId ? "Edit & Resubmit Article" : "Compose Public Article"}
              </span>
            </h1>
            <p className="text-xs text-zinc-400">
              {editPostId
                ? "Address the editorial feedback and resubmit for automated review."
                : "Share your insights with the world. Posts undergo automated quality review."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {existingPost && (
            <ModerationBadge status={existingPost.moderation_status} />
          )}

          {sourceLogId && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
              <LinkIcon className="w-3.5 h-3.5" />
              <span>Promoting Log #{sourceLogId.slice(0, 8)}</span>
            </div>
          )}
        </div>
      </div>

      {/* Revision Card if flagged */}
      {existingPost?.moderation_status === "NEEDS_REVISION" && (
        <RevisionCard
          postId={existingPost.id}
          feedback={existingPost.review_feedback}
          postTitle={existingPost.title}
          showEditButton={false}
        />
      )}

      {/* Under review banner */}
      {existingPost?.moderation_status === "UNDER_REVIEW" && (
        <div className="p-4 mb-4 rounded-xl bg-cyan-950/20 border border-cyan-500/30 text-cyan-300 text-xs flex items-center gap-3">
          <Loader2 className="w-4 h-4 animate-spin text-cyan-400 shrink-0" />
          <span>
            This post is currently <strong>Under Review</strong> by our automated AI editor.
            Results will refresh automatically.
          </span>
        </div>
      )}

      {serverError && (
        <div className="mb-6 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Post Title */}
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
              Title
            </label>
            <input
              {...register("title")}
              type="text"
              placeholder="e.g. How I Built a Resilient JWT Interceptor with Queued Refreshes"
              className={`w-full px-3.5 py-2.5 bg-[#11131a] border rounded-lg text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-1 transition-colors ${
                errors.title
                  ? "border-rose-500/50 focus:ring-rose-500"
                  : "border-[#1e2230] focus:border-emerald-500/50 focus:ring-emerald-500/50"
              }`}
            />
            {errors.title && (
              <p className="text-xs text-rose-400 mt-1">{errors.title.message}</p>
            )}
          </div>

          {/* Topic Selector */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
              Topic Tag
            </label>
            <select
              {...register("topic_id")}
              className="w-full px-3 py-2.5 bg-[#11131a] border border-[#1e2230] rounded-lg text-sm text-zinc-100 focus:outline-none focus:border-emerald-500/50"
            >
              {topics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            {errors.topic_id && (
              <p className="text-xs text-rose-400 mt-1">
                {errors.topic_id.message}
              </p>
            )}
          </div>
        </div>

        {/* Split-pane Markdown Editor */}
        <div className="bg-[#11131a] border border-[#1e2230] rounded-xl overflow-hidden shadow-xl">
          {/* Editor Tabs / Toolbar */}
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#1e2230] bg-[#0c0e14]">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setActiveTab("write")}
                className={`px-3 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                  activeTab === "write"
                    ? "bg-[#1e2230] text-emerald-400"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                <PenSquare className="w-3.5 h-3.5" />
                Write
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("preview")}
                className={`px-3 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                  activeTab === "preview"
                    ? "bg-[#1e2230] text-emerald-400"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                Live Preview
              </button>
            </div>

            <div className="text-[11px] text-zinc-500 font-mono hidden sm:block">
              Markdown & GFM supported
            </div>
          </div>

          {/* Editor Body */}
          <div className="p-4 min-h-[360px]">
            {activeTab === "write" ? (
              <textarea
                {...register("content_markdown")}
                rows={16}
                placeholder="Write your article in Markdown... Must contain genuine educational insights or code breakdown (minimum ~50 words) to pass automated quality review."
                className="w-full h-full bg-transparent border-0 text-sm text-zinc-200 placeholder-zinc-600 focus:outline-none font-mono resize-y leading-relaxed"
              />
            ) : (
              <div className="prose prose-invert max-w-none text-zinc-200 min-h-[360px] leading-relaxed">
                {contentMarkdown ? (
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {contentMarkdown}
                  </ReactMarkdown>
                ) : (
                  <p className="text-zinc-600 italic">
                    Nothing to preview yet. Switch to &apos;Write&apos; tab to add content.
                  </p>
                )}
              </div>
            )}
          </div>
          {errors.content_markdown && (
            <div className="px-4 pb-3">
              <p className="text-xs text-rose-400">
                {errors.content_markdown.message}
              </p>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-2">
          <Link
            href="/dashboard"
            className="text-xs text-zinc-400 hover:text-white transition-colors"
          >
            Discard & Return to Dashboard
          </Link>

          <button
            type="submit"
            disabled={isSubmitting || mutation.isPending}
            className="px-6 py-2.5 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-black font-bold text-sm rounded-lg transition-all flex items-center gap-2 shadow-lg shadow-emerald-500/10 cursor-pointer"
          >
            {isSubmitting || mutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {editPostId ? "Updating..." : "Publishing..."}
              </>
            ) : editPostId ? (
              <>
                <RotateCcw className="w-4 h-4" />
                Update & Resubmit Post
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Publish Public Post
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function ComposePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
        </div>
      }
    >
      <ComposeForm />
    </Suspense>
  );
}

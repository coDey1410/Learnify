"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Loader2,
  ChevronDown,
  CheckCircle2,
  AlertCircle,
  PenSquare,
  Eye,
} from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/components/providers/AuthProvider";
import apiClient from "@/lib/api-client";
import { TopicResponse, PostDetailResponse, PostUpdateRequest } from "@/types/api";
import { getApiErrorMessage } from "@/lib/utils";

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

function ZenComposerForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();

  const sourceLogId = searchParams.get("source_log_id");
  const editPostId = searchParams.get("edit_post_id");

  const [activeTab, setActiveTab] = useState<"write" | "preview">("write");
  const [showRevisionList, setShowRevisionList] = useState(false);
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
    onSuccess: () => {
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

  const revisionCount =
    existingPost?.review_feedback?.actionable_fixes?.length ||
    (existingPost?.review_feedback ? 1 : 0);

  if (authLoading || (editPostId && postLoading)) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-[#6E6D6A] dark:text-[#8A8A8E]" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto pt-12 pb-32 px-4 sm:px-6">
      {/* Top Zen Utility Header */}
      <div className="flex items-center justify-between gap-4 mb-8">
        <Link
          href="/dashboard"
          className="text-xs font-mono text-[#6E6D6A] dark:text-[#8A8A8E] hover:text-[#111110] dark:hover:text-[#EDEDEC] transition-colors inline-flex items-center gap-1"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Dashboard</span>
        </Link>

        <div className="flex items-center gap-3">
          {/* Topic Selector */}
          <select
            {...register("topic_id")}
            className="text-xs font-mono bg-transparent border border-[#E6E4DD] dark:border-[#222225] rounded-full px-3 py-1 text-[#111110] dark:text-[#EDEDEC] focus:outline-none"
          >
            {topics.map((t) => (
              <option key={t.id} value={t.id} className="bg-white dark:bg-[#121214]">
                {t.name}
              </option>
            ))}
          </select>

          {/* Submit Action */}
          <button
            type="button"
            onClick={handleSubmit(onSubmit)}
            disabled={isSubmitting || mutation.isPending}
            className="px-4 py-1 text-xs font-mono font-medium rounded-full bg-[#111110] dark:bg-[#EDEDEC] text-white dark:text-black hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center gap-1.5"
          >
            {isSubmitting || mutation.isPending ? (
              <>
                <Loader2 className="w-3 h-3 animate-spin" />
                <span>Saving...</span>
              </>
            ) : editPostId ? (
              <span>Resubmit</span>
            ) : (
              <span>Publish</span>
            )}
          </button>
        </div>
      </div>

      {/* Collapsible Checklist Pill for NEEDS_REVISION post */}
      {existingPost?.moderation_status === "NEEDS_REVISION" && (
        <div className="mb-8">
          <button
            type="button"
            onClick={() => setShowRevisionList((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#F43F5E]/30 bg-[#F43F5E]/5 text-[#F43F5E] text-xs font-mono hover:bg-[#F43F5E]/10 transition-colors"
          >
            <AlertCircle className="w-3 h-3" />
            <span>
              {revisionCount} revision suggestion{revisionCount === 1 ? "" : "s"}
            </span>
            <ChevronDown
              className={`w-3 h-3 transition-transform ${
                showRevisionList ? "rotate-180" : ""
              }`}
            />
          </button>

          <AnimatePresence>
            {showRevisionList && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ type: "spring", stiffness: 450, damping: 32 }}
                className="overflow-hidden mt-3"
              >
                <div className="p-4 rounded-lg border border-[#E6E4DD] dark:border-[#222225] bg-white dark:bg-[#121214] text-xs space-y-3">
                  {existingPost.review_feedback?.summary && (
                    <p className="text-[#111110] dark:text-[#EDEDEC] leading-relaxed">
                      <strong>AI Summary:</strong> {existingPost.review_feedback.summary}
                    </p>
                  )}
                  {existingPost.review_feedback?.actionable_fixes &&
                    existingPost.review_feedback.actionable_fixes.length > 0 && (
                      <ul className="space-y-1.5 text-[#6E6D6A] dark:text-[#8A8A8E]">
                        {existingPost.review_feedback.actionable_fixes.map((fix, idx) => (
                          <li key={idx} className="flex items-start gap-2 leading-relaxed">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#F43F5E] shrink-0 mt-0.5" />
                            <span>{fix}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Error notification */}
      {serverError && (
        <div className="mb-6 p-3 rounded border border-rose-500/30 bg-rose-500/10 text-xs text-rose-500">
          {serverError}
        </div>
      )}

      {/* Zen Writing Canvas */}
      <form onSubmit={handleSubmit(onSubmit)}>
        {/* Title Input in font-serif text-3xl */}
        <input
          {...register("title")}
          type="text"
          placeholder="Title..."
          autoFocus
          className="w-full bg-transparent border-none outline-none focus:ring-0 font-serif text-3xl sm:text-4xl text-[#111110] dark:text-[#EDEDEC] placeholder-[#6E6D6A]/30 tracking-tight font-normal leading-tight mb-6"
        />
        {errors.title && (
          <p className="text-xs text-rose-500 mb-4">{errors.title.message}</p>
        )}

        {/* Writing Canvas / Preview Canvas */}
        {activeTab === "write" ? (
          <textarea
            {...register("content_markdown")}
            placeholder="Tell your story or break down technical insights in Markdown..."
            rows={18}
            className="w-full bg-transparent border-none outline-none focus:ring-0 font-sans text-[15px] sm:text-base leading-[1.8] text-[#111110] dark:text-[#EDEDEC] placeholder-[#6E6D6A]/30 resize-none min-h-[480px]"
          />
        ) : (
          <div className="prose dark:prose-invert max-w-none font-sans text-[15px] sm:text-base leading-[1.8] text-[#111110] dark:text-[#EDEDEC] min-h-[480px]">
            {contentMarkdown ? (
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {contentMarkdown}
              </ReactMarkdown>
            ) : (
              <p className="text-[#6E6D6A] dark:text-[#8A8A8E] italic">
                Nothing to preview yet. Switch back to &apos;Write&apos; to compose your essay.
              </p>
            )}
          </div>
        )}
        {errors.content_markdown && (
          <p className="text-xs text-rose-500 mt-2">
            {errors.content_markdown.message}
          </p>
        )}
      </form>

      {/* Floating Bottom Segmented Pill (Write | Preview) */}
      <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-30 flex items-center p-1 rounded-full border border-[#E6E4DD] dark:border-[#222225] bg-white/95 dark:bg-[#121214]/95 backdrop-blur-md shadow-xl text-xs font-mono">
        <button
          type="button"
          onClick={() => setActiveTab("write")}
          className={`relative px-4 py-1.5 rounded-full transition-colors flex items-center gap-1.5 ${
            activeTab === "write"
              ? "text-[#111110] dark:text-[#EDEDEC] font-medium"
              : "text-[#6E6D6A] dark:text-[#8A8A8E] hover:text-[#111110] dark:hover:text-[#EDEDEC]"
          }`}
        >
          <PenSquare className="w-3.5 h-3.5" />
          <span>Write</span>
          {activeTab === "write" && (
            <motion.div
              layoutId="activeComposerThumb"
              className="absolute inset-0 bg-black/5 dark:bg-white/10 rounded-full -z-10"
              transition={{ type: "spring", stiffness: 450, damping: 32 }}
            />
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("preview")}
          className={`relative px-4 py-1.5 rounded-full transition-colors flex items-center gap-1.5 ${
            activeTab === "preview"
              ? "text-[#111110] dark:text-[#EDEDEC] font-medium"
              : "text-[#6E6D6A] dark:text-[#8A8A8E] hover:text-[#111110] dark:hover:text-[#EDEDEC]"
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Preview</span>
          {activeTab === "preview" && (
            <motion.div
              layoutId="activeComposerThumb"
              className="absolute inset-0 bg-black/5 dark:bg-white/10 rounded-full -z-10"
              transition={{ type: "spring", stiffness: 450, damping: 32 }}
            />
          )}
        </button>
      </div>
    </div>
  );
}

export default function ComposePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#6E6D6A] dark:text-[#8A8A8E]" />
        </div>
      }
    >
      <ZenComposerForm />
    </Suspense>
  );
}

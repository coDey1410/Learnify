"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Heart,
  MessageSquare,
  Share2,
  Check,
  Loader2,
} from "lucide-react";
import apiClient from "@/lib/api-client";
import { PostDetailResponse, LikeToggleResponse } from "@/types/api";
import { formatDate } from "@/lib/utils";
import { CommentSection } from "@/components/comments/CommentSection";
import { useAuth } from "@/components/providers/AuthProvider";

export default function PostDetailPage() {
  const params = useParams();
  const slug = params?.slug as string;
  const { isAuthenticated } = useAuth();

  const [post, setPost] = useState<PostDetailResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLiked, setIsLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);
  const [commentsCount, setCommentsCount] = useState(0);
  const [isLiking, setIsLiking] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setIsLoading(true);
    apiClient
      .get<PostDetailResponse>(`/posts/slug/${slug}`)
      .then((res) => {
        setPost(res.data);
        setIsLiked(Boolean(res.data.is_liked_by_me));
        setLikesCount(res.data.likes_count);
        setCommentsCount(res.data.comments_count);
      })
      .catch((err) => {
        if (err.response?.status === 404) {
          setError("Post not found.");
        } else {
          setError("Failed to load article.");
        }
      })
      .finally(() => setIsLoading(false));
  }, [slug]);

  const handleLikeToggle = async () => {
    if (!isAuthenticated) {
      alert("Please sign in to like this post.");
      return;
    }
    if (!post || isLiking) return;

    setIsLiking(true);
    const previousLiked = isLiked;
    const previousCount = likesCount;
    setIsLiked(!previousLiked);
    setLikesCount(previousLiked ? previousCount - 1 : previousCount + 1);

    try {
      const res = await apiClient.post<LikeToggleResponse>(
        `/posts/${post.id}/like`
      );
      setIsLiked(res.data.liked);
      setLikesCount(res.data.likes_count);
    } catch {
      setIsLiked(previousLiked);
      setLikesCount(previousCount);
    } finally {
      setIsLiking(false);
    }
  };

  const handleCopyLink = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-[#6E6D6A] dark:text-[#8A8A8E]" />
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <h1 className="font-serif text-3xl text-[#111110] dark:text-[#EDEDEC] mb-2">
          Post Not Found
        </h1>
        <p className="text-xs text-[#6E6D6A] dark:text-[#8A8A8E] mb-6 font-mono">
          {error || "The requested article does not exist or has been removed."}
        </p>
        <Link
          href="/dashboard"
          className="px-4 py-2 bg-[#111110] dark:bg-[#EDEDEC] text-white dark:text-black font-mono text-xs rounded hover:opacity-90 transition-opacity inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Dashboard</span>
        </Link>
      </div>
    );
  }

  return (
    <article className="max-w-2xl mx-auto px-4 sm:px-6 py-12 pb-32">
      {/* Top Navigation */}
      <div className="flex items-center justify-between gap-4 mb-10">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-[#6E6D6A] dark:text-[#8A8A8E] hover:text-[#111110] dark:hover:text-[#EDEDEC] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Dashboard</span>
        </Link>

        {post.topic && (
          <span className="font-mono text-xs text-[#6E6D6A] dark:text-[#8A8A8E] flex items-center gap-1.5">
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: post.topic.color_hex }}
            />
            <span>{post.topic.name}</span>
          </span>
        )}
      </div>

      {/* Editorial Header */}
      <header className="mb-10 pb-8 border-b border-[#E6E4DD] dark:border-[#222225]">
        <h1 className="font-serif text-4xl sm:text-5xl font-normal tracking-tight text-[#111110] dark:text-[#EDEDEC] leading-[1.18] mb-6">
          {post.title}
        </h1>

        {/* Subtle Monochrome Byline */}
        <div className="flex items-center justify-between text-xs font-mono text-[#6E6D6A] dark:text-[#8A8A8E] pt-2">
          <Link
            href={`/u/${post.author.username}`}
            className="hover:text-[#111110] dark:hover:text-[#EDEDEC] transition-colors"
          >
            <span>{post.author.display_name}</span>
            <span className="ml-1 opacity-70">(@{post.author.username})</span>
          </Link>

          <span className="tabular-nums">{formatDate(post.published_date)}</span>
        </div>
      </header>

      {/* Editorial Essay Body with generous line-height leading-[1.8] */}
      <div className="prose dark:prose-invert max-w-none font-sans text-[17px] leading-[1.8] text-[#111110] dark:text-[#EDEDEC] mb-16">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>
          {post.content_markdown}
        </ReactMarkdown>
      </div>

      {/* Discussion & Comments */}
      <section id="comments" className="pt-10 border-t border-[#E6E4DD] dark:border-[#222225]">
        <CommentSection
          postId={post.id}
          postAuthorId={post.user_id}
          initialCount={post.comments_count}
          onCommentCountChange={(newCount) => setCommentsCount(newCount)}
        />
      </section>

      {/* Minimalist Floating Action Bar (Like with Spring Pop + Comment Trigger) */}
      <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 p-1 rounded-full border border-[#E6E4DD] dark:border-[#222225] bg-white/95 dark:bg-[#121214]/95 backdrop-blur-md shadow-xl text-xs font-mono">
        {/* Like Button with optimistic spring pop */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.85 }}
          onClick={handleLikeToggle}
          disabled={isLiking}
          className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full transition-colors ${
            isLiked
              ? "text-[#F43F5E] bg-[#F43F5E]/10"
              : "text-[#6E6D6A] dark:text-[#8A8A8E] hover:text-[#111110] dark:hover:text-[#EDEDEC] hover:bg-black/5 dark:hover:bg-white/5"
          }`}
          title="Like this essay"
        >
          <motion.span
            animate={isLiked ? { scale: [1, 1.35, 1] } : { scale: 1 }}
            transition={{ type: "spring", stiffness: 450, damping: 20 }}
            className="flex items-center"
          >
            <Heart
              className={`w-3.5 h-3.5 ${
                isLiked ? "fill-[#F43F5E] text-[#F43F5E]" : ""
              }`}
            />
          </motion.span>
          <span className="tabular-nums font-medium">{likesCount}</span>
        </motion.button>

        {/* Comment Trigger */}
        <a
          href="#comments"
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[#6E6D6A] dark:text-[#8A8A8E] hover:text-[#111110] dark:hover:text-[#EDEDEC] hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
          title="Jump to discussion"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span className="tabular-nums font-medium">{commentsCount}</span>
        </a>

        {/* Share Link */}
        <button
          type="button"
          onClick={handleCopyLink}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[#6E6D6A] dark:text-[#8A8A8E] hover:text-[#111110] dark:hover:text-[#EDEDEC] hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
          title="Copy link"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-500" />
              <span className="text-emerald-500">Copied</span>
            </>
          ) : (
            <>
              <Share2 className="w-3.5 h-3.5" />
              <span>Share</span>
            </>
          )}
        </button>
      </div>
    </article>
  );
}

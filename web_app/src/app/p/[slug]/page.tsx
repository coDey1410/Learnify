"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Heart,
  MessageSquare,
  Share2,
  Check,
  Loader2,
  User as UserIcon,
  Tag,
} from "lucide-react";
import apiClient from "@/lib/api-client";
import { PostDetailResponse, LikeToggleResponse } from "@/types/api";
import { formatDate } from "@/lib/utils";
import { ModerationBadge } from "@/components/posts/ModerationBadge";
import { RevisionCard } from "@/components/posts/RevisionCard";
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
    // Optimistic UI update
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
      // Revert on error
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
        <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-white mb-2">404 - Post Not Found</h1>
        <p className="text-sm text-zinc-400 mb-6">
          {error || "The requested article does not exist or has been removed."}
        </p>
        <Link
          href="/dashboard"
          className="px-4 py-2 bg-emerald-500 text-black font-semibold text-xs rounded-lg hover:bg-emerald-600 transition-colors inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </Link>
      </div>
    );
  }

  const topicColor = post.topic?.color_hex || "#10B981";

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      {/* Back button & Actions */}
      <div className="flex items-center justify-between gap-4 mb-8">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </Link>

        <div className="flex items-center gap-2">
          <button
            onClick={handleCopyLink}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#11131a] border border-[#1e2230] text-zinc-400 hover:text-white text-xs font-medium transition-colors"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400">Copied Link</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5" />
                <span>Share</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Post Metadata Header */}
      <header className="mb-8 pb-6 border-b border-[#1e2230]">
        <div className="flex items-center gap-2 mb-3">
          <ModerationBadge status={post.moderation_status} />
          {post.topic && (
            <span
              className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold"
              style={{
                backgroundColor: `${topicColor}1A`,
                color: topicColor,
                border: `1px solid ${topicColor}40`,
              }}
            >
              {post.topic.name}
            </span>
          )}
          <span className="text-xs text-zinc-500 flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            {formatDate(post.published_date)}
          </span>
        </div>

        {post.moderation_status === "NEEDS_REVISION" && (
          <RevisionCard
            postId={post.id}
            feedback={post.review_feedback}
            postTitle={post.title}
            showEditButton={true}
          />
        )}

        <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight mb-4">
          {post.title}
        </h1>

        {/* Author info */}
        <div className="flex items-center justify-between pt-2">
          <Link
            href={`/u/${post.author.username}`}
            className="flex items-center gap-2.5 group"
          >
            <div className="w-9 h-9 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-xs font-bold text-zinc-300">
              {post.author.display_name?.charAt(0).toUpperCase() || (
                <UserIcon className="w-4 h-4" />
              )}
            </div>
            <div>
              <p className="text-sm font-semibold text-zinc-200 group-hover:text-emerald-400 transition-colors">
                {post.author.display_name}
              </p>
              <p className="text-xs text-zinc-500 font-mono">
                @{post.author.username}
              </p>
            </div>
          </Link>

          {/* Social Stats */}
          <div className="flex items-center gap-3">
            <button
              onClick={handleLikeToggle}
              disabled={isLiking}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all ${
                isLiked
                  ? "bg-rose-500/10 border-rose-500/40 text-rose-400"
                  : "bg-[#11131a] border-[#1e2230] text-zinc-400 hover:text-white"
              }`}
            >
              <Heart
                className={`w-3.5 h-3.5 ${
                  isLiked ? "fill-rose-500 text-rose-500" : ""
                }`}
              />
              <span>{likesCount}</span>
            </button>

            <a
              href="#comments"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#11131a] border border-[#1e2230] text-zinc-400 hover:text-white text-xs transition-colors"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>{commentsCount}</span>
            </a>
          </div>
        </div>
      </header>

      {/* Markdown Content */}
      <div className="prose prose-invert max-w-none text-zinc-200 leading-relaxed font-sans mb-12">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>
          {post.content_markdown}
        </ReactMarkdown>
      </div>

      {/* Discussion & Comments Section */}
      <CommentSection
        postId={post.id}
        postAuthorId={post.user_id}
        initialCount={post.comments_count}
        onCommentCountChange={(newCount) => setCommentsCount(newCount)}
      />
    </article>
  );
}


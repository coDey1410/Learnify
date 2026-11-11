"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Compass,
  Heart,
  MessageSquare,
  Calendar,
  Loader2,
  BookOpen,
  User as UserIcon,
} from "lucide-react";
import apiClient from "@/lib/api-client";
import { PaginatedPostsResponse, PostListItemResponse } from "@/types/api";
import { formatDate } from "@/lib/utils";

export default function ExplorePage() {
  const [posts, setPosts] = useState<PostListItemResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setIsLoading(true);
    apiClient
      .get<PaginatedPostsResponse>("/posts/")
      .then((res) => {
        setPosts(res.data.items || []);
      })
      .catch(() => {
        setError("Failed to load community posts.");
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      {/* Header */}
      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold mb-3">
          <Compass className="w-3.5 h-3.5" />
          <span>Community Knowledge</span>
        </div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight">
          Explore Public Articles
        </h1>
        <p className="text-sm text-zinc-400 mt-1">
          Discover what engineers and writers are learning across the platform.
        </p>
      </div>

      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center text-zinc-500">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-400 mb-3" />
          <span className="text-xs">Loading public posts...</span>
        </div>
      ) : error ? (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm">
          {error}
        </div>
      ) : posts.length === 0 ? (
        <div className="bg-[#11131a] border border-[#1e2230] rounded-2xl p-12 text-center">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto mb-4">
            <BookOpen className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-white mb-1">
            No public articles published yet
          </h3>
          <p className="text-xs text-zinc-400 max-w-sm mx-auto mb-6">
            Be the first to publish a public article from your learning dashboard!
          </p>
          <Link
            href="/compose"
            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-black font-semibold text-xs rounded-lg transition-colors inline-block"
          >
            Write an Article
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {posts.map((post) => {
            const topicColor = post.topic?.color_hex || "#10B981";
            return (
              <article
                key={post.id}
                className="bg-[#11131a] border border-[#1e2230] hover:border-zinc-700/80 rounded-xl p-5 transition-all group flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                      style={{
                        backgroundColor: `${topicColor}1A`,
                        color: topicColor,
                        border: `1px solid ${topicColor}40`,
                      }}
                    >
                      {post.topic.name}
                    </span>
                    <span className="text-[11px] text-zinc-500 flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {formatDate(post.published_date)}
                    </span>
                  </div>

                  <Link href={`/p/${post.slug}`}>
                    <h2 className="text-base font-semibold text-white group-hover:text-emerald-400 transition-colors tracking-tight line-clamp-2 mb-2">
                      {post.title}
                    </h2>
                  </Link>

                  {post.content_snippet && (
                    <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                      {post.content_snippet}
                    </p>
                  )}
                </div>

                <div className="mt-5 pt-3 border-t border-[#1e2230] flex items-center justify-between">
                  {/* Author chip */}
                  <Link
                    href={`/u/${post.author.username}`}
                    className="flex items-center gap-2 text-xs text-zinc-300 hover:text-white group/author"
                  >
                    <div className="w-6 h-6 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-[10px] font-bold text-zinc-300">
                      {post.author.display_name?.charAt(0).toUpperCase() || (
                        <UserIcon className="w-3 h-3" />
                      )}
                    </div>
                    <span className="group-hover/author:text-emerald-400 transition-colors font-medium">
                      {post.author.display_name}
                    </span>
                  </Link>

                  {/* Likes and Comments */}
                  <div className="flex items-center gap-3 text-xs text-zinc-500">
                    <span className="flex items-center gap-1">
                      <Heart className="w-3.5 h-3.5" />
                      {post.likes_count}
                    </span>
                    <span className="flex items-center gap-1">
                      <MessageSquare className="w-3.5 h-3.5" />
                      {post.comments_count}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}


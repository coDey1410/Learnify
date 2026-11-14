"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Heart,
  MessageSquare,
  Loader2,
  ArrowRight,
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
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
      {/* Header */}
      <div className="mb-8">
        <h1 className="font-serif text-3xl sm:text-4xl text-[#111110] dark:text-[#EDEDEC] font-normal tracking-tight">
          Explore Garden
        </h1>
        <p className="text-xs font-mono text-[#6E6D6A] dark:text-[#8A8A8E] mt-1">
          Technical insights and essays cultivated by developers and writers.
        </p>
      </div>

      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center text-[#6E6D6A] dark:text-[#8A8A8E]">
          <Loader2 className="w-5 h-5 animate-spin mb-2" />
          <span className="text-xs font-mono">Loading essays...</span>
        </div>
      ) : error ? (
        <div className="p-3 rounded border border-rose-500/30 bg-rose-500/10 text-xs font-mono text-rose-500">
          {error}
        </div>
      ) : posts.length === 0 ? (
        <div className="py-14 border border-[#E6E4DD] dark:border-[#222225] rounded-lg bg-white dark:bg-[#121214] text-center">
          <p className="font-serif text-lg text-[#111110] dark:text-[#EDEDEC] mb-1">
            No public articles published yet
          </p>
          <p className="text-xs text-[#6E6D6A] dark:text-[#8A8A8E] max-w-sm mx-auto mb-5 font-sans">
            Be the first to publish a public article from your learning dashboard.
          </p>
          <Link
            href="/compose"
            className="px-3.5 py-1.5 bg-[#111110] dark:bg-[#EDEDEC] text-white dark:text-black font-mono text-xs font-medium rounded hover:opacity-90 transition-opacity inline-block"
          >
            Compose Article
          </Link>
        </div>
      ) : (
        <div className="border border-[#E6E4DD] dark:border-[#222225] rounded-lg bg-white dark:bg-[#121214] divide-y divide-[#E6E4DD] dark:divide-[#222225] overflow-hidden">
          {posts.map((post) => {
            const topicColor = post.topic?.color_hex || "#10B981";
            return (
              <Link
                key={post.id}
                href={`/p/${post.slug}`}
                className="group flex flex-col sm:flex-row sm:items-center justify-between py-3.5 px-4 hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors gap-2"
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: topicColor }}
                  />
                  <span className="text-[15px] font-medium text-[#111110] dark:text-[#EDEDEC] truncate group-hover:opacity-80 transition-opacity">
                    {post.title}
                  </span>
                </div>

                <div className="flex items-center gap-4 text-xs font-mono tabular-nums text-[#6E6D6A] dark:text-[#8A8A8E] shrink-0 pl-4.5 sm:pl-0">
                  <span className="text-[#6E6D6A] dark:text-[#8A8A8E]">
                    @{post.author.username}
                  </span>
                  <span>{formatDate(post.published_date)}</span>
                  <span className="flex items-center gap-1">
                    <Heart className="w-3 h-3" />
                    {post.likes_count}
                  </span>
                  <span className="flex items-center gap-1">
                    <MessageSquare className="w-3 h-3" />
                    {post.comments_count}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

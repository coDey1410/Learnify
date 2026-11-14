"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Flame,
  Heart,
  MessageSquare,
  Loader2,
  User as UserIcon,
  ArrowRight,
} from "lucide-react";
import apiClient from "@/lib/api-client";
import {
  PublicProfileResponse,
  PaginatedPostsResponse,
  PostListItemResponse,
} from "@/types/api";
import { formatDate } from "@/lib/utils";
import { GithubHeatmapGrid } from "@/components/heatmap/GithubHeatmapGrid";
import { TopicFilterChips } from "@/components/topics/TopicFilterChips";

export default function UserProfilePage() {
  const params = useParams();
  const username = params?.username as string;

  const [profile, setProfile] = useState<PublicProfileResponse | null>(null);
  const [posts, setPosts] = useState<PostListItemResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedTopicSlug, setSelectedTopicSlug] = useState<string | null>(null);

  useEffect(() => {
    if (!username) return;
    setIsLoading(true);
    setError(null);

    Promise.all([
      apiClient.get<PublicProfileResponse>(`/profiles/${username}`, {
        params: selectedTopicSlug ? { topic_slug: selectedTopicSlug } : undefined,
      }),
      apiClient.get<PaginatedPostsResponse>(`/profiles/${username}/posts`, {
        params: selectedTopicSlug ? { topic_slug: selectedTopicSlug } : undefined,
      }),
    ])
      .then(([profRes, postsRes]) => {
        setProfile(profRes.data);
        setPosts(postsRes.data.items || []);
      })
      .catch((err) => {
        if (err.response?.status === 404) {
          setError("User profile not found.");
        } else {
          setError("Failed to load user profile.");
        }
      })
      .finally(() => setIsLoading(false));
  }, [username, selectedTopicSlug]);

  if (isLoading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-[#6E6D6A] dark:text-[#8A8A8E]" />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <h1 className="font-serif text-3xl text-[#111110] dark:text-[#EDEDEC] mb-2">
          Profile Not Found
        </h1>
        <p className="text-xs text-[#6E6D6A] dark:text-[#8A8A8E] mb-6 font-mono">
          {error || "The user you are looking for does not exist."}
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

  const { user, topics, heatmap } = profile;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-12">
      {/* Minimalist Bio Header */}
      <div>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-[#6E6D6A] dark:text-[#8A8A8E] hover:text-[#111110] dark:hover:text-[#EDEDEC] transition-colors mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Dashboard</span>
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl sm:text-4xl text-[#111110] dark:text-[#EDEDEC] font-normal tracking-tight">
              {user.display_name}
            </h1>
            <p className="text-xs font-mono text-[#6E6D6A] dark:text-[#8A8A8E] mt-0.5">
              @{user.username}
            </p>
            {user.bio && (
              <p className="text-[15px] leading-relaxed text-[#111110] dark:text-[#EDEDEC] mt-3 max-w-xl">
                {user.bio}
              </p>
            )}
          </div>

          {/* Minimal Streak Indicator */}
          <div className="flex items-center gap-3 self-start font-mono tabular-nums text-xs text-[#6E6D6A] dark:text-[#8A8A8E] border border-[#E6E4DD] dark:border-[#222225] rounded-full px-3 py-1 bg-white dark:bg-[#121214]">
            <span className="flex items-center gap-1 text-amber-500 font-medium">
              <Flame className="w-3.5 h-3.5 fill-amber-500" />
              <span>{user.current_streak}d streak</span>
            </span>
            <span>•</span>
            <span>{user.longest_streak}d record</span>
          </div>
        </div>
      </div>

      {/* Frameless 365-Day Activity Heatmap */}
      {heatmap && heatmap.length > 0 && (
        <section className="pt-2">
          <h2 className="text-xs font-mono uppercase tracking-wider text-[#6E6D6A] dark:text-[#8A8A8E] mb-3">
            Activity Heatmap
          </h2>
          <GithubHeatmapGrid data={heatmap} />
        </section>
      )}

      {/* Published Articles Section */}
      <section className="space-y-4 pt-4 border-t border-[#E6E4DD] dark:border-[#222225]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-serif text-2xl font-normal text-[#111110] dark:text-[#EDEDEC] tracking-tight">
            Published Articles
          </h2>

          {/* Topic Filter Chips with sliding underline */}
          {topics.length > 0 && (
            <TopicFilterChips
              topics={topics}
              selectedTopicSlug={selectedTopicSlug}
              onSelectTopicSlug={setSelectedTopicSlug}
              showCreateButton={false}
            />
          )}
        </div>

        {posts.length === 0 ? (
          <div className="py-12 border border-[#E6E4DD] dark:border-[#222225] rounded-lg bg-white dark:bg-[#121214] text-center text-xs font-mono text-[#6E6D6A] dark:text-[#8A8A8E]">
            No published articles found for this topic.
          </div>
        ) : (
          <div className="border border-[#E6E4DD] dark:border-[#222225] rounded-lg bg-white dark:bg-[#121214] divide-y divide-[#E6E4DD] dark:divide-[#222225] overflow-hidden">
            {posts.map((p) => (
              <Link
                key={p.id}
                href={`/p/${p.slug}`}
                className="group flex flex-col sm:flex-row sm:items-center justify-between py-3.5 px-4 hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors gap-2"
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: p.topic.color_hex }}
                  />
                  <span className="text-[15px] font-medium text-[#111110] dark:text-[#EDEDEC] truncate group-hover:opacity-80 transition-opacity">
                    {p.title}
                  </span>
                </div>

                <div className="flex items-center gap-4 text-xs font-mono tabular-nums text-[#6E6D6A] dark:text-[#8A8A8E] shrink-0 pl-4.5 sm:pl-0">
                  <span>{formatDate(p.published_date)}</span>
                  <span className="flex items-center gap-1">
                    <Heart className="w-3 h-3" />
                    {p.likes_count}
                  </span>
                  <span className="flex items-center gap-1">
                    <MessageSquare className="w-3 h-3" />
                    {p.comments_count}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

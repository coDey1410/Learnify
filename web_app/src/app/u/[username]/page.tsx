"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Flame,
  Trophy,
  Calendar,
  BookOpen,
  Heart,
  MessageSquare,
  Loader2,
  User as UserIcon,
  Tag,
} from "lucide-react";
import apiClient from "@/lib/api-client";
import {
  PublicProfileResponse,
  PaginatedPostsResponse,
  PostListItemResponse,
} from "@/types/api";
import { formatDate } from "@/lib/utils";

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
        <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-white mb-2">404 - Profile Not Found</h1>
        <p className="text-sm text-zinc-400 mb-6">
          {error || "The user you are looking for does not exist."}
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

  const { user, topics, heatmap } = profile;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition-colors mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Dashboard</span>
      </Link>

      {/* Profile Header */}
      <div className="bg-[#11131a] border border-[#1e2230] rounded-2xl p-6 sm:p-8 mb-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-zinc-800 border border-zinc-700 flex items-center justify-center text-xl font-bold text-emerald-400">
              {user.display_name?.charAt(0).toUpperCase() || (
                <UserIcon className="w-8 h-8" />
              )}
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-white tracking-tight">
                {user.display_name}
              </h1>
              <p className="text-sm text-zinc-400 font-mono">@{user.username}</p>
              {user.bio && (
                <p className="text-xs text-zinc-300 mt-2 max-w-lg">{user.bio}</p>
              )}
            </div>
          </div>

          {/* Streak Stats */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
              <Flame className="w-4 h-4 fill-amber-500 text-amber-500" />
              <div>
                <span className="text-sm font-bold block leading-none">
                  {user.current_streak}d
                </span>
                <span className="text-[10px] text-amber-400/80 font-medium uppercase tracking-wider">
                  Streak
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
              <Trophy className="w-4 h-4 text-emerald-400" />
              <div>
                <span className="text-sm font-bold block leading-none">
                  {user.longest_streak}d
                </span>
                <span className="text-[10px] text-emerald-400/80 font-medium uppercase tracking-wider">
                  Longest
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Topic Badges */}
        {topics.length > 0 && (
          <div className="mt-6 pt-6 border-t border-[#1e2230] flex items-center gap-2 flex-wrap">
            <span className="text-xs text-zinc-500 font-semibold mr-1">
              Topics:
            </span>
            <button
              onClick={() => setSelectedTopicSlug(null)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                selectedTopicSlug === null
                  ? "bg-white text-black border-white"
                  : "bg-[#090a0f] text-zinc-400 border-[#1e2230] hover:text-white"
              }`}
            >
              All ({topics.reduce((acc, t) => acc + t.total_posts_count, 0)})
            </button>
            {topics.map((t) => (
              <button
                key={t.id}
                onClick={() =>
                  setSelectedTopicSlug(selectedTopicSlug === t.slug ? null : t.slug)
                }
                className="px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors flex items-center gap-1.5"
                style={{
                  backgroundColor:
                    selectedTopicSlug === t.slug ? `${t.color_hex}25` : "#090a0f",
                  borderColor:
                    selectedTopicSlug === t.slug ? t.color_hex : "#1e2230",
                  color: selectedTopicSlug === t.slug ? t.color_hex : "#9ca3af",
                }}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: t.color_hex }}
                />
                <span>{t.name}</span>
                <span className="text-[10px] opacity-70">
                  ({t.total_posts_count})
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Published Posts Feed */}
      <div>
        <h2 className="text-lg font-bold text-white tracking-tight mb-4 flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-emerald-400" />
          <span>Published Articles</span>
          <span className="text-xs text-zinc-500 font-normal">
            ({posts.length})
          </span>
        </h2>

        {posts.length === 0 ? (
          <div className="bg-[#11131a] border border-[#1e2230] rounded-xl p-10 text-center text-zinc-500 text-xs">
            No published posts yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {posts.map((p) => (
              <Link
                key={p.id}
                href={`/p/${p.slug}`}
                className="bg-[#11131a] border border-[#1e2230] hover:border-zinc-700 rounded-xl p-5 transition-all group flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span
                      className="px-2 py-0.5 rounded text-[11px] font-semibold"
                      style={{
                        backgroundColor: `${p.topic.color_hex}1A`,
                        color: p.topic.color_hex,
                        border: `1px solid ${p.topic.color_hex}40`,
                      }}
                    >
                      {p.topic.name}
                    </span>
                    <span className="text-[11px] text-zinc-500">
                      {formatDate(p.published_date)}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-white group-hover:text-emerald-400 transition-colors tracking-tight line-clamp-2">
                    {p.title}
                  </h3>
                  {p.content_snippet && (
                    <p className="text-xs text-zinc-400 mt-2 line-clamp-2">
                      {p.content_snippet}
                    </p>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-[#1e2230] flex items-center justify-between text-xs text-zinc-500">
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1">
                      <Heart className="w-3.5 h-3.5" />
                      {p.likes_count}
                    </span>
                    <span className="flex items-center gap-1">
                      <MessageSquare className="w-3.5 h-3.5" />
                      {p.comments_count}
                    </span>
                  </div>
                  <span className="text-emerald-400 group-hover:underline text-[11px] font-semibold">
                    Read article →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}


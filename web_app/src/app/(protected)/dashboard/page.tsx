"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Plus,
  BookOpen,
  Calendar as CalendarIcon,
  Filter,
  Loader2,
  Sparkles,
  PenSquare,
  AlertTriangle,
  Heart,
  MessageSquare,
  ArrowRight,
} from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import apiClient from "@/lib/api-client";
import {
  DashboardResponse,
  TopicResponse,
  LearningLogResponse,
  PostDetailResponse,
} from "@/types/api";
import { getTodayDateString, getYesterdayDateString, formatDate } from "@/lib/utils";
import { StreakCards } from "@/components/dashboard/StreakCards";
import { TopicFilterChips } from "@/components/topics/TopicFilterChips";
import { LogCard } from "@/components/logs/LogCard";
import { LogEntryModal } from "@/components/logs/LogEntryModal";
import { CreateTopicModal } from "@/components/topics/CreateTopicModal";
import { ModerationBadge } from "@/components/posts/ModerationBadge";
import { RevisionCard } from "@/components/posts/RevisionCard";

export default function DashboardPage() {
  const router = useRouter();
  const { user, isLoading: authLoading, isAuthenticated } = useAuth();

  const todayStr = useMemo(() => getTodayDateString(), []);
  const yesterdayStr = useMemo(() => getYesterdayDateString(), []);

  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [selectedTopicSlug, setSelectedTopicSlug] = useState<string | null>(null);
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [isTopicModalOpen, setIsTopicModalOpen] = useState(false);
  const [activeView, setActiveView] = useState<"logs" | "articles">("logs");

  // Auth Guard
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login");
    }
  }, [authLoading, isAuthenticated, router]);

  // Fetch Topics
  const { data: topics = [] } = useQuery<TopicResponse[]>({
    queryKey: ["topics"],
    queryFn: async () => {
      const res = await apiClient.get<TopicResponse[]>("/topics/");
      return res.data;
    },
    enabled: isAuthenticated,
  });

  // Fetch Dashboard Stats & Logs
  const {
    data: dashboardData,
    isLoading: dashboardLoading,
    refetch: refetchDashboard,
  } = useQuery<DashboardResponse>({
    queryKey: ["dashboard", selectedDate],
    queryFn: async () => {
      const res = await apiClient.get<DashboardResponse>("/logs/dashboard", {
        params: { date: selectedDate },
      });
      return res.data;
    },
    enabled: isAuthenticated,
  });

  // Fetch Author's Posts with polling while any is UNDER_REVIEW
  const { data: myPosts = [], isLoading: postsLoading } = useQuery<
    PostDetailResponse[]
  >({
    queryKey: ["myPosts"],
    queryFn: async () => {
      const res = await apiClient.get<PostDetailResponse[]>("/posts/me");
      return res.data;
    },
    enabled: isAuthenticated,
    refetchInterval: (query) => {
      const posts = query.state.data;
      if (posts && posts.some((p) => p.moderation_status === "UNDER_REVIEW")) {
        return 3000;
      }
      return false;
    },
  });

  // Flagged and in-review posts
  const flaggedPosts = useMemo(
    () => myPosts.filter((p) => p.moderation_status === "NEEDS_REVISION"),
    [myPosts]
  );
  const underReviewPosts = useMemo(
    () => myPosts.filter((p) => p.moderation_status === "UNDER_REVIEW"),
    [myPosts]
  );

  // Flatten logs from logs_by_topic
  const allLogs: LearningLogResponse[] = useMemo(() => {
    if (!dashboardData?.logs_by_topic) return [];
    const items: LearningLogResponse[] = [];
    for (const group of dashboardData.logs_by_topic) {
      for (const log of group.logs) {
        items.push({
          ...log,
          topic: group.topic,
        });
      }
    }
    return items;
  }, [dashboardData]);

  // Filter logs by selected topic
  const filteredLogs = useMemo(() => {
    if (!selectedTopicSlug) return allLogs;
    return allLogs.filter((l) => l.topic?.slug === selectedTopicSlug);
  }, [allLogs, selectedTopicSlug]);

  if (authLoading || (!isAuthenticated && typeof window !== "undefined")) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {/* Top Banner / Welcome & Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Learning Dashboard
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Welcome back,{" "}
            <span className="text-zinc-200 font-semibold">
              {user?.display_name || user?.username}
            </span>
            . Log today&apos;s discoveries to keep your streak burning.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsTopicModalOpen(true)}
            className="px-3.5 py-2 bg-[#11131a] hover:bg-[#161922] text-zinc-300 hover:text-white border border-[#1e2230] rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5 text-zinc-400" />
            <span>New Topic</span>
          </button>

          <button
            onClick={() => setIsLogModalOpen(true)}
            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-black rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 shadow-lg shadow-emerald-500/10 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Log Activity</span>
          </button>
        </div>
      </div>

      {/* Flagged Posts Revision Alert Box */}
      {flaggedPosts.length > 0 && (
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-3 text-sm font-bold text-amber-400">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            <span>Articles Requiring Revision ({flaggedPosts.length})</span>
          </div>
          <div className="space-y-3">
            {flaggedPosts.map((post) => (
              <RevisionCard
                key={post.id}
                postId={post.id}
                feedback={post.review_feedback}
                postTitle={post.title}
                showEditButton={true}
              />
            ))}
          </div>
        </div>
      )}

      {/* Under Review Notification */}
      {underReviewPosts.length > 0 && (
        <div className="p-4 mb-8 rounded-xl bg-cyan-950/20 border border-cyan-500/30 text-cyan-300 text-xs flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Loader2 className="w-4 h-4 animate-spin text-cyan-400 shrink-0" />
            <span>
              <strong>{underReviewPosts.length}</strong> article
              {underReviewPosts.length === 1 ? "" : "s"} currently{" "}
              <strong>Under Review</strong> by automated AI. Updates live every 3s.
            </span>
          </div>
          <div className="flex items-center gap-2">
            {underReviewPosts.map((p) => (
              <span
                key={p.id}
                className="text-[11px] bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 px-2 py-0.5 rounded font-mono"
              >
                {p.title.slice(0, 20)}...
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Streak and Summary Cards */}
      <div className="mb-8">
        <StreakCards
          currentStreak={dashboardData?.current_streak ?? user?.current_streak ?? 0}
          longestStreak={dashboardData?.longest_streak ?? user?.longest_streak ?? 0}
          todayMinutes={dashboardData?.today_minutes ?? 0}
          todayLogsCount={dashboardData?.today_logs_count ?? 0}
        />
      </div>

      {/* Section Switcher Tabs */}
      <div className="flex items-center gap-2 mb-6 border-b border-[#1e2230] pb-3">
        <button
          onClick={() => setActiveView("logs")}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
            activeView === "logs"
              ? "bg-[#1e2230] text-emerald-400 border border-emerald-500/20"
              : "text-zinc-400 hover:text-white"
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Daily Learning Logs</span>
          <span className="text-[11px] opacity-70 bg-black/40 px-1.5 py-0.2 rounded-full">
            {filteredLogs.length}
          </span>
        </button>

        <button
          onClick={() => setActiveView("articles")}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
            activeView === "articles"
              ? "bg-[#1e2230] text-emerald-400 border border-emerald-500/20"
              : "text-zinc-400 hover:text-white"
          }`}
        >
          <PenSquare className="w-4 h-4" />
          <span>My Written Articles</span>
          <span className="text-[11px] opacity-70 bg-black/40 px-1.5 py-0.2 rounded-full">
            {myPosts.length}
          </span>
        </button>
      </div>

      {activeView === "logs" ? (
        <>
          {/* Feed Section: Date Filter & Topic Filter */}
          <div className="bg-[#11131a] border border-[#1e2230] rounded-xl p-6 mb-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#1e2230]">
              {/* Date Selector Tabs */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mr-1 flex items-center gap-1">
                  <CalendarIcon className="w-3.5 h-3.5" /> Date:
                </span>
                <button
                  onClick={() => setSelectedDate(todayStr)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    selectedDate === todayStr
                      ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
                      : "bg-[#090a0f] text-zinc-400 hover:text-zinc-200 border border-[#1e2230]"
                  }`}
                >
                  Today
                </button>
                <button
                  onClick={() => setSelectedDate(yesterdayStr)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    selectedDate === yesterdayStr
                      ? "bg-amber-500/10 text-amber-400 border border-amber-500/30"
                      : "bg-[#090a0f] text-zinc-400 hover:text-zinc-200 border border-[#1e2230]"
                  }`}
                >
                  Yesterday (Grace)
                </button>
              </div>

              <div className="text-xs text-zinc-400 flex items-center gap-1.5">
                <span>Viewing logs for:</span>
                <span className="font-semibold text-zinc-200">
                  {formatDate(selectedDate)}
                </span>
              </div>
            </div>

            {/* Topic Filter Chips */}
            <div className="mt-4">
              <div className="flex items-center gap-2 mb-2 text-xs text-zinc-500 font-semibold uppercase tracking-wider">
                <Filter className="w-3 h-3" /> Filter by Topic
              </div>
              <TopicFilterChips
                topics={topics}
                selectedTopicSlug={selectedTopicSlug}
                onSelectTopicSlug={setSelectedTopicSlug}
                onOpenCreateTopic={() => setIsTopicModalOpen(true)}
                showCreateButton={true}
              />
            </div>
          </div>

          {/* Private Learning Log Feed */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-emerald-400" />
                <span>Private Learning Feed</span>
                <span className="text-xs font-normal text-zinc-500">
                  ({filteredLogs.length} {filteredLogs.length === 1 ? "entry" : "entries"})
                </span>
              </h2>
            </div>

            {dashboardLoading ? (
              <div className="py-12 flex flex-col items-center justify-center text-zinc-500">
                <Loader2 className="w-6 h-6 animate-spin text-emerald-400 mb-2" />
                <span className="text-xs">Loading logs...</span>
              </div>
            ) : filteredLogs.length === 0 ? (
              <div className="bg-[#11131a] border border-[#1e2230] rounded-xl p-12 text-center">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto mb-4">
                  <Sparkles className="w-6 h-6" />
                </div>
                <h3 className="text-base font-semibold text-white mb-1">
                  No learning activities recorded
                </h3>
                <p className="text-xs text-zinc-400 max-w-sm mx-auto mb-5">
                  {selectedTopicSlug
                    ? "No entries found for this topic on this date. Try selecting another topic or date."
                    : `You haven't logged any learning for ${formatDate(selectedDate)}. Every entry keeps your streak alive!`}
                </p>
                <button
                  onClick={() => setIsLogModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-black font-semibold text-xs rounded-lg transition-colors shadow-lg shadow-emerald-500/10"
                >
                  <Plus className="w-4 h-4 stroke-[3]" />
                  <span>Log First Activity</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredLogs.map((log) => (
                  <LogCard key={log.id} log={log} />
                ))}
              </div>
            )}
          </div>
        </>
      ) : (
        /* My Written Articles View */
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
              <PenSquare className="w-5 h-5 text-emerald-400" />
              <span>My Published Articles & Drafts</span>
              <span className="text-xs font-normal text-zinc-500">
                ({myPosts.length} total)
              </span>
            </h2>

            <Link
              href="/compose"
              className="px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-black text-xs font-bold rounded-lg transition-colors inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Compose New</span>
            </Link>
          </div>

          {postsLoading ? (
            <div className="py-12 flex flex-col items-center justify-center text-zinc-500">
              <Loader2 className="w-6 h-6 animate-spin text-emerald-400 mb-2" />
              <span className="text-xs">Loading articles...</span>
            </div>
          ) : myPosts.length === 0 ? (
            <div className="bg-[#11131a] border border-[#1e2230] rounded-xl p-12 text-center">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto mb-4">
                <PenSquare className="w-6 h-6" />
              </div>
              <h3 className="text-base font-semibold text-white mb-1">
                No articles composed yet
              </h3>
              <p className="text-xs text-zinc-400 max-w-sm mx-auto mb-5">
                Promote a private learning log or compose an original technical article.
              </p>
              <Link
                href="/compose"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-black font-semibold text-xs rounded-lg transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Write First Article</span>
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {myPosts.map((post) => {
                const topicColor = post.topic?.color_hex || "#10B981";
                return (
                  <div
                    key={post.id}
                    className="bg-[#11131a] border border-[#1e2230] hover:border-zinc-700/80 rounded-xl p-5 transition-all group"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        {post.topic && (
                          <span
                            className="px-2.5 py-0.5 rounded-full text-xs font-semibold"
                            style={{
                              backgroundColor: `${topicColor}1A`,
                              color: topicColor,
                              border: `1px solid ${topicColor}40`,
                            }}
                          >
                            {post.topic.name}
                          </span>
                        )}
                        <span className="text-xs text-zinc-500">
                          {formatDate(post.published_date)}
                        </span>
                      </div>

                      {/* Moderation Status Badge */}
                      <ModerationBadge status={post.moderation_status} />
                    </div>

                    <h3 className="text-base font-bold text-white mb-2">
                      {post.title}
                    </h3>

                    {post.content_markdown && (
                      <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed mb-4">
                        {post.content_markdown.slice(0, 200)}
                      </p>
                    )}

                    {/* Needs revision card inside the item */}
                    {post.moderation_status === "NEEDS_REVISION" && (
                      <RevisionCard
                        postId={post.id}
                        feedback={post.review_feedback}
                        showEditButton={true}
                      />
                    )}

                    {/* Under review message */}
                    {post.moderation_status === "UNDER_REVIEW" && (
                      <div className="text-xs text-cyan-400 bg-cyan-950/20 border border-cyan-500/20 p-2.5 rounded-lg flex items-center gap-2 mb-3">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>AI review in progress. Checking publishing criteria...</span>
                      </div>
                    )}

                    <div className="mt-4 pt-3 border-t border-[#1e2230] flex items-center justify-between text-xs text-zinc-500">
                      <div className="flex items-center gap-3">
                        <span className="flex items-center gap-1">
                          <Heart className="w-3.5 h-3.5" />
                          {post.likes_count}
                        </span>
                        <span className="flex items-center gap-1">
                          <MessageSquare className="w-3.5 h-3.5" />
                          {post.comments_count}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {post.moderation_status === "PUBLISHED" ? (
                          <Link
                            href={`/p/${post.slug}`}
                            className="text-emerald-400 hover:text-emerald-300 font-semibold inline-flex items-center gap-1"
                          >
                            <span>Read article</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        ) : (
                          <Link
                            href={`/compose?edit_post_id=${post.id}`}
                            className="text-amber-400 hover:text-amber-300 font-semibold inline-flex items-center gap-1"
                          >
                            <span>Edit article</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      <LogEntryModal
        isOpen={isLogModalOpen}
        onClose={() => setIsLogModalOpen(false)}
        topics={topics}
        onOpenCreateTopic={() => setIsTopicModalOpen(true)}
      />

      <CreateTopicModal
        isOpen={isTopicModalOpen}
        onClose={() => setIsTopicModalOpen(false)}
        onCreated={() => {
          refetchDashboard();
        }}
      />
    </div>
  );
}

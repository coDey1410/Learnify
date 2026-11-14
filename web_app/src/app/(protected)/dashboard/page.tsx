"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  Plus,
  Loader2,
  Sparkles,
  PenSquare,
  BookOpen,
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
import { DashboardUtilityBar } from "@/components/dashboard/DashboardUtilityBar";
import { TopicFilterChips } from "@/components/topics/TopicFilterChips";
import { LogCard } from "@/components/logs/LogCard";
import { PostLedgerRow } from "@/components/dashboard/PostLedgerRow";
import { LogEntryModal } from "@/components/logs/LogEntryModal";
import { CreateTopicModal } from "@/components/topics/CreateTopicModal";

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
        <Loader2 className="w-6 h-6 animate-spin text-[#6E6D6A] dark:text-[#8A8A8E]" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-2">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl tracking-tight text-[#111110] dark:text-[#EDEDEC] font-normal">
            Learning Ledger
          </h1>
          <p className="text-xs text-[#6E6D6A] dark:text-[#8A8A8E] mt-1 font-mono">
            {formatDate(selectedDate)} • @{user?.username}
          </p>
        </div>

        {/* View Switcher Tabs (Logs vs Articles) */}
        <div className="flex items-center gap-1 border-b border-[#E6E4DD] dark:border-[#222225] pb-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveView("logs")}
            className={`relative px-3 py-1 text-xs font-mono transition-colors ${
              activeView === "logs"
                ? "text-[#111110] dark:text-[#EDEDEC] font-semibold"
                : "text-[#6E6D6A] dark:text-[#8A8A8E] hover:text-[#111110] dark:hover:text-[#EDEDEC]"
            }`}
          >
            <span>Logs</span>
            <span className="ml-1 text-[10px] tabular-nums text-[#6E6D6A] dark:text-[#8A8A8E]">
              ({allLogs.length})
            </span>
            {activeView === "logs" && (
              <motion.div
                layoutId="activeDashboardTab"
                className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#111110] dark:bg-[#EDEDEC]"
                transition={{ type: "spring", stiffness: 450, damping: 32 }}
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveView("articles")}
            className={`relative px-3 py-1 text-xs font-mono transition-colors ${
              activeView === "articles"
                ? "text-[#111110] dark:text-[#EDEDEC] font-semibold"
                : "text-[#6E6D6A] dark:text-[#8A8A8E] hover:text-[#111110] dark:hover:text-[#EDEDEC]"
            }`}
          >
            <span>My Posts</span>
            <span className="ml-1 text-[10px] tabular-nums text-[#6E6D6A] dark:text-[#8A8A8E]">
              ({myPosts.length})
            </span>
            {activeView === "articles" && (
              <motion.div
                layoutId="activeDashboardTab"
                className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#111110] dark:bg-[#EDEDEC]"
                transition={{ type: "spring", stiffness: 450, damping: 32 }}
              />
            )}
          </button>
        </div>
      </div>

      {/* Decluttered Top Utility Bar with Streak in font-mono tabular-nums & Popover */}
      <DashboardUtilityBar
        currentStreak={dashboardData?.current_streak ?? user?.current_streak ?? 0}
        longestStreak={dashboardData?.longest_streak ?? user?.longest_streak ?? 0}
        todayMinutes={dashboardData?.today_minutes ?? 0}
        todayLogsCount={dashboardData?.today_logs_count ?? 0}
        selectedDate={selectedDate}
        todayStr={todayStr}
        yesterdayStr={yesterdayStr}
        onSelectDate={setSelectedDate}
        onOpenLogModal={() => setIsLogModalOpen(true)}
      />

      {/* Main Content Area */}
      {activeView === "logs" ? (
        <div className="space-y-4">
          {/* Topic Filter Chips with sliding underline */}
          <div className="pb-2">
            <TopicFilterChips
              topics={topics}
              selectedTopicSlug={selectedTopicSlug}
              onSelectTopicSlug={setSelectedTopicSlug}
              onOpenCreateTopic={() => setIsTopicModalOpen(true)}
              showCreateButton={true}
            />
          </div>

          {/* Borderless Hairline Ledger Table */}
          <div className="border border-[#E6E4DD] dark:border-[#222225] rounded-lg bg-white dark:bg-[#121214] overflow-hidden">
            {dashboardLoading ? (
              <div className="py-16 flex flex-col items-center justify-center text-[#6E6D6A] dark:text-[#8A8A8E]">
                <Loader2 className="w-5 h-5 animate-spin mb-2" />
                <span className="text-xs font-mono">Loading entries...</span>
              </div>
            ) : filteredLogs.length === 0 ? (
              <div className="py-14 px-6 text-center">
                <p className="font-serif text-lg text-[#111110] dark:text-[#EDEDEC] mb-1">
                  No learning activities recorded
                </p>
                <p className="text-xs text-[#6E6D6A] dark:text-[#8A8A8E] max-w-sm mx-auto mb-5 font-sans">
                  {selectedTopicSlug
                    ? "No logs match this topic on this date. Select another topic or date."
                    : `No log entries recorded for ${formatDate(selectedDate)}. Every entry keeps your streak alive.`}
                </p>
                <button
                  type="button"
                  onClick={() => setIsLogModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded bg-[#111110] dark:bg-[#EDEDEC] text-white dark:text-black hover:opacity-90 transition-opacity"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Log Activity</span>
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#E6E4DD] dark:divide-[#222225]">
                {filteredLogs.map((log) => (
                  <LogCard key={log.id} log={log} />
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* My Posts List View (Progressive Disclosure) */
        <div className="space-y-4">
          <div className="flex items-center justify-between pb-1">
            <span className="text-xs font-mono text-[#6E6D6A] dark:text-[#8A8A8E]">
              Status: Emerald = Published • Pulsing Amber = Under Review • Coral = Needs Revision
            </span>

            <Link
              href="/compose"
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-mono text-[#111110] dark:text-[#EDEDEC] hover:underline"
            >
              <Plus className="w-3 h-3" />
              <span>Compose</span>
            </Link>
          </div>

          <div className="border border-[#E6E4DD] dark:border-[#222225] rounded-lg bg-white dark:bg-[#121214] overflow-hidden">
            {postsLoading ? (
              <div className="py-16 flex flex-col items-center justify-center text-[#6E6D6A] dark:text-[#8A8A8E]">
                <Loader2 className="w-5 h-5 animate-spin mb-2" />
                <span className="text-xs font-mono">Loading articles...</span>
              </div>
            ) : myPosts.length === 0 ? (
              <div className="py-14 px-6 text-center">
                <p className="font-serif text-lg text-[#111110] dark:text-[#EDEDEC] mb-1">
                  No articles written yet
                </p>
                <p className="text-xs text-[#6E6D6A] dark:text-[#8A8A8E] max-w-sm mx-auto mb-5 font-sans">
                  Promote a private learning log into an editorial article or write an essay from scratch.
                </p>
                <Link
                  href="/compose"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded bg-[#111110] dark:bg-[#EDEDEC] text-white dark:text-black hover:opacity-90 transition-opacity"
                >
                  <PenSquare className="w-3.5 h-3.5" />
                  <span>Write Article</span>
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-[#E6E4DD] dark:divide-[#222225]">
                {myPosts.map((post) => (
                  <PostLedgerRow key={post.id} post={post} />
                ))}
              </div>
            )}
          </div>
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

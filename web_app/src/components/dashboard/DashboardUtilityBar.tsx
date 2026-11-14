"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Flame, Trophy, Clock, Info, Check, Plus, AlertCircle } from "lucide-react";
import { formatDate } from "@/lib/utils";

interface DashboardUtilityBarProps {
  currentStreak: number;
  longestStreak: number;
  todayMinutes: number;
  todayLogsCount: number;
  selectedDate: string;
  todayStr: string;
  yesterdayStr: string;
  onSelectDate: (date: string) => void;
  onOpenLogModal: () => void;
}

export function DashboardUtilityBar({
  currentStreak,
  longestStreak,
  todayMinutes,
  todayLogsCount,
  selectedDate,
  todayStr,
  yesterdayStr,
  onSelectDate,
  onOpenLogModal,
}: DashboardUtilityBarProps) {
  const [showStreakPopover, setShowStreakPopover] = useState(false);

  // Check yesterday grace window
  const isGraceDateSelected = selectedDate === yesterdayStr;

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-3 border-y border-[#E6E4DD] dark:border-[#222225] my-6">
      {/* Left: Streak & Metrics with Hover Popover */}
      <div className="flex items-center gap-4 flex-wrap">
        {/* Streak Popover Trigger */}
        <div
          className="relative"
          onMouseEnter={() => setShowStreakPopover(true)}
          onMouseLeave={() => setShowStreakPopover(false)}
        >
          <button
            type="button"
            onClick={() => setShowStreakPopover((prev) => !prev)}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 transition-colors text-xs font-mono tabular-nums text-[#111110] dark:text-[#EDEDEC]"
          >
            <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
            <span className="font-semibold">{currentStreak}</span>
            <span className="text-[#6E6D6A] dark:text-[#8A8A8E]">day streak</span>
            <Info className="w-3 h-3 text-[#6E6D6A] dark:text-[#8A8A8E] ml-0.5 opacity-60" />
          </button>

          {/* Floating Minimalist Popover */}
          <AnimatePresence>
            {showStreakPopover && (
              <motion.div
                initial={{ opacity: 0, y: 4, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.98 }}
                transition={{ type: "spring", stiffness: 450, damping: 32 }}
                className="absolute left-0 top-full mt-2 z-50 w-72 rounded-lg border border-[#E6E4DD] dark:border-[#222225] bg-white dark:bg-[#121214] p-3.5 shadow-xl text-xs"
              >
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#E6E4DD] dark:border-[#222225]">
                  <span className="font-medium text-[#111110] dark:text-[#EDEDEC]">
                    Streak Status
                  </span>
                  <span className="font-mono tabular-nums text-[#6E6D6A] dark:text-[#8A8A8E]">
                    {currentStreak}d current
                  </span>
                </div>

                <div className="space-y-2 text-[#6E6D6A] dark:text-[#8A8A8E]">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Trophy className="w-3 h-3 text-amber-500" />
                      Personal Record:
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-[#111110] dark:text-[#EDEDEC]">
                      {longestStreak} days
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <AlertCircle className="w-3 h-3 text-emerald-500" />
                      Yesterday Grace-Window:
                    </span>
                    <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                      Eligible (1-day grace)
                    </span>
                  </div>

                  <p className="text-[11px] leading-relaxed pt-1 text-[#6E6D6A] dark:text-[#8A8A8E] border-t border-[#E6E4DD]/60 dark:border-[#222225]/60">
                    If you missed logging yesterday, you can log in the Yesterday grace window to prevent streak resets.
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Separator hairline */}
        <div className="h-4 w-[1px] bg-[#E6E4DD] dark:bg-[#222225] hidden sm:block" />

        {/* Today's Metrics */}
        <div className="flex items-center gap-3 text-xs text-[#6E6D6A] dark:text-[#8A8A8E]">
          <span className="flex items-center gap-1 font-mono tabular-nums">
            <Clock className="w-3 h-3" />
            <strong className="text-[#111110] dark:text-[#EDEDEC] font-normal">{todayMinutes}m</strong> logged
          </span>
          <span>•</span>
          <span className="font-mono tabular-nums">
            <strong className="text-[#111110] dark:text-[#EDEDEC] font-normal">{todayLogsCount}</strong> {todayLogsCount === 1 ? "entry" : "entries"}
          </span>
        </div>
      </div>

      {/* Right: Date Grace Filter & Action */}
      <div className="flex items-center gap-2">
        {/* Date Selector Segment */}
        <div className="flex items-center rounded bg-black/5 dark:bg-white/5 p-0.5 text-xs font-mono">
          <button
            type="button"
            onClick={() => onSelectDate(todayStr)}
            className={`px-2.5 py-0.5 rounded transition-all ${
              selectedDate === todayStr
                ? "bg-white dark:bg-[#121214] text-[#111110] dark:text-[#EDEDEC] shadow-sm font-medium"
                : "text-[#6E6D6A] dark:text-[#8A8A8E] hover:text-[#111110] dark:hover:text-[#EDEDEC]"
            }`}
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => onSelectDate(yesterdayStr)}
            className={`px-2.5 py-0.5 rounded transition-all ${
              isGraceDateSelected
                ? "bg-white dark:bg-[#121214] text-[#111110] dark:text-[#EDEDEC] shadow-sm font-medium"
                : "text-[#6E6D6A] dark:text-[#8A8A8E] hover:text-[#111110] dark:hover:text-[#EDEDEC]"
            }`}
          >
            Yesterday (Grace)
          </button>
        </div>

        {/* Log Activity Button */}
        <button
          type="button"
          onClick={onOpenLogModal}
          className="flex items-center gap-1 px-3 py-1 rounded text-xs font-medium bg-[#111110] dark:bg-[#EDEDEC] text-white dark:text-black hover:opacity-90 transition-opacity ml-1"
        >
          <Plus className="w-3 h-3" />
          <span>Log</span>
        </button>
      </div>
    </div>
  );
}

import { Flame, Trophy, Clock, CheckCircle2 } from "lucide-react";

interface StreakCardsProps {
  currentStreak: number;
  longestStreak: number;
  todayMinutes: number;
  todayLogsCount: number;
}

export function StreakCards({
  currentStreak,
  longestStreak,
  todayMinutes,
  todayLogsCount,
}: StreakCardsProps) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Current Streak */}
      <div className="bg-[#11131a] border border-[#1e2230] rounded-xl p-5 relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-full blur-2xl group-hover:bg-amber-500/10 transition-colors pointer-events-none" />
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Current Streak
          </span>
          <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <Flame className="w-4 h-4 fill-amber-500/40 text-amber-400" />
          </div>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-extrabold text-white tracking-tight">
            {currentStreak}
          </span>
          <span className="text-xs text-zinc-400 font-medium">
            {currentStreak === 1 ? "day" : "days"}
          </span>
        </div>
        <p className="text-[11px] text-zinc-500 mt-1">
          {currentStreak > 0
            ? "Keep the momentum going!"
            : "Log activity today to start streak"}
        </p>
      </div>

      {/* Longest Streak */}
      <div className="bg-[#11131a] border border-[#1e2230] rounded-xl p-5 relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl group-hover:bg-emerald-500/10 transition-colors pointer-events-none" />
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Longest Streak
          </span>
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <Trophy className="w-4 h-4 text-emerald-400" />
          </div>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-extrabold text-white tracking-tight">
            {longestStreak}
          </span>
          <span className="text-xs text-zinc-400 font-medium">
            {longestStreak === 1 ? "day" : "days"}
          </span>
        </div>
        <p className="text-[11px] text-zinc-500 mt-1">All-time personal record</p>
      </div>

      {/* Today Minutes */}
      <div className="bg-[#11131a] border border-[#1e2230] rounded-xl p-5 relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-full blur-2xl group-hover:bg-blue-500/10 transition-colors pointer-events-none" />
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Today&apos;s Time
          </span>
          <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
            <Clock className="w-4 h-4 text-blue-400" />
          </div>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-extrabold text-white tracking-tight">
            {todayMinutes}
          </span>
          <span className="text-xs text-zinc-400 font-medium">minutes</span>
        </div>
        <p className="text-[11px] text-zinc-500 mt-1">
          {todayMinutes >= 60
            ? `${(todayMinutes / 60).toFixed(1)} hours logged today`
            : "Focused learning time today"}
        </p>
      </div>

      {/* Today Logs Count */}
      <div className="bg-[#11131a] border border-[#1e2230] rounded-xl p-5 relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/5 rounded-full blur-2xl group-hover:bg-purple-500/10 transition-colors pointer-events-none" />
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Activities
          </span>
          <div className="w-8 h-8 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
            <CheckCircle2 className="w-4 h-4 text-purple-400" />
          </div>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-extrabold text-white tracking-tight">
            {todayLogsCount}
          </span>
          <span className="text-xs text-zinc-400 font-medium">
            {todayLogsCount === 1 ? "entry" : "entries"}
          </span>
        </div>
        <p className="text-[11px] text-zinc-500 mt-1">Recorded for selected date</p>
      </div>
    </div>
  );
}


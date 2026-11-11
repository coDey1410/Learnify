"use client";

import Link from "next/link";
import { Flame, ArrowRight, BookOpen, PenSquare, Trophy } from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";

export default function HomePage() {
  const { user, isAuthenticated } = useAuth();

  return (
    <div className="relative overflow-hidden">
      {/* Background Glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-emerald-500/10 blur-[120px] pointer-events-none rounded-full" />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-20 pb-28 text-center relative z-10">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold mb-6">
          <Flame className="w-3.5 h-3.5 fill-emerald-500 text-emerald-500" />
          <span>Consistency First Knowledge Engine</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-extrabold text-white tracking-tight leading-[1.1] mb-6">
          Turn Daily Learning into a{" "}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-300">
            Lifelong Streak
          </span>
        </h1>

        <p className="text-base sm:text-lg text-zinc-400 max-w-2xl mx-auto mb-10 leading-relaxed">
          Log what you learn privately each day with a forgiving grace window.
          Promote deep insights into public articles with 1 click, and show off your 365-day heatmap.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          {isAuthenticated && user ? (
            <Link
              href="/dashboard"
              className="w-full sm:w-auto px-6 py-3.5 bg-emerald-500 hover:bg-emerald-600 text-black font-bold text-sm rounded-xl transition-all shadow-xl shadow-emerald-500/20 flex items-center justify-center gap-2"
            >
              <span>Go to Your Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          ) : (
            <>
              <Link
                href="/register"
                className="w-full sm:w-auto px-6 py-3.5 bg-emerald-500 hover:bg-emerald-600 text-black font-bold text-sm rounded-xl transition-all shadow-xl shadow-emerald-500/20 flex items-center justify-center gap-2"
              >
                <span>Get Started for Free</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/login"
                className="w-full sm:w-auto px-6 py-3.5 bg-[#11131a] hover:bg-[#161922] text-zinc-200 border border-[#1e2230] font-semibold text-sm rounded-xl transition-all flex items-center justify-center"
              >
                Sign In
              </Link>
            </>
          )}
        </div>

        {/* Feature Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-20 text-left">
          <div className="bg-[#11131a] border border-[#1e2230] rounded-xl p-6 relative group hover:border-emerald-500/40 transition-colors">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-4">
              <BookOpen className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-white mb-2">
              Private Daily Logs
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Record concise notes and duration for anything you study. Enforces today and yesterday grace windows so you never break your habit.
            </p>
          </div>

          <div className="bg-[#11131a] border border-[#1e2230] rounded-xl p-6 relative group hover:border-emerald-500/40 transition-colors">
            <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-4">
              <Trophy className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-white mb-2">
              Authoritative Streaks
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Track your current and longest streaks with strict backend calculation and 365-day GitHub-style activity heatmaps.
            </p>
          </div>

          <div className="bg-[#11131a] border border-[#1e2230] rounded-xl p-6 relative group hover:border-emerald-500/40 transition-colors">
            <div className="w-10 h-10 rounded-lg bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400 mb-4">
              <PenSquare className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-white mb-2">
              1-Click Public Promotion
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Promote private learning entries into clean, SEO-optimized public Markdown articles shared with your engineering peers.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}


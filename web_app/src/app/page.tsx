"use client";

import Link from "next/link";
import { ArrowRight, Flame } from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";

export default function HomePage() {
  const { user, isAuthenticated } = useAuth();

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-24 pb-32">
      <div className="mb-12">
        <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[#6E6D6A] dark:text-[#8A8A8E] mb-6">

          <span> Daily Learning Tracker</span>
        </div>

        <h1 className="font-serif text-4xl sm:text-6xl font-normal tracking-tight text-[#111110] dark:text-[#EDEDEC] leading-[1.12] mb-6">
          Write , Track and Publish what you learned Today
        </h1>

        <p className="text-[17px] leading-[1.8] text-[#6E6D6A] dark:text-[#8A8A8E] max-w-xl font-sans mb-8">
          You can log your learnings privately each day.
          Publish your insights and learnings to the public with JUST ONE CLICK.
        </p>

        <div className="flex items-center gap-4">
          {isAuthenticated && user ? (
            <Link
              href="/dashboard"
              className="px-5 py-2.5 bg-[#111110] dark:bg-[#EDEDEC] text-white dark:text-black font-mono text-xs font-medium rounded hover:opacity-90 transition-opacity inline-flex items-center gap-2"
            >
              <span>Go to Dashboard</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          ) : (
            <>
              <Link
                href="/register"
                className="px-5 py-2.5 bg-[#111110] dark:bg-[#EDEDEC] text-white dark:text-black font-mono text-xs font-medium rounded hover:opacity-90 transition-opacity inline-flex items-center gap-2"
              >
                <span>Start Learning</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/explore"
                className="px-5 py-2.5 border border-[#E6E4DD] dark:border-[#222225] text-[#111110] dark:text-[#EDEDEC] font-mono text-xs hover:border-[#111110] dark:hover:border-[#EDEDEC] transition-colors"
              >
                Explore Essays
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Feature Ledger Rows */}
      <div className="border-t border-[#E6E4DD] dark:border-[#222225] pt-12 space-y-8">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
          <div>
            <span className="font-mono text-xs text-[#6E6D6A] dark:text-[#8A8A8E] block mb-2">
              01 / Build Consistency
            </span>
            <h3 className="font-serif text-lg text-[#111110] dark:text-[#EDEDEC] font-normal mb-1">
              Daily Practice
            </h3>
            <p className="text-xs leading-relaxed text-[#6E6D6A] dark:text-[#8A8A8E]">
              Capture your learnings everyday . Increase your learning streak to improve learning habits.
            </p>
          </div>

          <div>
            <span className="font-mono text-xs text-[#6E6D6A] dark:text-[#8A8A8E] block mb-2">
              02 / Consistency
            </span>
            <h3 className="font-serif text-lg text-[#111110] dark:text-[#EDEDEC] font-normal mb-1">
              365-Day Heatmap
            </h3>
            <p className="text-xs leading-relaxed text-[#6E6D6A] dark:text-[#8A8A8E]">
              You will get a Heatmap of what you've learned through-out the year , more colors in heatmap means you are consistent daily.
            </p>
          </div>

          <div>
            <span className="font-mono text-xs text-[#6E6D6A] dark:text-[#8A8A8E] block mb-2">
              03 / Publish
            </span>
            <h3 className="font-serif text-lg text-[#111110] dark:text-[#EDEDEC] font-normal mb-1">
              One Click Publish
            </h3>
            <p className="text-xs leading-relaxed text-[#6E6D6A] dark:text-[#8A8A8E]">
              Transform your learnings into public posts with just one click.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

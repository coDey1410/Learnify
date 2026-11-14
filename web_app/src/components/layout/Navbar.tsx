"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/providers/AuthProvider";
import { Flame, PenSquare, LayoutDashboard, User as UserIcon, LogOut, Compass } from "lucide-react";

export function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const pathname = usePathname();

  const isAuthPage = pathname === "/login" || pathname === "/register";
  if (isAuthPage) return null;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#E6E4DD] dark:border-[#222225] bg-[#FAF9F6]/90 dark:bg-[#0A0A0B]/90 backdrop-blur-md">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
        <div className="flex items-center gap-6 sm:gap-8">
          <Link href="/" className="flex items-center gap-2 group">
            <span className="font-serif text-xl tracking-tight text-[#111110] dark:text-[#EDEDEC] font-normal group-hover:opacity-75 transition-opacity">
              Learnify
            </span>
          </Link>

          <nav className="flex items-center gap-1 text-xs">
            <Link
              href="/explore"
              className={`px-2.5 py-1 rounded transition-colors ${
                pathname === "/explore"
                  ? "text-[#111110] dark:text-[#EDEDEC] font-semibold bg-black/5 dark:bg-white/5"
                  : "text-[#6E6D6A] dark:text-[#8A8A8E] hover:text-[#111110] dark:hover:text-[#EDEDEC]"
              }`}
            >
              Explore
            </Link>

            {isAuthenticated && (
              <>
                <Link
                  href="/dashboard"
                  className={`px-2.5 py-1 rounded transition-colors ${
                    pathname === "/dashboard"
                      ? "text-[#111110] dark:text-[#EDEDEC] font-semibold bg-black/5 dark:bg-white/5"
                      : "text-[#6E6D6A] dark:text-[#8A8A8E] hover:text-[#111110] dark:hover:text-[#EDEDEC]"
                  }`}
                >
                  Dashboard
                </Link>
                <Link
                  href="/compose"
                  className={`px-2.5 py-1 rounded transition-colors ${
                    pathname === "/compose"
                      ? "text-[#111110] dark:text-[#EDEDEC] font-semibold bg-black/5 dark:bg-white/5"
                      : "text-[#6E6D6A] dark:text-[#8A8A8E] hover:text-[#111110] dark:hover:text-[#EDEDEC]"
                  }`}
                >
                  Compose
                </Link>
              </>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {isAuthenticated && user ? (
            <>
              {/* Compact streak badge */}
              <div
                title={`Current Streak: ${user.current_streak} days (Longest: ${user.longest_streak} days)`}
                className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-[#E6E4DD] dark:border-[#222225] bg-white dark:bg-[#121214] text-xs font-mono tabular-nums text-[#111110] dark:text-[#EDEDEC]"
              >
                <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                <span>{user.current_streak}d</span>
              </div>

              {/* Profile Link */}
              <Link
                href={`/u/${user.username}`}
                className="flex items-center gap-2 text-xs text-[#6E6D6A] dark:text-[#8A8A8E] hover:text-[#111110] dark:hover:text-[#EDEDEC] px-2 py-1 rounded transition-colors"
              >
                <div className="w-6 h-6 rounded-full bg-neutral-200 dark:bg-neutral-800 border border-[#E6E4DD] dark:border-[#222225] flex items-center justify-center text-[10px] font-mono text-[#111110] dark:text-[#EDEDEC]">
                  {user.display_name?.charAt(0).toUpperCase() || (
                    <UserIcon className="w-3 h-3" />
                  )}
                </div>
                <span className="hidden sm:inline font-mono">
                  @{user.username}
                </span>
              </Link>

              {/* Log Out */}
              <button
                onClick={logout}
                title="Log out"
                className="p-1.5 text-[#6E6D6A] dark:text-[#8A8A8E] hover:text-rose-500 transition-colors rounded"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="px-3 py-1.5 text-xs text-[#6E6D6A] dark:text-[#8A8A8E] hover:text-[#111110] dark:hover:text-[#EDEDEC] transition-colors"
              >
                Log In
              </Link>
              <Link
                href="/register"
                className="px-3 py-1.5 text-xs bg-[#111110] dark:bg-[#EDEDEC] text-white dark:text-black rounded font-medium hover:opacity-90 transition-opacity"
              >
                Get Started
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

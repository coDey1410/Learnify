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
    <header className="sticky top-0 z-40 w-full border-b border-[#1e2230] bg-[#090a0f]/80 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 group-hover:bg-emerald-500/20 transition-colors">
              <Flame className="w-5 h-5 text-emerald-400" />
            </div>
            <span className="font-bold text-lg tracking-tight text-white group-hover:text-emerald-400 transition-colors">
              Learnify
            </span>
          </Link>

          <nav className="flex items-center gap-1 text-sm">
            <Link
              href="/explore"
              className={`flex items-center gap-2 px-3 py-1.5 rounded-md font-medium transition-colors ${
                pathname === "/explore"
                  ? "bg-[#1e2230] text-emerald-400"
                  : "text-zinc-400 hover:text-white hover:bg-[#161922]"
              }`}
            >
              <Compass className="w-4 h-4" />
              Explore
            </Link>

            {isAuthenticated && (
              <>
                <Link
                  href="/dashboard"
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-md font-medium transition-colors ${
                    pathname === "/dashboard"
                      ? "bg-[#1e2230] text-emerald-400"
                      : "text-zinc-400 hover:text-white hover:bg-[#161922]"
                  }`}
                >
                  <LayoutDashboard className="w-4 h-4" />
                  Dashboard
                </Link>
                <Link
                  href="/compose"
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-md font-medium transition-colors ${
                    pathname === "/compose"
                      ? "bg-[#1e2230] text-emerald-400"
                      : "text-zinc-400 hover:text-white hover:bg-[#161922]"
                  }`}
                >
                  <PenSquare className="w-4 h-4" />
                  Compose
                </Link>
              </>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {isAuthenticated && user ? (
            <>
              {/* Streak badge */}
              <div
                title={`Current Streak: ${user.current_streak} days (Longest: ${user.longest_streak} days)`}
                className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-semibold"
              >
                <Flame className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                <span>{user.current_streak}d streak</span>
              </div>

              {/* Profile Link */}
              <Link
                href={`/u/${user.username}`}
                className="flex items-center gap-2 text-sm text-zinc-300 hover:text-white px-2 py-1 rounded-md hover:bg-[#161922] transition-colors"
              >
                <div className="w-7 h-7 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-xs font-bold text-zinc-300">
                  {user.display_name?.charAt(0).toUpperCase() || (
                    <UserIcon className="w-3.5 h-3.5" />
                  )}
                </div>
                <span className="hidden sm:inline font-medium">
                  {user.display_name || user.username}
                </span>
              </Link>

              {/* Log Out */}
              <button
                onClick={logout}
                title="Log out"
                className="p-1.5 rounded-md text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2 text-sm">
              <Link
                href="/login"
                className="px-3 py-1.5 text-zinc-300 hover:text-white transition-colors"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                className="px-3.5 py-1.5 rounded-md bg-emerald-500 hover:bg-emerald-600 text-black font-semibold transition-colors"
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


"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import { Send, Loader2, AlertCircle, LogIn } from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";

interface CommentFormProps {
  onSubmit: (body: string) => Promise<void>;
  isSubmitting?: boolean;
}

export function CommentForm({ onSubmit, isSubmitting = false }: CommentFormProps) {
  const { user, isAuthenticated } = useAuth();
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!isAuthenticated) {
    return (
      <div className="rounded-xl bg-[#0e1117] border border-[#1e2230] p-6 text-center">
        <div className="w-10 h-10 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto mb-3">
          <LogIn className="w-5 h-5" />
        </div>
        <h4 className="text-sm font-semibold text-white mb-1">
          Join the conversation
        </h4>
        <p className="text-xs text-zinc-400 mb-4 max-w-sm mx-auto">
          Sign in or create an account to share your thoughts, ask questions, or contribute to this article.
        </p>
        <div className="flex items-center justify-center gap-3">
          <Link
            href="/login"
            className="px-4 py-2 rounded-lg bg-emerald-500 text-black font-semibold text-xs hover:bg-emerald-400 transition-colors"
          >
            Sign In
          </Link>
          <Link
            href="/register"
            className="px-4 py-2 rounded-lg bg-[#11131a] border border-[#1e2230] text-zinc-300 font-medium text-xs hover:text-white hover:border-zinc-700 transition-colors"
          >
            Create Account
          </Link>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanBody = body.trim();
    if (!cleanBody) return;

    if (cleanBody.length > 1000) {
      setError("Comment cannot exceed 1000 characters.");
      return;
    }

    setError(null);
    try {
      await onSubmit(cleanBody);
      setBody("");
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to post comment. Please try again.");
      }
    }
  };

  const initial =
    user?.display_name?.charAt(0).toUpperCase() ||
    user?.username?.charAt(0).toUpperCase() ||
    "U";

  const charCount = body.length;
  const isOverLimit = charCount > 1000;
  const canSubmit = body.trim().length > 0 && !isOverLimit && !isSubmitting;

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl bg-[#0e1117] border border-[#1e2230] p-4 transition-all focus-within:border-[#2a3044]"
    >
      {/* Current author context */}
      <div className="flex items-center gap-2.5 mb-3">
        {user?.avatar_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={user.avatar_url}
            alt={user.display_name}
            className="w-6 h-6 rounded-full object-cover border border-[#2a3044]"
          />
        ) : (
          <div className="w-6 h-6 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-[10px] font-bold text-emerald-400">
            {initial}
          </div>
        )}
        <span className="text-xs text-zinc-400">
          Commenting as{" "}
          <strong className="text-zinc-200 font-semibold">
            {user?.display_name}
          </strong>{" "}
          <span className="text-zinc-500 font-mono">(@{user?.username})</span>
        </span>
      </div>

      {/* Error alert */}
      {error && (
        <div className="mb-3 p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 flex items-center gap-2 text-xs text-rose-400">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Textarea */}
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="Write a constructive comment or question... (Markdown supported)"
        rows={3}
        maxLength={1050}
        disabled={isSubmitting}
        className="w-full bg-[#08090d] border border-[#1e2230] rounded-lg p-3 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-emerald-500/50 resize-y min-h-[80px] transition-colors"
      />

      {/* Bottom bar: character count & submit */}
      <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-[#1a1e2b]">
        <span
          className={`text-[11px] font-mono ${
            isOverLimit
              ? "text-rose-400 font-bold"
              : charCount > 900
              ? "text-amber-400"
              : "text-zinc-500"
          }`}
        >
          {charCount} / 1000
        </span>

        <button
          type="submit"
          disabled={!canSubmit}
          className="px-4 py-1.5 rounded-lg bg-emerald-500 text-black font-semibold text-xs hover:bg-emerald-400 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Posting...</span>
            </>
          ) : (
            <>
              <Send className="w-3.5 h-3.5" />
              <span>Post Comment</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}


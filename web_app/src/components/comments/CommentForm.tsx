"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import { Send, Loader2 } from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";

interface CommentFormProps {
  onSubmit: (body: string) => Promise<void>;
  isSubmitting?: boolean;
}

export function CommentForm({ onSubmit, isSubmitting = false }: CommentFormProps) {
  const { isAuthenticated } = useAuth();
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!isAuthenticated) {
    return (
      <div className="rounded-lg bg-white dark:bg-[#121214] border border-[#E6E4DD] dark:border-[#222225] p-5 text-center">
        <h4 className="font-serif text-lg text-[#111110] dark:text-[#EDEDEC] mb-1">
          Join the Discussion
        </h4>
        <p className="text-xs text-[#6E6D6A] dark:text-[#8A8A8E] mb-4 font-sans">
          Sign in or create an account to share your technical thoughts.
        </p>
        <div className="flex items-center justify-center gap-3">
          <Link
            href="/login"
            className="px-3 py-1.5 rounded bg-[#111110] dark:bg-[#EDEDEC] text-white dark:text-black font-mono text-xs hover:opacity-90 transition-opacity"
          >
            Sign In
          </Link>
          <Link
            href="/register"
            className="px-3 py-1.5 rounded border border-[#E6E4DD] dark:border-[#222225] text-xs font-mono text-[#6E6D6A] dark:text-[#8A8A8E] hover:text-[#111110] dark:hover:text-[#EDEDEC] transition-colors"
          >
            Register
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
    } catch {
      setError("Failed to post comment. Please try again.");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {error && (
        <p className="text-xs text-rose-500 font-mono">{error}</p>
      )}

      <div className="relative">
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Share your thoughts or technical feedback..."
          rows={3}
          maxLength={1000}
          className="w-full px-3.5 py-2.5 bg-white dark:bg-[#121214] border border-[#E6E4DD] dark:border-[#222225] rounded-lg text-xs leading-relaxed text-[#111110] dark:text-[#EDEDEC] placeholder-[#6E6D6A]/50 focus:outline-none focus:border-[#111110] dark:focus:border-[#EDEDEC] resize-none"
        />
      </div>

      <div className="flex items-center justify-between">
        <span className="text-[11px] font-mono tabular-nums text-[#6E6D6A] dark:text-[#8A8A8E]">
          {body.length}/1000
        </span>

        <button
          type="submit"
          disabled={!body.trim() || isSubmitting}
          className="px-3.5 py-1.5 rounded-full bg-[#111110] dark:bg-[#EDEDEC] text-white dark:text-black font-mono text-xs font-medium hover:opacity-90 disabled:opacity-40 transition-opacity flex items-center gap-1.5"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-3 h-3 animate-spin" />
              <span>Posting...</span>
            </>
          ) : (
            <>
              <Send className="w-3 h-3" />
              <span>Comment</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}

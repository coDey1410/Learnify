"use client";

import Link from "next/link";
import { Clock, Calendar, PenSquare, Trash2, Loader2 } from "lucide-react";
import { LearningLogResponse } from "@/types/api";
import { formatDate } from "@/lib/utils";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "@/lib/api-client";
import { useAuth } from "@/components/providers/AuthProvider";

interface LogCardProps {
  log: LearningLogResponse;
}

export function LogCard({ log }: LogCardProps) {
  const queryClient = useQueryClient();
  const { refreshUser } = useAuth();

  const deleteMutation = useMutation({
    mutationFn: async () => {
      await apiClient.delete(`/logs/${log.id}`);
    },
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["topics"] });
      await refreshUser();
    },
  });

  const handleDelete = () => {
    if (confirm("Are you sure you want to delete this learning log?")) {
      deleteMutation.mutate();
    }
  };

  const topicColor = log.topic?.color_hex || "#10B981";

  return (
    <div className="bg-[#11131a] border border-[#1e2230] rounded-xl p-5 hover:border-zinc-700/80 transition-all group">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-2 flex-wrap">
          {/* Topic Badge */}
          {log.topic && (
            <span
              className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold"
              style={{
                backgroundColor: `${topicColor}1A`,
                color: topicColor,
                border: `1px solid ${topicColor}40`,
              }}
            >
              {log.topic.name}
            </span>
          )}

          {/* Duration Badge */}
          {log.duration_minutes > 0 && (
            <span className="inline-flex items-center gap-1 text-xs text-zinc-400 bg-[#161922] px-2 py-0.5 rounded-md border border-[#1e2230]">
              <Clock className="w-3 h-3 text-zinc-500" />
              {log.duration_minutes}m
            </span>
          )}

          {/* Date Badge */}
          <span className="inline-flex items-center gap-1 text-xs text-zinc-500">
            <Calendar className="w-3 h-3" />
            {formatDate(log.learned_date)}
          </span>
        </div>

        {/* Delete Action */}
        <button
          onClick={handleDelete}
          disabled={deleteMutation.isPending}
          title="Delete log"
          className="text-zinc-600 hover:text-rose-400 p-1 rounded hover:bg-rose-500/10 transition-colors opacity-0 group-hover:opacity-100 disabled:opacity-50"
        >
          {deleteMutation.isPending ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Trash2 className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {/* Title */}
      <h3 className="text-base font-semibold text-white mt-3 mb-1.5 tracking-tight">
        {log.title}
      </h3>

      {/* Notes */}
      {log.notes && (
        <p className="text-xs text-zinc-400 whitespace-pre-wrap font-mono bg-[#090a0f] p-3 rounded-lg border border-[#1e2230] my-3 leading-relaxed">
          {log.notes}
        </p>
      )}

      {/* Footer Actions: Promote to Public Post */}
      <div className="mt-4 pt-3 border-t border-[#1e2230] flex items-center justify-between">
        <span className="text-[11px] text-zinc-500">Private Learning Log</span>
        <Link
          href={`/compose?source_log_id=${log.id}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300 hover:underline transition-colors"
        >
          <PenSquare className="w-3.5 h-3.5" />
          <span>Promote to Public Post</span>
        </Link>
      </div>
    </div>
  );
}


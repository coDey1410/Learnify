"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Trash2, Loader2, ArrowUpRight } from "lucide-react";
import { LearningLogResponse } from "@/types/api";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "@/lib/api-client";
import { useAuth } from "@/components/providers/AuthProvider";

interface LogCardProps {
  log: LearningLogResponse;
}

export function LogCard({ log }: LogCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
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

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm("Delete this learning log entry?")) {
      deleteMutation.mutate();
    }
  };

  const topicColor = log.topic?.color_hex || "#10B981";

  return (
    <div
      onClick={() => {
        if (log.notes) {
          setIsExpanded((prev) => !prev);
        }
      }}
      className={`group flex flex-col py-3 px-3 hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors border-b border-[#E6E4DD] dark:border-[#222225] last:border-b-0 ${
        log.notes ? "cursor-pointer" : "cursor-default"
      }`}
    >
      {/* Ledger Single Row */}
      <div className="flex items-center gap-3">
        {/* 6px Topic Color Dot */}
        <span
          className="w-1.5 h-1.5 rounded-full shrink-0"
          style={{ backgroundColor: topicColor }}
          title={log.topic?.name || "Topic"}
        />

        {/* Title */}
        <span className="text-[14px] text-[#111110] dark:text-[#EDEDEC] truncate font-medium flex-1">
          {log.title}
        </span>

        {/* Duration in font-mono */}
        {log.duration_minutes > 0 && (
          <span className="font-mono tabular-nums text-xs text-[#6E6D6A] dark:text-[#8A8A8E] shrink-0">
            {log.duration_minutes}m
          </span>
        )}

        {/* Actions visible on row hover */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Promote ↗ */}
          <Link
            href={`/compose?source_log_id=${log.id}`}
            onClick={(e) => e.stopPropagation()}
            title="Promote to public article"
            className="opacity-0 group-hover:opacity-100 transition-opacity duration-150 text-xs font-mono text-[#6E6D6A] dark:text-[#8A8A8E] hover:text-[#111110] dark:hover:text-[#EDEDEC] flex items-center gap-0.5"
          >
            <span>Promote</span>
            <ArrowUpRight className="w-3 h-3" />
          </Link>

          {/* Delete action */}
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleteMutation.isPending}
            title="Delete log"
            className="opacity-0 group-hover:opacity-100 transition-opacity duration-150 p-1 text-[#6E6D6A] dark:text-[#8A8A8E] hover:text-rose-500 rounded"
          >
            {deleteMutation.isPending ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Trash2 className="w-3 h-3" />
            )}
          </button>
        </div>
      </div>

      {/* Progressively Disclosed Notes */}
      <AnimatePresence initial={false}>
        {isExpanded && log.notes && (
          <motion.div
            key="notes"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ type: "spring", stiffness: 450, damping: 32 }}
            className="overflow-hidden"
          >
            <div className="pt-2.5 pl-4 pr-2 pb-1 text-xs text-[#6E6D6A] dark:text-[#8A8A8E] font-mono leading-relaxed whitespace-pre-wrap border-l-2 border-[#E6E4DD] dark:border-[#222225] ml-0.5 mt-2">
              {log.notes}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

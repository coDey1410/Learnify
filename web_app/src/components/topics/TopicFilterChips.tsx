"use client";

import { motion } from "framer-motion";
import { Plus } from "lucide-react";
import { TopicResponse } from "@/types/api";

interface TopicFilterChipsProps {
  topics: TopicResponse[];
  selectedTopicSlug: string | null;
  onSelectTopicSlug: (slug: string | null) => void;
  onOpenCreateTopic?: () => void;
  showCreateButton?: boolean;
}

export function TopicFilterChips({
  topics,
  selectedTopicSlug,
  onSelectTopicSlug,
  onOpenCreateTopic,
  showCreateButton = false,
}: TopicFilterChipsProps) {
  return (
    <div className="flex items-center gap-1 overflow-x-auto pb-1 scrollbar-none relative">
      {/* "All" Option */}
      <button
        type="button"
        onClick={() => onSelectTopicSlug(null)}
        className={`relative px-3 py-1.5 text-xs font-mono rounded transition-colors whitespace-nowrap ${
          selectedTopicSlug === null
            ? "text-[#111110] dark:text-[#EDEDEC] font-semibold"
            : "text-[#6E6D6A] dark:text-[#8A8A8E] hover:text-[#111110] dark:hover:text-[#EDEDEC]"
        }`}
      >
        <span>All</span>
        {selectedTopicSlug === null && (
          <motion.div
            layoutId="activeTopicUnderline"
            className="absolute bottom-0 left-2 right-2 h-[2px] bg-[#111110] dark:bg-[#EDEDEC] rounded-full"
            transition={{ type: "spring", stiffness: 450, damping: 32 }}
          />
        )}
      </button>

      {/* Topics */}
      {topics.map((t) => {
        const isSelected = selectedTopicSlug === t.slug;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onSelectTopicSlug(isSelected ? null : t.slug)}
            className={`relative px-3 py-1.5 text-xs font-mono rounded transition-colors whitespace-nowrap flex items-center gap-1.5 ${
              isSelected
                ? "text-[#111110] dark:text-[#EDEDEC] font-semibold"
                : "text-[#6E6D6A] dark:text-[#8A8A8E] hover:text-[#111110] dark:hover:text-[#EDEDEC]"
            }`}
          >
            <span
              className="w-1.5 h-1.5 rounded-full shrink-0"
              style={{ backgroundColor: t.color_hex }}
            />
            <span>{t.name}</span>
            {t.total_logs_count > 0 && (
              <span className="text-[10px] tabular-nums text-[#6E6D6A] dark:text-[#8A8A8E]">
                ({t.total_logs_count})
              </span>
            )}

            {isSelected && (
              <motion.div
                layoutId="activeTopicUnderline"
                className="absolute bottom-0 left-2 right-2 h-[2px] bg-[#111110] dark:bg-[#EDEDEC] rounded-full"
                transition={{ type: "spring", stiffness: 450, damping: 32 }}
              />
            )}
          </button>
        );
      })}

      {/* New Topic Trigger */}
      {showCreateButton && onOpenCreateTopic && (
        <button
          type="button"
          onClick={onOpenCreateTopic}
          className="ml-2 px-2.5 py-1 text-xs font-mono text-[#6E6D6A] dark:text-[#8A8A8E] hover:text-[#111110] dark:hover:text-[#EDEDEC] flex items-center gap-1 transition-colors whitespace-nowrap rounded border border-dashed border-[#E6E4DD] dark:border-[#222225]"
        >
          <Plus className="w-3 h-3" />
          <span>New</span>
        </button>
      )}
    </div>
  );
}

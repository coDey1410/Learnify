"use client";

import { Plus, Tag } from "lucide-react";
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
    <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
      <button
        onClick={() => onSelectTopicSlug(null)}
        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all shrink-0 flex items-center gap-1.5 border ${
          selectedTopicSlug === null
            ? "bg-zinc-100 text-zinc-900 border-white font-semibold"
            : "bg-[#11131a] border-[#1e2230] text-zinc-400 hover:text-white hover:border-zinc-700"
        }`}
      >
        <Tag className="w-3 h-3" />
        All Topics
      </button>

      {topics.map((t) => {
        const isSelected = selectedTopicSlug === t.slug;
        return (
          <button
            key={t.id}
            onClick={() => onSelectTopicSlug(isSelected ? null : t.slug)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all shrink-0 flex items-center gap-2 border ${
              isSelected
                ? "font-semibold shadow-sm"
                : "bg-[#11131a] border-[#1e2230] text-zinc-400 hover:text-white hover:border-zinc-700"
            }`}
            style={{
              backgroundColor: isSelected ? `${t.color_hex}25` : undefined,
              borderColor: isSelected ? t.color_hex : undefined,
              color: isSelected ? t.color_hex : undefined,
            }}
          >
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: t.color_hex }}
            />
            <span>{t.name}</span>
            {t.total_logs_count > 0 && (
              <span className="text-[10px] opacity-70 bg-black/30 px-1.5 py-0.2 rounded-full">
                {t.total_logs_count}
              </span>
            )}
          </button>
        );
      })}

      {showCreateButton && onOpenCreateTopic && (
        <button
          onClick={onOpenCreateTopic}
          className="px-3 py-1.5 rounded-lg text-xs font-medium text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 border border-emerald-500/20 transition-all shrink-0 flex items-center gap-1"
        >
          <Plus className="w-3 h-3" />
          <span>New Topic</span>
        </button>
      )}
    </div>
  );
}


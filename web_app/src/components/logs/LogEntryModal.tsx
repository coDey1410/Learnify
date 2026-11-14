"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  X,
  Loader2,
  Calendar,
  Clock,
  Plus,
  AlertCircle,
} from "lucide-react";
import apiClient from "@/lib/api-client";
import { useAuth } from "@/components/providers/AuthProvider";
import { TopicResponse, LearningLogResponse } from "@/types/api";
import {
  getTodayDateString,
  getYesterdayDateString,
  formatDate,
  getApiErrorMessage,
} from "@/lib/utils";

const logSchema = z.object({
  topic_id: z.string().uuid("Please select a topic"),
  title: z
    .string()
    .min(1, "What did you learn today?")
    .max(160, "Title cannot exceed 160 characters"),
  notes: z.string(),
  duration_minutes: z
    .number()
    .min(0, "Duration must be 0 or more minutes")
    .max(1440, "Duration cannot exceed 24 hours"),
  learned_date: z.string().refine(
    (val) => {
      const today = getTodayDateString();
      const yesterday = getYesterdayDateString();
      return val === today || val === yesterday;
    },
    { message: "Date must be strictly within the Today or Yesterday grace window" }
  ),
});

type LogFormData = z.infer<typeof logSchema>;

interface LogEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
  topics: TopicResponse[];
  onOpenCreateTopic: () => void;
}

export function LogEntryModal({
  isOpen,
  onClose,
  topics,
  onOpenCreateTopic,
}: LogEntryModalProps) {
  const queryClient = useQueryClient();
  const { refreshUser } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);

  const todayStr = getTodayDateString();
  const yesterdayStr = getYesterdayDateString();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<LogFormData>({
    resolver: zodResolver(logSchema),
    defaultValues: {
      topic_id: "",
      title: "",
      notes: "",
      duration_minutes: 30,
      learned_date: todayStr,
    },
  });

  const selectedDate = watch("learned_date");
  const selectedTopicId = watch("topic_id");

  if (!selectedTopicId && topics.length > 0) {
    setValue("topic_id", topics[0].id);
  }

  const mutation = useMutation({
    mutationFn: async (data: LogFormData) => {
      const res = await apiClient.post<LearningLogResponse>("/logs/", data);
      return res.data;
    },
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["topics"] });
      await refreshUser();
      reset();
      onClose();
    },
    onError: (err: unknown) => {
      setServerError(
        getApiErrorMessage(err, "Failed to save learning activity. Please try again.")
      );
    },
  });

  if (!isOpen) return null;

  const onSubmit = (data: LogFormData) => {
    setServerError(null);
    mutation.mutate(data);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
      <div className="w-full max-w-lg bg-white dark:bg-[#121214] border border-[#E6E4DD] dark:border-[#222225] rounded-xl p-6 shadow-2xl relative my-8 text-[#111110] dark:text-[#EDEDEC]">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1 rounded text-[#6E6D6A] dark:text-[#8A8A8E] hover:text-[#111110] dark:hover:text-[#EDEDEC] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="mb-5">
          <h2 className="font-serif text-2xl font-normal tracking-tight text-[#111110] dark:text-[#EDEDEC]">
            Log Learning Activity
          </h2>
          <p className="text-xs text-[#6E6D6A] dark:text-[#8A8A8E] mt-0.5">
            Record what you learned to extend your daily streak.
          </p>
        </div>

        {serverError && (
          <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Topic Selector */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-mono text-[#6E6D6A] dark:text-[#8A8A8E]">
                Topic
              </label>
              <button
                type="button"
                onClick={onOpenCreateTopic}
                className="text-xs font-mono text-[#111110] dark:text-[#EDEDEC] hover:underline flex items-center gap-1"
              >
                <Plus className="w-3 h-3" />
                <span>New Topic</span>
              </button>
            </div>
            <select
              {...register("topic_id")}
              className="w-full px-3 py-2 bg-transparent border border-[#E6E4DD] dark:border-[#222225] rounded-lg text-sm text-[#111110] dark:text-[#EDEDEC] focus:outline-none focus:border-[#111110] dark:focus:border-[#EDEDEC]"
            >
              {topics.map((t) => (
                <option key={t.id} value={t.id} className="bg-white dark:bg-[#121214]">
                  {t.name}
                </option>
              ))}
            </select>
            {errors.topic_id && (
              <p className="text-xs text-rose-500 mt-1">{errors.topic_id.message}</p>
            )}
          </div>

          {/* Date Selector (Grace Window Enforcement) */}
          <div>
            <label className="block text-xs font-mono text-[#6E6D6A] dark:text-[#8A8A8E] mb-1">
              Learned Date
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setValue("learned_date", todayStr)}
                className={`py-2 px-3 rounded-lg border text-xs font-mono flex items-center justify-center gap-1.5 transition-all ${
                  selectedDate === todayStr
                    ? "bg-[#111110] dark:bg-[#EDEDEC] text-white dark:text-black border-transparent font-medium"
                    : "border-[#E6E4DD] dark:border-[#222225] text-[#6E6D6A] dark:text-[#8A8A8E] hover:text-[#111110] dark:hover:text-[#EDEDEC]"
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Today ({formatDate(todayStr)})</span>
              </button>

              <button
                type="button"
                onClick={() => setValue("learned_date", yesterdayStr)}
                className={`py-2 px-3 rounded-lg border text-xs font-mono flex items-center justify-center gap-1.5 transition-all ${
                  selectedDate === yesterdayStr
                    ? "bg-[#111110] dark:bg-[#EDEDEC] text-white dark:text-black border-transparent font-medium"
                    : "border-[#E6E4DD] dark:border-[#222225] text-[#6E6D6A] dark:text-[#8A8A8E] hover:text-[#111110] dark:hover:text-[#EDEDEC]"
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Yesterday (Grace)</span>
              </button>
            </div>
            {errors.learned_date && (
              <p className="text-xs text-rose-500 mt-1">
                {errors.learned_date.message}
              </p>
            )}
          </div>

          {/* Activity Title */}
          <div>
            <label className="block text-xs font-mono text-[#6E6D6A] dark:text-[#8A8A8E] mb-1">
              What did you learn?
            </label>
            <input
              {...register("title")}
              type="text"
              placeholder="e.g. Mastered Next.js App Router streaming and SSR caching"
              className="w-full px-3.5 py-2 bg-transparent border border-[#E6E4DD] dark:border-[#222225] rounded-lg text-sm text-[#111110] dark:text-[#EDEDEC] placeholder-[#6E6D6A]/50 focus:outline-none focus:border-[#111110] dark:focus:border-[#EDEDEC]"
            />
            {errors.title && (
              <p className="text-xs text-rose-500 mt-1">{errors.title.message}</p>
            )}
          </div>

          {/* Duration Minutes */}
          <div>
            <label className="block text-xs font-mono text-[#6E6D6A] dark:text-[#8A8A8E] mb-1">
              Time Spent (minutes)
            </label>
            <div className="relative">
              <input
                {...register("duration_minutes", { valueAsNumber: true })}
                type="number"
                min={0}
                max={1440}
                className="w-full px-3.5 py-2 bg-transparent border border-[#E6E4DD] dark:border-[#222225] rounded-lg text-sm text-[#111110] dark:text-[#EDEDEC] font-mono tabular-nums focus:outline-none focus:border-[#111110] dark:focus:border-[#EDEDEC]"
              />
              <Clock className="w-4 h-4 text-[#6E6D6A] dark:text-[#8A8A8E] absolute right-3 top-2.5 pointer-events-none" />
            </div>
            {errors.duration_minutes && (
              <p className="text-xs text-rose-500 mt-1">
                {errors.duration_minutes.message}
              </p>
            )}
          </div>

          {/* Detailed Notes */}
          <div>
            <label className="block text-xs font-mono text-[#6E6D6A] dark:text-[#8A8A8E] mb-1">
              Notes (Optional - Markdown / Code)
            </label>
            <textarea
              {...register("notes")}
              rows={4}
              placeholder="Key concepts, commands, or code snippets..."
              className="w-full px-3.5 py-2 bg-transparent border border-[#E6E4DD] dark:border-[#222225] rounded-lg text-xs font-mono text-[#111110] dark:text-[#EDEDEC] placeholder-[#6E6D6A]/50 focus:outline-none focus:border-[#111110] dark:focus:border-[#EDEDEC] resize-none leading-relaxed"
            />
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E6E4DD] dark:border-[#222225]">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-lg text-xs font-mono text-[#6E6D6A] dark:text-[#8A8A8E] hover:text-[#111110] dark:hover:text-[#EDEDEC] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || mutation.isPending}
              className="px-4 py-1.5 bg-[#111110] dark:bg-[#EDEDEC] hover:opacity-90 disabled:opacity-50 text-white dark:text-black font-mono text-xs font-medium rounded-lg transition-all flex items-center gap-1.5"
            >
              {isSubmitting || mutation.isPending ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Save Entry</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

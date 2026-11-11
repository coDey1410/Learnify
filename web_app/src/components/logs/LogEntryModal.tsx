"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  X,
  Loader2,
  BookOpen,
  Calendar,
  Clock,
  Plus,
  FileText,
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
      topic_id: topics[0]?.id || "",
      title: "",
      notes: "",
      duration_minutes: 30,
      learned_date: todayStr,
    },
  });

  const selectedDate = watch("learned_date");
  const selectedTopicId = watch("topic_id");

  const mutation = useMutation({
    mutationFn: async (data: LogFormData) => {
      const res = await apiClient.post<LearningLogResponse>("/logs/", data);
      return res.data;
    },
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["topics"] });
      await refreshUser();
      reset({
        topic_id: topics[0]?.id || "",
        title: "",
        notes: "",
        duration_minutes: 30,
        learned_date: todayStr,
      });
      onClose();
    },
    onError: (err: unknown) => {
      setServerError(
        getApiErrorMessage(err, "Failed to save learning log. Please try again.")
      );
    },
  });

  if (!isOpen) return null;

  const onSubmit = (data: LogFormData) => {
    setServerError(null);
    mutation.mutate(data);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in overflow-y-auto">
      <div className="w-full max-w-lg bg-[#11131a] border border-[#1e2230] rounded-xl p-6 shadow-2xl relative my-8">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-[#1e2230] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2 mb-5">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <BookOpen className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white tracking-tight">
              Log Learning Activity
            </h2>
            <p className="text-xs text-zinc-400">
              Record what you learned to extend your streak.
            </p>
          </div>
        </div>

        {serverError && (
          <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Topic Selector */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Topic
              </label>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenCreateTopic();
                }}
                className="text-xs text-emerald-400 hover:underline flex items-center gap-1 font-medium"
              >
                <Plus className="w-3 h-3" />
                New Topic
              </button>
            </div>
            {topics.length === 0 ? (
              <div className="p-3 bg-[#090a0f] border border-[#1e2230] rounded-lg text-xs text-zinc-400 flex items-center justify-between">
                <span>No topics yet. Create your first topic to log learning.</span>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenCreateTopic();
                  }}
                  className="px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-semibold rounded"
                >
                  Create
                </button>
              </div>
            ) : (
              <select
                {...register("topic_id")}
                value={selectedTopicId || topics[0]?.id}
                onChange={(e) => setValue("topic_id", e.target.value)}
                className="w-full px-3 py-2 bg-[#090a0f] border border-[#1e2230] rounded-lg text-sm text-zinc-100 focus:outline-none focus:border-emerald-500/50"
              >
                {topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            )}
            {errors.topic_id && (
              <p className="text-xs text-rose-400 mt-1">{errors.topic_id.message}</p>
            )}
          </div>

          {/* Grace Window Date Selector */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
              Activity Date (Grace Window)
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setValue("learned_date", todayStr)}
                className={`flex items-center justify-center gap-2 p-2.5 rounded-lg border text-xs font-medium transition-all ${
                  selectedDate === todayStr
                    ? "bg-emerald-500/10 border-emerald-500 text-emerald-400 font-semibold shadow-sm shadow-emerald-500/10"
                    : "bg-[#090a0f] border-[#1e2230] text-zinc-400 hover:text-zinc-200 hover:border-zinc-700"
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Today ({formatDate(todayStr)})</span>
              </button>

              <button
                type="button"
                onClick={() => setValue("learned_date", yesterdayStr)}
                className={`flex items-center justify-center gap-2 p-2.5 rounded-lg border text-xs font-medium transition-all ${
                  selectedDate === yesterdayStr
                    ? "bg-amber-500/10 border-amber-500 text-amber-400 font-semibold shadow-sm shadow-amber-500/10"
                    : "bg-[#090a0f] border-[#1e2230] text-zinc-400 hover:text-zinc-200 hover:border-zinc-700"
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Yesterday (Grace Window)</span>
              </button>
            </div>
            <input type="hidden" {...register("learned_date")} />
            {errors.learned_date && (
              <p className="text-xs text-rose-400 mt-1">
                {errors.learned_date.message}
              </p>
            )}
          </div>

          {/* Title */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
              What did you learn?
            </label>
            <input
              {...register("title")}
              type="text"
              placeholder="e.g. Mastered React Server Components and data streaming"
              className={`w-full px-3 py-2 bg-[#090a0f] border rounded-lg text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-1 transition-colors ${
                errors.title
                  ? "border-rose-500/50 focus:ring-rose-500"
                  : "border-[#1e2230] focus:border-emerald-500/50 focus:ring-emerald-500/50"
              }`}
            />
            {errors.title && (
              <p className="text-xs text-rose-400 mt-1">{errors.title.message}</p>
            )}
          </div>

          {/* Duration */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
              Duration (minutes)
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-500">
                <Clock className="w-4 h-4" />
              </div>
              <input
                {...register("duration_minutes", { valueAsNumber: true })}
                type="number"
                min="0"
                step="5"
                placeholder="30"
                className={`w-full pl-9 pr-3 py-2 bg-[#090a0f] border rounded-lg text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-1 transition-colors ${
                  errors.duration_minutes
                    ? "border-rose-500/50 focus:ring-rose-500"
                    : "border-[#1e2230] focus:border-emerald-500/50 focus:ring-emerald-500/50"
                }`}
              />
            </div>
            {errors.duration_minutes && (
              <p className="text-xs text-rose-400 mt-1">
                {errors.duration_minutes.message}
              </p>
            )}
          </div>

          {/* Private Notes */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
              Private Notes (Markdown supported)
            </label>
            <div className="relative">
              <textarea
                {...register("notes")}
                rows={4}
                placeholder="Key takeaways, code snippets, documentation links, or ideas..."
                className="w-full px-3 py-2 bg-[#090a0f] border border-[#1e2230] rounded-lg text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-emerald-500/50 font-mono text-xs"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#1e2230]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-zinc-400 hover:text-white rounded-lg hover:bg-[#1e2230] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || mutation.isPending || topics.length === 0}
              className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-black text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5"
            >
              {isSubmitting || mutation.isPending ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Activity"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

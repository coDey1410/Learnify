"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { X, Loader2 } from "lucide-react";
import apiClient from "@/lib/api-client";
import { TopicResponse } from "@/types/api";
import { getApiErrorMessage } from "@/lib/utils";

const PRESET_COLORS = [
  "#10B981", // Emerald
  "#3B82F6", // Blue
  "#8B5CF6", // Purple
  "#EC4899", // Pink
  "#F59E0B", // Amber
  "#EF4444", // Red
  "#14B8A6", // Teal
  "#6366F1", // Indigo
];

const topicSchema = z.object({
  name: z.string().min(1, "Topic name is required").max(50, "Max 50 characters"),
  color_hex: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Must be a valid hex color e.g. #10B981"),
});

type TopicFormData = z.infer<typeof topicSchema>;

interface CreateTopicModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated?: (topic: TopicResponse) => void;
}

export function CreateTopicModal({ isOpen, onClose, onCreated }: CreateTopicModalProps) {
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TopicFormData>({
    resolver: zodResolver(topicSchema),
    defaultValues: {
      name: "",
      color_hex: "#10B981",
    },
  });

  const selectedColor = watch("color_hex");

  const mutation = useMutation({
    mutationFn: async (data: TopicFormData) => {
      const res = await apiClient.post<TopicResponse>("/topics/", data);
      return res.data;
    },
    onSuccess: (newTopic) => {
      queryClient.invalidateQueries({ queryKey: ["topics"] });
      reset();
      onCreated?.(newTopic);
      onClose();
    },
    onError: (err: unknown) => {
      setServerError(
        getApiErrorMessage(err, "Failed to create topic. Please try again.")
      );
    },
  });

  if (!isOpen) return null;

  const onSubmit = (data: TopicFormData) => {
    setServerError(null);
    mutation.mutate(data);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-md bg-white dark:bg-[#121214] border border-[#E6E4DD] dark:border-[#222225] rounded-xl p-6 shadow-2xl relative text-[#111110] dark:text-[#EDEDEC]">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1 rounded text-[#6E6D6A] dark:text-[#8A8A8E] hover:text-[#111110] dark:hover:text-[#EDEDEC] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="mb-5">
          <h2 className="font-serif text-2xl font-normal tracking-tight text-[#111110] dark:text-[#EDEDEC]">
            Create Learning Topic
          </h2>
          <p className="text-xs text-[#6E6D6A] dark:text-[#8A8A8E] mt-0.5">
            Organize and color-code your learning log categories.
          </p>
        </div>

        {serverError && (
          <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-mono text-[#6E6D6A] dark:text-[#8A8A8E] mb-1">
              Topic Name
            </label>
            <input
              {...register("name")}
              type="text"
              placeholder="e.g. Next.js, Rust, System Design"
              className="w-full px-3.5 py-2 bg-transparent border border-[#E6E4DD] dark:border-[#222225] rounded-lg text-sm text-[#111110] dark:text-[#EDEDEC] placeholder-[#6E6D6A]/50 focus:outline-none focus:border-[#111110] dark:focus:border-[#EDEDEC]"
            />
            {errors.name && (
              <p className="text-xs text-rose-500 mt-1">{errors.name.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-mono text-[#6E6D6A] dark:text-[#8A8A8E] mb-1">
              Color Tag
            </label>
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              {PRESET_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setValue("color_hex", color)}
                  className={`w-6 h-6 rounded-full transition-transform ${
                    selectedColor === color
                      ? "scale-125 ring-2 ring-offset-2 ring-offset-white dark:ring-offset-[#121214] ring-[#111110] dark:ring-[#EDEDEC]"
                      : "hover:scale-110"
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
            <input
              {...register("color_hex")}
              type="text"
              placeholder="#10B981"
              className="w-full px-3.5 py-1.5 bg-transparent border border-[#E6E4DD] dark:border-[#222225] rounded-lg text-xs font-mono text-[#111110] dark:text-[#EDEDEC] focus:outline-none focus:border-[#111110] dark:focus:border-[#EDEDEC]"
            />
            {errors.color_hex && (
              <p className="text-xs text-rose-500 mt-1">
                {errors.color_hex.message}
              </p>
            )}
          </div>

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
                  <span>Creating...</span>
                </>
              ) : (
                <span>Create Topic</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

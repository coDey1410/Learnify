"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { X, Loader2, Tag, Palette } from "lucide-react";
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-md bg-[#11131a] border border-[#1e2230] rounded-xl p-6 shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-[#1e2230] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2 mb-5">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Tag className="w-4 h-4" />
          </div>
          <h2 className="text-lg font-bold text-white tracking-tight">
            Create Learning Topic
          </h2>
        </div>

        {serverError && (
          <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
              Topic Name
            </label>
            <input
              {...register("name")}
              type="text"
              placeholder="e.g. Distributed Systems, Rust, Next.js"
              className={`w-full px-3 py-2 bg-[#090a0f] border rounded-lg text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-1 transition-colors ${
                errors.name
                  ? "border-rose-500/50 focus:ring-rose-500"
                  : "border-[#1e2230] focus:border-emerald-500/50 focus:ring-emerald-500/50"
              }`}
            />
            {errors.name && (
              <p className="text-xs text-rose-400 mt-1">{errors.name.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
              Badge Color
            </label>
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              {PRESET_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setValue("color_hex", c)}
                  className={`w-7 h-7 rounded-full border-2 transition-transform hover:scale-110 flex items-center justify-center ${
                    selectedColor.toUpperCase() === c.toUpperCase()
                      ? "border-white scale-110 ring-2 ring-emerald-500/50"
                      : "border-transparent"
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-500">
                  <Palette className="w-4 h-4" />
                </div>
                <input
                  {...register("color_hex")}
                  type="text"
                  placeholder="#10B981"
                  className="w-full pl-9 pr-3 py-1.5 bg-[#090a0f] border border-[#1e2230] rounded-lg text-xs text-zinc-200 uppercase font-mono focus:outline-none focus:border-emerald-500/50"
                />
              </div>
              <div
                className="w-8 h-8 rounded-lg border border-[#1e2230] shrink-0"
                style={{ backgroundColor: selectedColor || "#10B981" }}
              />
            </div>
            {errors.color_hex && (
              <p className="text-xs text-rose-400 mt-1">
                {errors.color_hex.message}
              </p>
            )}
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
              disabled={isSubmitting || mutation.isPending}
              className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-black text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5"
            >
              {isSubmitting || mutation.isPending ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Creating...
                </>
              ) : (
                "Create Topic"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}


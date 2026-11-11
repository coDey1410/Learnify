"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Flame, Loader2, Lock, Mail, User as UserIcon, Tag } from "lucide-react";
import apiClient from "@/lib/api-client";
import { useAuth } from "@/components/providers/AuthProvider";
import { TokenResponse } from "@/types/api";

const registerSchema = z.object({
  username: z
    .string()
    .min(3, "Username must be at least 3 characters")
    .max(32, "Username cannot exceed 32 characters")
    .regex(
      /^[a-zA-Z0-9_-]+$/,
      "Username can only contain letters, numbers, hyphens, and underscores"
    ),
  display_name: z
    .string()
    .min(1, "Display name is required")
    .max(64, "Display name cannot exceed 64 characters"),
  email: z
    .string()
    .min(5, "Email is required")
    .max(255)
    .email("Please enter a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password cannot exceed 128 characters"),
});

type RegisterFormData = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      username: "",
      display_name: "",
      email: "",
      password: "",
    },
  });

  const onSubmit = async (data: RegisterFormData) => {
    setServerError(null);
    try {
      const response = await apiClient.post<TokenResponse>("/auth/register", data);
      login(response.data);
      router.push("/dashboard");
    } catch (err: unknown) {
      if (
        typeof err === "object" &&
        err !== null &&
        "response" in err &&
        typeof (err as { response?: { data?: { detail?: string } } }).response?.data?.detail === "string"
      ) {
        setServerError((err as { response: { data: { detail: string } } }).response.data.detail);
      } else {
        setServerError("Registration failed. Please check your details and try again.");
      }
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#11131a] border border-[#1e2230] rounded-xl p-8 shadow-2xl">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2 mb-4 group">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Flame className="w-6 h-6 text-emerald-400" />
            </div>
            <span className="font-bold text-xl tracking-tight text-white">
              Learnify
            </span>
          </Link>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Create an account
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Build a consistent daily learning habit with 365-day streaks.
          </p>
        </div>

        {serverError && (
          <div className="mb-6 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
              Username
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-500">
                <UserIcon className="w-4 h-4" />
              </div>
              <input
                {...register("username")}
                type="text"
                autoComplete="username"
                placeholder="alice_dev"
                className={`w-full pl-9 pr-3 py-2 bg-[#090a0f] border rounded-lg text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-1 transition-colors ${
                  errors.username
                    ? "border-rose-500/50 focus:ring-rose-500"
                    : "border-[#1e2230] focus:border-emerald-500/50 focus:ring-emerald-500/50"
                }`}
              />
            </div>
            {errors.username && (
              <p className="text-xs text-rose-400 mt-1">
                {errors.username.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
              Display Name
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-500">
                <Tag className="w-4 h-4" />
              </div>
              <input
                {...register("display_name")}
                type="text"
                placeholder="Alice Hopper"
                className={`w-full pl-9 pr-3 py-2 bg-[#090a0f] border rounded-lg text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-1 transition-colors ${
                  errors.display_name
                    ? "border-rose-500/50 focus:ring-rose-500"
                    : "border-[#1e2230] focus:border-emerald-500/50 focus:ring-emerald-500/50"
                }`}
              />
            </div>
            {errors.display_name && (
              <p className="text-xs text-rose-400 mt-1">
                {errors.display_name.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-500">
                <Mail className="w-4 h-4" />
              </div>
              <input
                {...register("email")}
                type="email"
                autoComplete="email"
                placeholder="alice@example.com"
                className={`w-full pl-9 pr-3 py-2 bg-[#090a0f] border rounded-lg text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-1 transition-colors ${
                  errors.email
                    ? "border-rose-500/50 focus:ring-rose-500"
                    : "border-[#1e2230] focus:border-emerald-500/50 focus:ring-emerald-500/50"
                }`}
              />
            </div>
            {errors.email && (
              <p className="text-xs text-rose-400 mt-1">
                {errors.email.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
              Password
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-500">
                <Lock className="w-4 h-4" />
              </div>
              <input
                {...register("password")}
                type="password"
                autoComplete="new-password"
                placeholder="Minimum 8 characters"
                className={`w-full pl-9 pr-3 py-2 bg-[#090a0f] border rounded-lg text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-1 transition-colors ${
                  errors.password
                    ? "border-rose-500/50 focus:ring-rose-500"
                    : "border-[#1e2230] focus:border-emerald-500/50 focus:ring-emerald-500/50"
                }`}
              />
            </div>
            {errors.password && (
              <p className="text-xs text-rose-400 mt-1">
                {errors.password.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full mt-2 py-2.5 px-4 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-black font-semibold rounded-lg text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/10 cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Creating account...
              </>
            ) : (
              "Create Account"
            )}
          </button>
        </form>

        <div className="mt-6 pt-6 border-t border-[#1e2230] text-center text-xs text-zinc-400">
          Already have an account?{" "}
          <Link
            href="/login"
            className="text-emerald-400 hover:underline font-semibold"
          >
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}


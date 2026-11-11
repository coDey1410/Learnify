"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Flame, Loader2, Lock, User as UserIcon } from "lucide-react";
import apiClient from "@/lib/api-client";
import { useAuth } from "@/components/providers/AuthProvider";
import { TokenResponse } from "@/types/api";

const loginSchema = z.object({
  email_or_username: z
    .string()
    .min(1, "Please enter your email or username")
    .max(255),
  password: z
    .string()
    .min(1, "Please enter your password")
    .max(128),
});

type LoginFormData = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email_or_username: "",
      password: "",
    },
  });

  const onSubmit = async (data: LoginFormData) => {
    setServerError(null);
    try {
      const response = await apiClient.post<TokenResponse>("/auth/login", data);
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
        setServerError("Failed to sign in. Please verify your credentials.");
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
            Welcome back
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Sign in to track your learning logs & maintain your streak.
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
              Email or Username
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-500">
                <UserIcon className="w-4 h-4" />
              </div>
              <input
                {...register("email_or_username")}
                type="text"
                autoComplete="username"
                placeholder="developer or dev@example.com"
                className={`w-full pl-9 pr-3 py-2 bg-[#090a0f] border rounded-lg text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-1 transition-colors ${
                  errors.email_or_username
                    ? "border-rose-500/50 focus:ring-rose-500"
                    : "border-[#1e2230] focus:border-emerald-500/50 focus:ring-emerald-500/50"
                }`}
              />
            </div>
            {errors.email_or_username && (
              <p className="text-xs text-rose-400 mt-1">
                {errors.email_or_username.message}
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
                autoComplete="current-password"
                placeholder="••••••••"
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
                Signing in...
              </>
            ) : (
              "Sign In"
            )}
          </button>
        </form>

        <div className="mt-6 pt-6 border-t border-[#1e2230] text-center text-xs text-zinc-400">
          Don&apos;t have an account?{" "}
          <Link
            href="/register"
            className="text-emerald-400 hover:underline font-semibold"
          >
            Create an account
          </Link>
        </div>
      </div>
    </div>
  );
}


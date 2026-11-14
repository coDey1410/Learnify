"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Flame,
  Loader2,
  Lock,
  Mail,
  ArrowLeft,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";
import apiClient from "@/lib/api-client";
import { useAuth } from "@/components/providers/AuthProvider";
import { LoginInitResponse, TokenResponse } from "@/types/api";
import { GoogleAuthButton } from "@/components/auth/GoogleAuthButton";
import { OtpInput } from "@/components/auth/OtpInput";

const loginSchema = z.object({
  identifier: z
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

  const [step, setStep] = useState<1 | 2>(1);
  const [targetEmail, setTargetEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [countdown, setCountdown] = useState(0);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      identifier: "",
      password: "",
    },
  });

  // 60-second countdown timer
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (countdown > 0) {
      timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [countdown]);

  const handleApiError = (err: unknown, fallback: string) => {
    if (
      typeof err === "object" &&
      err !== null &&
      "response" in err &&
      typeof (err as { response?: { data?: { detail?: string } } }).response?.data?.detail === "string"
    ) {
      setServerError((err as { response: { data: { detail: string } } }).response.data.detail);
    } else {
      setServerError(fallback);
    }
  };

  // Step 1: Validate Password & Request 2FA OTP
  const onCredentialsSubmit = async (data: LoginFormData) => {
    setServerError(null);
    setSuccessMessage(null);
    try {
      const res = await apiClient.post<LoginInitResponse>("/auth/login/init", data);
      setTargetEmail(res.data.email);
      setStep(2);
      setCountdown(60);
      setSuccessMessage(`Security code sent to ${res.data.email}`);
    } catch (err: unknown) {
      handleApiError(err, "Invalid email/username or password. Please try again.");
    }
  };

  // Resend 2FA Code
  const handleResendOtp = async () => {
    if (countdown > 0) return;
    setServerError(null);
    try {
      const values = getValues();
      await apiClient.post<LoginInitResponse>("/auth/login/init", values);
      setCountdown(60);
      setSuccessMessage(`A new verification code was sent to ${targetEmail}`);
    } catch (err: unknown) {
      handleApiError(err, "Failed to resend verification code.");
    }
  };

  // Step 2: Verify 2FA OTP
  const onOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otpCode.length !== 6) {
      setServerError("Please enter the complete 6-digit verification code");
      return;
    }

    setServerError(null);
    setIsVerifyingOtp(true);
    try {
      const res = await apiClient.post<TokenResponse>("/auth/login/verify", {
        email: targetEmail,
        code: otpCode,
      });
      login(res.data);
      router.push("/dashboard");
    } catch (err: unknown) {
      handleApiError(err, "Invalid or expired verification code.");
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#11131a] border border-[#1e2230] rounded-2xl p-6 sm:p-8 shadow-2xl">
        <div className="text-center mb-6">
          <Link href="/" className="inline-flex items-center gap-2 mb-3 group">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Flame className="w-6 h-6 text-emerald-400" />
            </div>
            <span className="font-bold text-xl tracking-tight text-white">
              Learnify
            </span>
          </Link>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            {step === 1 ? "Sign in to Learnify" : "Two-Step Verification"}
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            {step === 1
              ? "Sign in with Google or enter your credentials below."
              : `Enter the 6-digit code sent to ${targetEmail}`}
          </p>
        </div>

        {serverError && (
          <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm">
            {serverError}
          </div>
        )}

        {successMessage && !serverError && (
          <div className="mb-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {step === 1 ? (
          <div>
            {/* Option A: Google Sign-In */}
            <div className="mb-5">
              <GoogleAuthButton
                onError={(err) => setServerError(err)}
                text="continue_with"
              />
              <div className="relative my-5">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-[#1e2230]" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-[#11131a] px-3 text-zinc-500 font-semibold tracking-wider">
                    Or sign in with email
                  </span>
                </div>
              </div>
            </div>

            {/* Option B: Email/Username + Password Form */}
            <form onSubmit={handleSubmit(onCredentialsSubmit)} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Email or Username
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-500">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    {...register("identifier")}
                    type="text"
                    autoComplete="username"
                    placeholder="alex or alex@example.com"
                    className={`w-full pl-9 pr-3 py-2 bg-[#090a0f] border rounded-lg text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-1 transition-colors ${
                      errors.identifier
                        ? "border-rose-500/50 focus:ring-rose-500"
                        : "border-[#1e2230] focus:border-emerald-500/50 focus:ring-emerald-500/50"
                    }`}
                  />
                </div>
                {errors.identifier && (
                  <p className="text-xs text-rose-400 mt-1">
                    {errors.identifier.message}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    Password
                  </label>
                  <Link
                    href="/forgot-password"
                    className="text-xs text-emerald-400 hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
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
                    Checking credentials...
                  </>
                ) : (
                  "Continue with Password"
                )}
              </button>
            </form>
          </div>
        ) : (
          /* Step 2: 6-Digit Email OTP Verification */
          <form onSubmit={onOtpSubmit} className="space-y-4">
            <div className="p-3 bg-[#090a0f] border border-[#1e2230] rounded-xl flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 text-zinc-300">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>2FA Code sent to <strong className="text-white">{targetEmail}</strong></span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  setOtpCode("");
                  setServerError(null);
                }}
                className="text-emerald-400 hover:underline flex items-center gap-1 font-medium"
              >
                <ArrowLeft className="w-3 h-3" /> Change
              </button>
            </div>

            <div className="py-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-3 text-center">
                Enter 6-Digit Code
              </label>
              <OtpInput
                value={otpCode}
                onChange={setOtpCode}
                disabled={isVerifyingOtp}
              />
            </div>

            <div className="flex items-center justify-between text-xs text-zinc-400 pt-1">
              <span>Didn&apos;t receive email?</span>
              {countdown > 0 ? (
                <span className="text-zinc-500 font-mono">
                  Resend in {countdown}s
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleResendOtp}
                  className="text-emerald-400 hover:underline font-semibold"
                >
                  Resend Code
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={isVerifyingOtp || otpCode.length !== 6}
              className="w-full mt-2 py-2.5 px-4 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-black font-semibold rounded-lg text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/10 cursor-pointer"
            >
              {isVerifyingOtp ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Verifying code...
                </>
              ) : (
                "Verify & Sign In"
              )}
            </button>
          </form>
        )}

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

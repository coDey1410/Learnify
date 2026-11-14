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
  ShieldAlert,
} from "lucide-react";
import apiClient from "@/lib/api-client";
import { OtpInput } from "@/components/auth/OtpInput";

const forgotSchema = z.object({
  email: z
    .string()
    .min(5, "Email is required")
    .max(255)
    .email("Please enter a valid email address"),
});

const resetSchema = z
  .object({
    new_password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password cannot exceed 128 characters"),
    confirm_password: z
      .string()
      .min(1, "Please confirm your new password"),
  })
  .refine((data) => data.new_password === data.confirm_password, {
    message: "Passwords do not match",
    path: ["confirm_password"],
  });

type ForgotFormData = z.infer<typeof forgotSchema>;
type ResetFormData = z.infer<typeof resetSchema>;

export default function ForgotPasswordPage() {
  const router = useRouter();

  const [step, setStep] = useState<1 | 2>(1);
  const [resolvedEmail, setResolvedEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [countdown, setCountdown] = useState(0);
  const [isResetting, setIsResetting] = useState(false);

  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Form for step 1
  const {
    register: registerForgot,
    handleSubmit: handleForgotSubmit,
    formState: { errors: forgotErrors, isSubmitting: isSendingCode },
  } = useForm<ForgotFormData>({
    resolver: zodResolver(forgotSchema),
    defaultValues: {
      email: "",
    },
  });

  // Form for step 2
  const {
    register: registerReset,
    handleSubmit: handleResetSubmit,
    formState: { errors: resetErrors },
  } = useForm<ResetFormData>({
    resolver: zodResolver(resetSchema),
    defaultValues: {
      new_password: "",
      confirm_password: "",
    },
  });

  // Countdown timer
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

  // Step 1: Submit email to request password reset code
  const onForgotSubmit = async (data: ForgotFormData) => {
    setServerError(null);
    setSuccessMessage(null);
    try {
      await apiClient.post("/auth/password/forgot", {
        email: data.email.trim().toLowerCase(),
      });
      setResolvedEmail(data.email.trim().toLowerCase());
      setStep(2);
      setCountdown(60);
      setSuccessMessage("If an account matches this email, a 6-digit reset code has been sent.");
    } catch (err: unknown) {
      handleApiError(err, "Failed to send password reset code. Please try again.");
    }
  };

  // Resend reset code
  const handleResendCode = async () => {
    if (countdown > 0) return;
    setServerError(null);
    try {
      await apiClient.post("/auth/password/forgot", {
        email: resolvedEmail,
      });
      setCountdown(60);
      setSuccessMessage(`A new reset code was sent to ${resolvedEmail}`);
    } catch (err: unknown) {
      handleApiError(err, "Failed to resend reset code.");
    }
  };

  // Step 2: Submit OTP + New Password
  const onResetSubmit = async (data: ResetFormData) => {
    if (otpCode.length !== 6) {
      setServerError("Please enter the complete 6-digit verification code");
      return;
    }

    setServerError(null);
    setIsResetting(true);
    try {
      await apiClient.post("/auth/password/reset", {
        email: resolvedEmail,
        code: otpCode,
        new_password: data.new_password,
      });
      setSuccessMessage("Password reset successfully! Redirecting to login...");
      setTimeout(() => {
        router.push("/login");
      }, 1500);
    } catch (err: unknown) {
      handleApiError(err, "Failed to reset password. Please check your verification code.");
    } finally {
      setIsResetting(false);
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
            Reset Password
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            {step === 1
              ? "Enter your registered email address to receive a 6-digit reset code."
              : `Enter the reset code sent to ${resolvedEmail}`}
          </p>
        </div>

        {serverError && (
          <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm">
            {serverError}
          </div>
        )}

        {successMessage && (
          <div className="mb-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {step === 1 ? (
          /* Step 1: Enter Email */
          <form onSubmit={handleForgotSubmit(onForgotSubmit)} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-500">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  {...registerForgot("email")}
                  type="email"
                  placeholder="you@example.com"
                  className={`w-full pl-9 pr-3 py-2 bg-[#090a0f] border rounded-lg text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-1 transition-colors ${
                    forgotErrors.email
                      ? "border-rose-500/50 focus:ring-rose-500"
                      : "border-[#1e2230] focus:border-emerald-500/50 focus:ring-emerald-500/50"
                  }`}
                />
              </div>
              {forgotErrors.email && (
                <p className="text-xs text-rose-400 mt-1">{forgotErrors.email.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSendingCode}
              className="w-full mt-2 py-2.5 px-4 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-black font-semibold rounded-lg text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/10 cursor-pointer"
            >
              {isSendingCode ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Sending reset code...
                </>
              ) : (
                "Send Reset Code"
              )}
            </button>
          </form>
        ) : (
          /* Step 2: OTP + New Password Form */
          <form onSubmit={handleResetSubmit(onResetSubmit)} className="space-y-4">
            <div className="p-3 bg-[#090a0f] border border-[#1e2230] rounded-xl flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 text-zinc-300">
                <ShieldAlert className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Code sent to <strong className="text-white">{resolvedEmail}</strong></span>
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

            <div className="py-1">
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2.5 text-center">
                6-Digit Reset Code
              </label>
              <OtpInput
                value={otpCode}
                onChange={setOtpCode}
                disabled={isResetting}
              />
            </div>

            <div className="flex items-center justify-between text-xs text-zinc-400 pt-0.5">
              <span>Didn&apos;t receive code?</span>
              {countdown > 0 ? (
                <span className="text-zinc-500 font-mono">
                  Resend in {countdown}s
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleResendCode}
                  className="text-emerald-400 hover:underline font-semibold"
                >
                  Resend Code
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                New Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-500">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  {...registerReset("new_password")}
                  type="password"
                  placeholder="Min 8 characters"
                  className={`w-full pl-9 pr-3 py-2 bg-[#090a0f] border rounded-lg text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-1 transition-colors ${
                    resetErrors.new_password
                      ? "border-rose-500/50 focus:ring-rose-500"
                      : "border-[#1e2230] focus:border-emerald-500/50 focus:ring-emerald-500/50"
                  }`}
                />
              </div>
              {resetErrors.new_password && (
                <p className="text-xs text-rose-400 mt-1">{resetErrors.new_password.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                Confirm New Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-500">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  {...registerReset("confirm_password")}
                  type="password"
                  placeholder="Repeat new password"
                  className={`w-full pl-9 pr-3 py-2 bg-[#090a0f] border rounded-lg text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-1 transition-colors ${
                    resetErrors.confirm_password
                      ? "border-rose-500/50 focus:ring-rose-500"
                      : "border-[#1e2230] focus:border-emerald-500/50 focus:ring-emerald-500/50"
                  }`}
                />
              </div>
              {resetErrors.confirm_password && (
                <p className="text-xs text-rose-400 mt-1">{resetErrors.confirm_password.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isResetting || otpCode.length !== 6}
              className="w-full mt-2 py-2.5 px-4 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-black font-semibold rounded-lg text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/10 cursor-pointer"
            >
              {isResetting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Updating password...
                </>
              ) : (
                "Reset Password"
              )}
            </button>
          </form>
        )}

        <div className="mt-6 pt-6 border-t border-[#1e2230] text-center text-xs text-zinc-400">
          Remembered your password?{" "}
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

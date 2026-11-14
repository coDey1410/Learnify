"use client";

import { useState } from "react";
import { GoogleLogin, CredentialResponse } from "@react-oauth/google";
import { Loader2 } from "lucide-react";
import apiClient from "@/lib/api-client";
import { useAuth } from "@/components/providers/AuthProvider";
import { TokenResponse } from "@/types/api";
import { useRouter } from "next/navigation";

interface GoogleAuthButtonProps {
  onError: (error: string) => void;
  text?: "signin_with" | "signup_with" | "continue_with";
}

export function GoogleAuthButton({
  onError,
  text = "continue_with",
}: GoogleAuthButtonProps) {
  const router = useRouter();
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);

  const handleCredentialResponse = async (response: CredentialResponse) => {
    if (!response.credential) {
      onError("Google did not return authentication credentials. Please try again.");
      return;
    }

    setLoading(true);
    try {
      const res = await apiClient.post<TokenResponse>("/auth/google", {
        id_token: response.credential,
      });
      login(res.data);
      router.push("/dashboard");
    } catch (err: unknown) {
      setLoading(false);
      if (
        typeof err === "object" &&
        err !== null &&
        "response" in err &&
        typeof (err as { response?: { data?: { detail?: string } } }).response?.data?.detail === "string"
      ) {
        onError((err as { response: { data: { detail: string } } }).response.data.detail);
      } else {
        onError("Google sign in failed. Please try again or use another method.");
      }
    }
  };

  return (
    <div className="w-full relative flex flex-col items-center">
      {loading ? (
        <div className="w-full py-2.5 px-4 bg-[#1e2230] text-zinc-300 font-medium rounded-lg text-sm flex items-center justify-center gap-2 border border-[#2a2f42]">
          <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
          Signing in with Google...
        </div>
      ) : (
        <div className="w-full flex justify-center [&>div]:w-full [&>div>div]:w-full [&_iframe]:!w-full [&_iframe]:!m-0">
          <GoogleLogin
            onSuccess={handleCredentialResponse}
            onError={() => {
              onError("Google sign in was unsuccessful. Please check your browser or popups.");
            }}
            theme="filled_black"
            size="large"
            text={text}
            shape="rectangular"
            width="100%"
          />
        </div>
      )}
    </div>
  );
}


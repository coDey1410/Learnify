import { ReactNode } from "react";
import { GoogleProvider } from "@/components/providers/GoogleProvider";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return <GoogleProvider>{children}</GoogleProvider>;
}


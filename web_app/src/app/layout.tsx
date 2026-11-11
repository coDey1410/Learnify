import type { Metadata } from "next";
import "./globals.css";
import { QueryProvider } from "@/components/providers/QueryProvider";
import { AuthProvider } from "@/components/providers/AuthProvider";
import { Navbar } from "@/components/layout/Navbar";

export const metadata: Metadata = {
  title: "Learnify - Track your daily learning & share knowledge",
  description:
    "Developer and writer daily learning tracker, 365-day heatmaps, and markdown knowledge garden.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="bg-[#090a0f] text-zinc-100 min-h-screen flex flex-col antialiased">
        <QueryProvider>
          <AuthProvider>
            <Navbar />
            <main className="flex-1 w-full">{children}</main>
          </AuthProvider>
        </QueryProvider>
      </body>
    </html>
  );
}


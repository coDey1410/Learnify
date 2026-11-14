import type { Metadata } from "next";
import { Instrument_Serif, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { QueryProvider } from "@/components/providers/QueryProvider";
import { AuthProvider } from "@/components/providers/AuthProvider";
import { Navbar } from "@/components/layout/Navbar";

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-serif",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Learnify - Minimalist Knowledge Garden & Learning Tracker",
  description:
    "Developer and writer daily learning tracker, 365-day heatmaps, and markdown knowledge garden.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`dark ${instrumentSerif.variable} ${plusJakartaSans.variable} ${jetbrainsMono.variable}`}
    >
      <body className="bg-[#FAF9F6] dark:bg-[#0A0A0B] text-[#111110] dark:text-[#EDEDEC] font-sans min-h-screen flex flex-col antialiased selection:bg-neutral-200 dark:selection:bg-neutral-800">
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

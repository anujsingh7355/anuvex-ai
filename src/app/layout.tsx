import type { Metadata } from "next";
import "./globals.css";
import { AppProviders } from "@/components/providers/AppProviders";

export const metadata: Metadata = {
  title: "Anuvex AI — Personal AI Assistant | Anuvex Technologies",
  description:
    "Anuvex AI is your bilingual personal productivity assistant and AI companion by Anuvex Technologies — featuring AI chat, voice commands, daily planning, Hindi motivation, goal tracking, and privacy-first controls.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="min-h-screen antialiased font-sans">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}

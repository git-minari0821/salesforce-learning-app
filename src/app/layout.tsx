import type { Metadata } from "next";
import "./globals.css";
import { UserHeader } from "@/components/layout/user-header";
import { ToastProvider } from "@/components/ui/toast";

export const metadata: Metadata = {
  title: {
    default: "Salesforce Learning Platform",
    template: "%s | Salesforce Learning Platform",
  },
  description: "Salesforce認定資格の学習を支援する社内向けプラットフォーム",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <header className="border-b bg-white/90 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-3 sm:h-16 sm:px-6">
            <span className="hidden font-semibold tracking-tight sm:inline">
              Salesforce Learning Platform
            </span>
            <span className="shrink-0 text-sm font-semibold tracking-tight sm:hidden">
              SF Learning
            </span>
            <UserHeader />
          </div>
        </header>
        <ToastProvider>{children}</ToastProvider>
        <footer className="text-muted-foreground border-t py-6 text-center text-sm">
          社内学習用プラットフォーム
        </footer>
      </body>
    </html>
  );
}

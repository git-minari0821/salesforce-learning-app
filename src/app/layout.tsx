import type { Metadata } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/layout/site-header";
import { ToastProvider } from "@/components/ui/toast";
import { SiteFooter } from "@/components/marketing/site-footer";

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
          <SiteHeader />
        </header>
        <ToastProvider>{children}</ToastProvider>
        <SiteFooter />
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { requireEditorOrAdmin } from "@/lib/permissions";
import { privatePageMetadata } from "@/lib/seo";

export const metadata: Metadata = privatePageMetadata;

export default async function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await requireEditorOrAdmin();
  return children;
}

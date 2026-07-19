import { requireEditorOrAdmin } from "@/lib/permissions";

export default async function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await requireEditorOrAdmin();
  return children;
}

"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export function HeaderFrame({
  learning,
  marketing,
}: {
  learning: ReactNode;
  marketing: ReactNode;
}) {
  const pathname = usePathname();

  return <>{pathname === "/" ? marketing : learning}</>;
}

import type { NextConfig } from "next";
import { assertProductionBuildRequirements } from "./src/lib/env";
import { getSecurityHeaders } from "./src/lib/security-headers";

// Vercel Production では共有レート制限ストア（Upstash）を必須とする。
assertProductionBuildRequirements();

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: getSecurityHeaders({
          isDev: process.env.NODE_ENV === "development",
        }),
      },
    ];
  },
};

export default nextConfig;

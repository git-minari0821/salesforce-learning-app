import type { NextConfig } from "next";
import { assertProductionBuildRequirements } from "./src/lib/env";

// Vercel Production では共有レート制限ストア（Upstash）を必須とする。
assertProductionBuildRequirements();

const nextConfig: NextConfig = {/* config options here */};

export default nextConfig;

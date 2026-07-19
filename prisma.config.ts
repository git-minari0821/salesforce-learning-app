import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  // Prisma CLIのmigrationはSupabaseの直接接続を使用する。
  // アプリ実行時はsrc/lib/db.tsがDATABASE_URL（pooler）を使用する。
  datasource: { url: env("DIRECT_URL") },
});

import { PrismaAdapter } from "@auth/prisma-adapter";
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { db } from "@/lib/db";
import { getServerEnv } from "@/lib/env";

const env = getServerEnv();
const googleConfigured = Boolean(env.AUTH_GOOGLE_ID && env.AUTH_GOOGLE_SECRET);

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(db),
  secret:
    env.AUTH_SECRET ?? "template-build-only-secret-not-for-production-use",
  trustHost: env.AUTH_TRUST_HOST === "true",
  providers: googleConfigured
    ? [
        Google({
          clientId: env.AUTH_GOOGLE_ID!,
          clientSecret: env.AUTH_GOOGLE_SECRET!,
        }),
      ]
    : [],
  pages: { signIn: "/login" },
  callbacks: {
    async signIn({ user }) {
      if (!user.email) return false;
      const existing = await db.user.findUnique({
        where: { email: user.email },
        select: { isActive: true },
      });
      return existing?.isActive ?? true;
    },
    session({ session, user }) {
      session.user.id = user.id;
      session.user.role = user.role;
      session.user.isActive = user.isActive;
      return session;
    },
  },
  events: {
    async createUser({ user }) {
      if (!user.email) return;
      const initialAdmins = env.ADMIN_EMAILS.split(",")
        .map((email) => email.trim().toLowerCase())
        .filter(Boolean);
      if (initialAdmins.includes(user.email.toLowerCase())) {
        await db.user.update({
          where: { id: user.id },
          data: { role: "ADMIN" },
        });
      }
    },
  },
});

import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";

import { db } from "@/lib/db";
import { parseServerEnv } from "@/lib/env";

const env = parseServerEnv();

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(db),
  secret: env.AUTH_SECRET,
  trustHost: env.AUTH_TRUST_HOST === "true",
  providers: [
    Google({
      clientId: env.AUTH_GOOGLE_ID,
      clientSecret: env.AUTH_GOOGLE_SECRET,
    }),
  ],
  pages: { signIn: "/login" },
  callbacks: {
    async signIn({ user }) {
      if (!user.email) return false;
      const existing = await db.user.findUnique({
        where: { email: user.email },
        select: { id: true, isActive: true },
      });
      if (existing && !existing.isActive) return false;
      if (existing)
        await db.user.update({
          where: { id: existing.id },
          data: { lastLoginAt: new Date() },
        });
      return true;
    },
    session({ session, user }) {
      session.user.id = user.id;
      session.user.role = user.role;
      session.user.isActive = user.isActive;
      session.user.version = user.version;
      return session;
    },
  },
  events: {
    async createUser({ user }) {
      if (!user.email) return;
      const adminEmails = env.ADMIN_EMAILS.split(",").map((email) =>
        email.trim().toLowerCase(),
      );
      if (adminEmails.includes(user.email.toLowerCase())) {
        await db.user.update({
          where: { id: user.id },
          data: { role: "ADMIN", lastLoginAt: new Date() },
        });
      } else {
        await db.user.update({
          where: { id: user.id },
          data: { lastLoginAt: new Date() },
        });
      }
    },
  },
});

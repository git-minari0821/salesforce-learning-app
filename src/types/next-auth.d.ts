import type { DefaultSession } from "next-auth";
import type { UserRole } from "@/generated/prisma/enums";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: UserRole;
      isActive: boolean;
      version: number;
    } & DefaultSession["user"];
  }

  interface User {
    role: UserRole;
    isActive: boolean;
    version: number;
  }
}

declare module "@auth/core/adapters" {
  interface AdapterUser {
    role: UserRole;
    isActive: boolean;
    version: number;
  }
}

import "server-only";
import { db } from "@/lib/db";

export const userRepository = {
  findById: (id: string) => db.user.findUnique({ where: { id } }),
  list: (limit = 50) =>
    db.user.findMany({
      take: Math.min(Math.max(limit, 1), 100),
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    }),
};

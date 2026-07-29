export function canAccessAdmin(role: "USER" | "ADMIN") {
  return role === "ADMIN";
}

export class OwnershipError extends Error {
  constructor() {
    super("RESOURCE_NOT_FOUND");
  }
}

export function assertOwner(resourceUserId: string, currentUserId: string) {
  if (resourceUserId !== currentUserId) throw new OwnershipError();
}

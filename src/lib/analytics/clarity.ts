export function identifyClaritySession(
  context: "public" | "learning" | "marketing",
) {
  if (typeof window === "undefined") return;
  window.clarity?.("set", "surface", context);
}

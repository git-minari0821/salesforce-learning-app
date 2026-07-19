import type { HistoryFilters } from "@/schemas/history";

export function buildHistoryPageHref(
  filters: Pick<
    HistoryFilters,
    "period" | "certificationId" | "categoryId" | "result"
  >,
  page: number,
) {
  const query = new URLSearchParams({
    period: filters.period,
    result: filters.result,
    page: String(page),
  });
  if (filters.certificationId)
    query.set("certificationId", filters.certificationId);
  if (filters.categoryId) query.set("categoryId", filters.categoryId);
  return `/history?${query}`;
}

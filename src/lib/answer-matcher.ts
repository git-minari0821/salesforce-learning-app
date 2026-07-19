export function isExactMatch(selectedIds: string[], correctIds: string[]) {
  const selected = new Set(selectedIds);
  const correct = new Set(correctIds);
  return (
    selected.size === selectedIds.length &&
    selected.size === correct.size &&
    [...correct].every((id) => selected.has(id))
  );
}

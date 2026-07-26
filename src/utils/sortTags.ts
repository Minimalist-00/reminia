export function sortItemsByOrderAndCount(
  items: string[],
  order: string[],
  counts: Record<string, number>
): string[] {
  const sorted = [...items];
  sorted.sort((a, b) => {
    const idxA = order.indexOf(a);
    const idxB = order.indexOf(b);
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    return (counts[b] || 0) - (counts[a] || 0);
  });
  return sorted;
}

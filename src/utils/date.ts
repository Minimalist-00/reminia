export function getSortValueFromDateString(val: string | null | undefined): number {
  if (!val) return 0;
  
  // Try YYYY-MM explicitly first to ensure consistent cross-browser behavior
  const ymMatch = val.match(/^(\d{4})-(\d{2})$/);
  if (ymMatch) {
    return new Date(`${ymMatch[1]}-${ymMatch[2]}-01T00:00:00Z`).getTime();
  }

  const time = new Date(val).getTime();
  if (!isNaN(time)) return time;
  
  // Try to extract a 4-digit year if it's a fuzzy date like "2024年夏"
  const match = val.match(/\d{4}/);
  if (match) {
    return new Date(`${match[0]}-01-01T00:00:00Z`).getTime();
  }
  
  return 0;
}

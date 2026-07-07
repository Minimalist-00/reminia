export function getSortValueFromDateString(val: string | null | undefined): number {
  if (!val) return 0;
  const time = new Date(val).getTime();
  if (!isNaN(time)) return time;
  
  // Try to extract a 4-digit year if it's a fuzzy date like "2024年夏"
  const match = val.match(/\d{4}/);
  if (match) {
    return new Date(`${match[0]}-01-01`).getTime();
  }
  
  return 0;
}

function getSortValueFromDateString(val) {
  if (!val) return 0;
  const time = new Date(val).getTime();
  if (!isNaN(time)) return time;
  
  const match = val.match(/\d{4}/);
  if (match) {
    return new Date(`${match[0]}-01-01`).getTime();
  }
  
  return 0;
}

console.log("2024-07", getSortValueFromDateString("2024-07"));
console.log("2024", getSortValueFromDateString("2024"));

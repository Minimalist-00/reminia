export function getAgeDifferenceString(birthYear: number | null): string {
  if (birthYear === null) return '';
  
  const userBirthDateStr = process.env.NEXT_PUBLIC_USER_BIRTH_DATE || "2002-12-02";
  const userBirthYear = new Date(userBirthDateStr).getFullYear();
  const diff = userBirthYear - birthYear; // e.g. 2003 - 2006 = -3 (3 years younger)

  if (diff > 0) {
    return `${diff}歳年上 (+${diff})`;
  } else if (diff < 0) {
    return `${Math.abs(diff)}歳年下 (${diff})`;
  } else {
    return '同い年 (0)';
  }
}

export function getAgeDifferenceString(birthYear: number | null): string {
  if (birthYear === null) return '';
  
  const userBirthDateStr = process.env.NEXT_PUBLIC_USER_BIRTH_DATE || "2002-12-02";
  const userBirthYear = new Date(userBirthDateStr).getFullYear();
  const diff = userBirthYear - birthYear; // e.g. 2003 - 2006 = -3 (3 years younger)

  if (diff > 0) {
    return `${diff}歳年上`;
  } else if (diff < 0) {
    return `${Math.abs(diff)}歳年下`;
  } else {
    return '同い年';
  }
}

export function getAgeDisplayString(person: { 
  birth_year?: number | null, 
  birth_date?: string | null, 
  birth_month_day?: string | null, 
  age_difference?: number | null 
}): string {
  const userBirthDateStr = process.env.NEXT_PUBLIC_USER_BIRTH_DATE || "2002-12-02";
  const userBirthDate = new Date(userBirthDateStr);
  const today = new Date();
  
  let userAge = today.getFullYear() - userBirthDate.getFullYear();
  const m = today.getMonth() - userBirthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < userBirthDate.getDate())) {
    userAge--;
  }

  let ageDiffText = '';
  let exactDiff: number | null = person.age_difference ?? null;

  if (person.birth_date) {
    const pDate = new Date(person.birth_date);
    let pAge = today.getFullYear() - pDate.getFullYear();
    const pm = today.getMonth() - pDate.getMonth();
    if (pm < 0 || (pm === 0 && today.getDate() < pDate.getDate())) {
      pAge--;
    }
    exactDiff = pAge - userAge;
  } else if (person.birth_year && exactDiff === null) {
    exactDiff = userBirthDate.getFullYear() - person.birth_year;
  }

  if (exactDiff !== null) {
    if (exactDiff > 0) ageDiffText = `${exactDiff}歳年上`;
    else if (exactDiff < 0) ageDiffText = `${Math.abs(exactDiff)}歳年下`;
    else ageDiffText = '同い年';
  }

  let dateText = '';
  if (person.birth_date) {
    const d = new Date(person.birth_date);
    dateText = `${d.getFullYear()}年${d.getMonth()+1}月${d.getDate()}日生`;
  } else if (person.birth_month_day) {
    const parts = person.birth_month_day.split('-');
    if (parts.length === 2) {
      dateText = `${parseInt(parts[0], 10)}月${parseInt(parts[1], 10)}日生`;
    } else {
      dateText = `${person.birth_month_day}生`;
    }
  }

  if (dateText && ageDiffText) {
    return `${dateText} (${ageDiffText})`;
  } else if (dateText) {
    return dateText;
  } else if (ageDiffText) {
    return ageDiffText;
  }
  return '';
}

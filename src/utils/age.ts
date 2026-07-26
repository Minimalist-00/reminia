export function getAgeDifferenceString(birthYear: number | null, userBirthDateStr: string | null, t?: (text: string) => string): string {
  if (birthYear === null || !userBirthDateStr) return '';
  
  const userBirthYear = new Date(userBirthDateStr.replace(/-/g, '/')).getFullYear();
  if (isNaN(userBirthYear)) return '';
  const diff = userBirthYear - birthYear; // e.g. 2003 - 2006 = -3 (3 years younger)

  if (diff > 0) {
    return (t ? t('{diff}歳年上') : '{diff}歳年上').replace('{diff}', diff.toString());
  } else if (diff < 0) {
    return (t ? t('{diff}歳年下') : '{diff}歳年下').replace('{diff}', Math.abs(diff).toString());
  } else {
    return t ? t('同い年') : '同い年';
  }
}

export function getAgeDisplayString(person: { 
  birth_year?: number | null, 
  birth_date?: string | null, 
  birth_month_day?: string | null, 
  age_difference?: number | null,
  age_at_encounter?: number | null
}, userBirthDateStr: string | null, t?: (text: string) => string): string {
  const today = new Date();
  let exactDiff: number | null = person.age_difference ?? null;

  if (userBirthDateStr) {
    const userBirthDate = new Date(userBirthDateStr.replace(/-/g, '/'));
    if (!isNaN(userBirthDate.getTime())) {
      let userAge = today.getFullYear() - userBirthDate.getFullYear();
      const m = today.getMonth() - userBirthDate.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < userBirthDate.getDate())) {
        userAge--;
      }

      if (person.birth_date) {
        const pDate = new Date(person.birth_date.replace(/-/g, '/'));
        let pAge = today.getFullYear() - pDate.getFullYear();
        const pm = today.getMonth() - pDate.getMonth();
        if (pm < 0 || (pm === 0 && today.getDate() < pDate.getDate())) {
          pAge--;
        }
        exactDiff = pAge - userAge;
      } else if (person.birth_year && exactDiff === null) {
        exactDiff = userBirthDate.getFullYear() - person.birth_year;
      }
    }
  }

  let ageDiffText = '';
  if (exactDiff !== null) {
    if (exactDiff > 0) ageDiffText = (t ? t('{diff}歳年上') : '{diff}歳年上').replace('{diff}', exactDiff.toString());
    else if (exactDiff < 0) ageDiffText = (t ? t('{diff}歳年下') : '{diff}歳年下').replace('{diff}', Math.abs(exactDiff).toString());
    else ageDiffText = t ? t('同い年') : '同い年';
  }

  let dateText = '';
  if (person.birth_date) {
    const d = new Date(person.birth_date.replace(/-/g, '/'));
    dateText = (t ? t('{y}年{m}月{d}日生') : '{y}年{m}月{d}日生')
      .replace('{y}', d.getFullYear().toString())
      .replace('{m}', (d.getMonth() + 1).toString())
      .replace('{d}', d.getDate().toString());
  } else if (person.birth_month_day) {
    const parts = person.birth_month_day.split('-');
    if (parts.length === 2) {
      dateText = (t ? t('{m}月{d}日生') : '{m}月{d}日生')
        .replace('{m}', parseInt(parts[0], 10).toString())
        .replace('{d}', parseInt(parts[1], 10).toString());
    } else {
      dateText = (t ? t('{raw}生') : '{raw}生').replace('{raw}', person.birth_month_day);
    }
  }

  if (dateText && ageDiffText) {
    return `${dateText} (${ageDiffText})`;
  } else if (dateText) {
    return dateText;
  } else if (ageDiffText) {
    return ageDiffText;
  } else if (person.age_at_encounter !== null && person.age_at_encounter !== undefined) {
    return (t ? t('{age}歳') : '{age}歳').replace('{age}', person.age_at_encounter.toString());
  }
  return '';
}

const currentYear = 2026;
const userAge = 25;

function parseLocally(ageInfoText) {
  let t = ageInfoText.trim()
    .replace(/[０-９]/g, (s) => String.fromCharCode(s.charCodeAt(0) - 0xFEE0))
    .toLowerCase()
    .replace(/\s+/g, '');

  const noise = /(くらい|ぐらい|ほど|だいたい|約|おそらく|たぶん)/g;
  t = t.replace(noise, '');

  if (/^(同い年|タメ|ため|同じ年|同じ歳|同じ才|おない年|おないどし|同級生|同いどし|±0)$/.test(t)) {
    return { birthDate: null, birthMonthDay: null, ageDifference: 0 };
  }

  let m = t.match(/^(\+|＋)?(\d+)(歳|才|つ|個|コ|こ)?(年上|上|うえ)$/);
  if (!m) m = t.match(/^(\+|＋)(\d+)(歳|才)?$/);
  if (m) {
    return { birthDate: null, birthMonthDay: null, ageDifference: parseInt(m[2], 10) };
  }

  m = t.match(/^(\-|−)?(\d+)(歳|才|つ|個|コ|こ)?(年下|下|した)$/);
  if (!m) m = t.match(/^(\-|−)(\d+)(歳|才)?$/);
  if (m) {
    return { birthDate: null, birthMonthDay: null, ageDifference: -parseInt(m[2], 10) };
  }

  m = t.match(/^(\d+)(歳|才|さい)$/);
  if (!m) m = t.match(/^(\d+)$/);
  if (m) {
    const num = parseInt(m[1], 10);
    if (num > 0 && num < 150) {
      if (userAge !== null) {
        return { birthDate: null, birthMonthDay: null, ageDifference: num - userAge };
      } else {
        return { birthDate: `${currentYear - num}-01-01`, birthMonthDay: null, ageDifference: null };
      }
    }
  }

  const convertEraToYear = (era, yearStr) => {
    let y = parseInt(yearStr === '元' ? '1' : yearStr, 10);
    if (era === '昭和' || era === 's') return 1925 + y;
    if (era === '平成' || era === 'h') return 1988 + y;
    if (era === '令和' || era === 'r') return 2018 + y;
    return y;
  };

  m = t.match(/^(昭和|平成|令和|s|h|r)?(\d{2,4}|元)[年/.-](\d{1,2})[月/.-](\d{1,2})日?(生|生まれ)?$/);
  if (m) {
    const y = m[1] ? convertEraToYear(m[1], m[2]) : parseInt(m[2], 10);
    if (y > 1900 && y <= currentYear) {
      return { 
        birthDate: `${y}-${m[3].padStart(2, '0')}-${m[4].padStart(2, '0')}`, 
        birthMonthDay: `${m[3].padStart(2, '0')}-${m[4].padStart(2, '0')}`, 
        ageDifference: null 
      };
    }
  }

  m = t.match(/^(昭和|平成|令和|s|h|r)?(\d{2,4}|元)[年/.-](\d{1,2})月?(生|生まれ)?$/);
  if (m) {
    const y = m[1] ? convertEraToYear(m[1], m[2]) : parseInt(m[2], 10);
    if (y > 1900 && y <= currentYear) {
      return { 
        birthDate: `${y}-${m[3].padStart(2, '0')}-01`, 
        birthMonthDay: `${m[3].padStart(2, '0')}-01`, 
        ageDifference: null 
      };
    }
  }

  m = t.match(/^(昭和|平成|令和|s|h|r)?(\d{2,4}|元)年(生|生まれ)?$/);
  if (m) {
    const y = m[1] ? convertEraToYear(m[1], m[2]) : parseInt(m[2], 10);
    if (y > 1900 && y <= currentYear) {
      return { 
        birthDate: `${y}-01-01`, 
        birthMonthDay: null, 
        ageDifference: null 
      };
    }
  }

  m = t.match(/^(\d{1,2})[月/.-](\d{1,2})日?(生|生まれ)?$/);
  if (m) {
    const month = parseInt(m[1], 10);
    const day = parseInt(m[2], 10);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return { 
        birthDate: null, 
        birthMonthDay: `${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`, 
        ageDifference: null 
      };
    }
  }

  m = t.match(/^(\d{2})代(前半|半ば|後半)?$/);
  if (m) {
    const decade = parseInt(m[1], 10);
    let estAge = decade + 5;
    if (m[2] === '前半') estAge = decade + 2;
    if (m[2] === '後半') estAge = decade + 8;
    
    if (userAge !== null) {
      return { birthDate: null, birthMonthDay: null, ageDifference: estAge - userAge };
    } else {
      return { birthDate: `${currentYear - estAge}-01-01`, birthMonthDay: null, ageDifference: null };
    }
  }

  return null;
}

const tests = [
  "22歳", "２２才", "22", "約22歳", "だいたい22さい",
  "同い年", "おないどし", "タメ", "同じ歳", "±0",
  "2つ上", "２コ上", "2歳年上", "+2", "+2歳", "+2才", "＋２",
  "2つ下", "2個した", "2歳年下", "-2", "-2歳", "−２",
  "2000年12月5日", "2000/12/05", "2000.12.5", "2000-12-05", "平成12年12月5日生", "H12.12.5", "令和元年5月1日",
  "2000年12月", "H12/12", "1995/10生まれ",
  "2000年", "平成12年生まれ",
  "12月5日", "12/5", "12.05",
  "20代", "30代前半", "40代後半",
  "不明", "わからない", "He is 2 years older"
];

for (const t of tests) {
  console.log(t, "=>", parseLocally(t));
}

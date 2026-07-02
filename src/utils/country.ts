export const getFlagEmoji = (countryCode: string | null | undefined): string => {
  if (!countryCode || countryCode.length !== 2) return '🌍';
  
  // 国コード（2文字）を絵文字フラグに変換
  // 'A'.charCodeAt(0) は 65。Regional Indicator Symbol Letter A のコードポイントは 127462
  // つまり、127462 - 65 = 127397 を各文字の文字コードに足す
  const codePoints = countryCode
    .toUpperCase()
    .split('')
    .map(char => 127397 + char.charCodeAt(0));
    
  return String.fromCodePoint(...codePoints);
};

export const getCountryNameEn = (countryCode: string | null | undefined): string => {
  if (!countryCode) return '';
  try {
    const displayNames = new Intl.DisplayNames(['en'], { type: 'region' });
    return displayNames.of(countryCode) || countryCode;
  } catch (error) {
    return countryCode;
  }
};

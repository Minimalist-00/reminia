import { describe, it, expect } from 'vitest';
import { getAgeDifferenceString, getAgeDisplayString } from './age';

describe('age utils', () => {
  const jaT = (text: string) => text;

  describe('getAgeDifferenceString', () => {
    it('returns Japanese age difference string when t is provided in Japanese mode', () => {
      expect(getAgeDifferenceString(2003, '2006-01-01', jaT)).toBe('3歳年上');
      expect(getAgeDifferenceString(2006, '2003-01-01', jaT)).toBe('3歳年下');
      expect(getAgeDifferenceString(2003, '2003-01-01', jaT)).toBe('同い年');
    });

    it('returns default Japanese string when t is not provided', () => {
      expect(getAgeDifferenceString(2003, '2006-01-01')).toBe('3歳年上');
      expect(getAgeDifferenceString(2006, '2003-01-01')).toBe('3歳年下');
      expect(getAgeDifferenceString(2003, '2003-01-01')).toBe('同い年');
    });
  });

  describe('getAgeDisplayString', () => {
    it('displays age difference correctly in Japanese', () => {
      expect(getAgeDisplayString({ age_difference: 3 }, null, jaT)).toBe('3歳年上');
      expect(getAgeDisplayString({ age_difference: -2 }, null, jaT)).toBe('2歳年下');
      expect(getAgeDisplayString({ age_difference: 0 }, null, jaT)).toBe('同い年');
    });

    it('displays birth date correctly in Japanese', () => {
      expect(getAgeDisplayString({ birth_date: '1995-04-10' }, null, jaT)).toBe('1995年4月10日生');
      expect(getAgeDisplayString({ birth_month_day: '04-10' }, null, jaT)).toBe('4月10日生');
      expect(getAgeDisplayString({ birth_month_day: '4月中旬' }, null, jaT)).toBe('4月中旬生');
    });

    it('displays combined date and age difference correctly in Japanese', () => {
      expect(getAgeDisplayString({ birth_date: '1995-04-10', age_difference: 3 }, null, jaT)).toBe('1995年4月10日生 (3歳年上)');
    });

    it('displays age at encounter correctly in Japanese', () => {
      expect(getAgeDisplayString({ age_at_encounter: 25 }, null, jaT)).toBe('25歳');
    });
  });
});

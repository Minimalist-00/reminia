import { describe, it, expect } from 'vitest';
import { sortItemsByOrderAndCount } from './sortTags';

describe('sortItemsByOrderAndCount', () => {
  it('should sort items according to the order array first, then by count descending', () => {
    const items = ['apple', 'banana', 'cherry', 'date'];
    const order = ['cherry', 'apple'];
    const counts = {
      apple: 5,
      banana: 10,
      cherry: 2,
      date: 1,
    };

    const sorted = sortItemsByOrderAndCount(items, order, counts);
    // orderに存在する項目 ('cherry', 'apple') が優先され、
    // 残りの項目は出現頻度の高い順 ('banana', 'date') になること
    expect(sorted).toEqual(['cherry', 'apple', 'banana', 'date']);
  });

  it('should sort purely by count if order array is empty', () => {
    const items = ['tagC', 'tagA', 'tagB'];
    const order: string[] = [];
    const counts = {
      tagA: 1,
      tagB: 5,
      tagC: 3,
    };

    const sorted = sortItemsByOrderAndCount(items, order, counts);
    expect(sorted).toEqual(['tagB', 'tagC', 'tagA']);
  });

  it('should handle missing counts gracefully', () => {
    const items = ['x', 'y'];
    const order: string[] = [];
    const counts = {
      x: 10,
    };

    const sorted = sortItemsByOrderAndCount(items, order, counts);
    expect(sorted).toEqual(['x', 'y']);
  });
});

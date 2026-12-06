import {describe, expect, it} from 'vitest';
import {mergeAiQuery, splitQuerySort, withQuerySort} from './querySort';

describe('splitQuerySort', () => {
  it('splits a trailing order by clause off the filter', () => {
    expect(splitQuerySort('age(>=30) order by joinedDate desc'))
      .toEqual({filter: 'age(>=30)', sort: {field: 'joinedDate', direction: 'desc'}});
    expect(splitQuerySort('ORDER BY age')).toEqual({filter: '', sort: {field: 'age', direction: 'asc'}});
    // A dangling connector in front of the clause goes with it.
    expect(splitQuerySort('busan && order by age desc').filter).toBe('busan');
  });

  it('leaves text alone when the clause is not at the end or at top level', () => {
    expect(splitQuerySort('note(order by age)').sort).toBeNull();
    expect(splitQuerySort('order by age desc && busan').sort).toBeNull();
    expect(splitQuerySort('age(>=30)')).toEqual({filter: 'age(>=30)', sort: null});
  });

  it('matches the field against the grid keys, case-insensitively', () => {
    expect(splitQuerySort('order by JOINEDDATE desc', ['name', 'joinedDate']).sort?.field).toBe('joinedDate');
    expect(splitQuerySort('pizza order by phone', ['name'])).toEqual({filter: 'pizza order by phone', sort: null});
  });
});

describe('withQuerySort / mergeAiQuery', () => {
  it('replaces, adds or removes the clause', () => {
    expect(withQuerySort('age(>=30) order by age asc', {field: 'name', direction: 'desc'})).toBe('age(>=30) order by name desc');
    expect(withQuerySort('age(>=30)', {field: 'age', direction: 'asc'})).toBe('age(>=30) order by age asc');
    expect(withQuerySort('age(>=30) order by age asc', null)).toBe('age(>=30)');
  });

  it('keeps the current filter when the AI answer only orders', () => {
    expect(mergeAiQuery('city(==Busan) order by age asc', 'order by joinedDate desc')).toBe('city(==Busan) order by joinedDate desc');
    expect(mergeAiQuery('city(==Busan)', 'age(>=30) order by age desc')).toBe('age(>=30) order by age desc');
  });
});

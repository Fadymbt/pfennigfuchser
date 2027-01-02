import { expect, it } from 'vitest';
import { addDays, today } from './days.ts';

it('knows the day in Germany, not on the server', () => {
  // 23:30 in London is already the next year in Berlin.
  expect(today(new Date('2026-12-31T23:30:00Z'))).toBe('2027-01-01');
});

it('adds days across months and the change to summer time', () => {
  expect(addDays('2027-01-25', 14)).toBe('2027-02-08');
  expect(addDays('2027-03-27', 2)).toBe('2027-03-29');
});

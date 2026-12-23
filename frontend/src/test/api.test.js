import { describe, expect, it } from 'vitest';
import { extractApiError, extractFieldErrors, isOverdue } from '../utils/formatters';

describe('formatter utilities', () => {
  it('extracts backend error message and network fallback', () => {
    expect(
      extractApiError({ response: { data: { message: 'Conflict detected' } } }),
    ).toBe('Conflict detected');

    expect(extractApiError({ message: 'Network Error' })).toMatch(/unable to reach the server/i);
    expect(extractApiError({}, 'Fallback error')).toBe('Fallback error');
  });

  it('extracts validation field errors safely', () => {
    expect(
      extractFieldErrors({ response: { data: { messages: { title: 'Title is required' } } } }),
    ).toEqual({ title: 'Title is required' });

    expect(extractFieldErrors({ response: { data: {} } })).toEqual({});
  });

  it('identifies overdue tasks accurately and ignores completed tasks', () => {
    expect(isOverdue('2020-01-01', 'TODO')).toBe(true);
    expect(isOverdue('2020-01-01', 'COMPLETED')).toBe(false);
    expect(isOverdue('2099-01-01', 'TODO')).toBe(false);
    expect(isOverdue(null, 'TODO')).toBe(false);
  });
});

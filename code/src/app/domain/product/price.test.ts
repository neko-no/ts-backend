import { describe, expect, it } from 'vitest';

import { Price } from './price.ts';

describe('Price.parse', () => {
  it.each([100, 10_000])('%i は価格にできる', (value) => {
    expect(Price.parse(value)).toBe(value);
  });

  it.each([
    ['下限未満', 99],
    ['上限超過', 10_001],
    ['小数', 100.5],
  ])('%s（%d）は例外になる', (_, value) => {
    expect(() => Price.parse(value)).toThrow();
  });
});

import { describe, expect, it } from 'vitest';

import { ProductName } from './product-name.ts';

describe('ProductName.parse', () => {
  it.each([1, 100])('%i 文字は商品名にできる', (length) => {
    const value = 'a'.repeat(length);

    expect(ProductName.parse(value)).toBe(value);
  });

  it.each([0, 101])('%i 文字は例外になる', (length) => {
    expect(() => ProductName.parse('a'.repeat(length))).toThrow();
  });
});

describe('ProductName.equals', () => {
  it('同じ文字列なら true、違えば false になる', () => {
    const banana = ProductName.parse('Banana');

    expect(ProductName.equals(banana, ProductName.parse('Banana'))).toBe(true);
    expect(ProductName.equals(banana, ProductName.parse('banana'))).toBe(false);
  });
});

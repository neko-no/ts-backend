import { describe, expect, it } from 'vitest';

import { ProductId } from './product-id.ts';

describe('ProductId.parse', () => {
  it('ULID は商品IDにできる', () => {
    const value = '01KAN6MY2AJFPVGQATAS6CK9XX';

    expect(ProductId.parse(value)).toBe(value);
  });

  it.each(['', 'invalid'])('ULID でない文字列（"%s"）は例外になる', (value) => {
    expect(() => ProductId.parse(value)).toThrow();
  });
});

describe('ProductId.generate', () => {
  it('検証を通る商品IDを、呼ぶたびに新しく作る', () => {
    const a = ProductId.generate();
    const b = ProductId.generate();

    expect(ProductId.parse(a)).toBe(a);
    expect(ProductId.equals(a, b)).toBe(false);
  });
});

describe('ProductId.equals', () => {
  it('同じ値なら true になる', () => {
    const id = ProductId.generate();

    expect(ProductId.equals(id, ProductId.parse(id))).toBe(true);
  });
});

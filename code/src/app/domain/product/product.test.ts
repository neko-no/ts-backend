import { assert, describe, expect, it } from 'vitest';

import { Price } from './price.ts';
import { Product } from './product.ts';
import { ProductId } from './product-id.ts';
import { ProductName } from './product-name.ts';

const validInput = () => ({
  aggregateId: '01ARZ3NDEKTSV4RRFFQ69G5FAV',
  sequenceNumber: 0,
  name: 'Banana',
  price: 1_000,
});

describe('Product.safeParse', () => {
  it('不変条件を満たせば ok になる', () => {
    const input = validInput();

    const result = Product.safeParse(input);

    assert(result.isOk());
    expect(result.value).toStrictEqual(input);
  });

  it.each([
    ['商品IDが ULID でない', { aggregateId: 'invalid' }, 'aggregateId'],
    ['商品IDが26文字でも禁止文字 I を含む', { aggregateId: '01ARZ3NDEKTSV4RRFFQ69G5FAI' }, 'aggregateId'],
    ['sequenceNumber が安全な整数の上限を超える', { sequenceNumber: Number.MAX_SAFE_INTEGER + 1 }, 'sequenceNumber'],
    ['sequenceNumber が負', { sequenceNumber: -1 }, 'sequenceNumber'],
    ['商品名が空', { name: '' }, 'name'],
    ['価格が下限未満', { price: 99 }, 'price'],
    ['価格が上限超過', { price: 10_001 }, 'price'],
  ])('%s なら ProductInvariantViolationError になる', (_, invalid, path) => {
    const result = Product.safeParse({ ...validInput(), ...invalid });

    assert(result.isErr());
    expect(result.error.kind).toBe('ProductInvariantViolationError');
    expect(result.error.error.issues.map((issue) => issue.path)).toStrictEqual([[path]]);
  });
});

describe('Product.parse', () => {
  it('不変条件に違反すると例外になる', () => {
    expect(() => Product.parse({ ...validInput(), name: '' })).toThrow();
  });
});

describe('Product.generate', () => {
  it('渡した関数で商品IDを決め、sequenceNumber が 0 の商品を作る', () => {
    const productId = ProductId.generate();

    const result = Product.generate(
      ProductName.parse('Banana'),
      Price.parse(1_000),
      () => productId,
    );

    assert(result.isOk());
    expect(result.value).toStrictEqual({
      aggregateId: productId,
      sequenceNumber: 0,
      name: 'Banana',
      price: 1_000,
    });
  });

  it('不正な商品IDが作られたら ProductInvariantViolationError になる', () => {
    const result = Product.generate(
      ProductName.parse('Banana'),
      Price.parse(1_000),
      () => 'invalid' as ProductId,
    );

    assert(result.isErr());
    expect(result.error.kind).toBe('ProductInvariantViolationError');
  });
});

describe('Product.register', () => {
  it('sequenceNumber を 1 進めた商品と、ProductRegistered を返す', () => {
    const before = Product.parse(validInput());

    const [product, event] = Product.register(before);

    expect(product).toStrictEqual({ ...before, sequenceNumber: 1 });
    expect(event).toMatchObject({
      eventName: 'ProductRegistered',
      aggregateName: 'Product',
      aggregateId: before.aggregateId,
      sequenceNumber: 1,
    });
    expect(before.sequenceNumber).toBe(0);
  });

  it('payload の商品は、返した商品と同じ内容になる', () => {
    const [product, event] = Product.register(Product.parse(validInput()));

    expect(event.payload).toStrictEqual({ product });
  });
});

import assert from 'node:assert';

import type { Brand } from './brand.ts';

type Price = number & Brand<'Price'>;

const assertPrice = (value: Price): void => {
  assert(Number.isInteger(value), '価格は整数で指定してください');
  assert(value >= 100,'価格は100円以上にしてください');
  assert(value <= 10_000,'価格は10000円以下にしてください');
};

const valueOf = (value: number): Price => {
  const v = value as Price;
  assertPrice(v);
  return v;
};


const Price = {
  valueOf,
} as const;


export { Price }; 
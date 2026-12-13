import assert from 'node:assert';
import { isValid, ulid} from 'ulidx';

import type { Brand } from './brand.ts';


type ProductId = string & Brand<'ProductId'>;

const equals = (a: ProductId, b: ProductId): boolean => a === b;

const assertProductId = (value: ProductId): void => {
  assert(isValid(value), 'ULIDで指定してください');
};


const valueOf = (value: string): ProductId => {
  const v = value as ProductId;
  assertProductId(v);
  return v;
}

const generate = (): ProductId => valueOf(ulid());

const ProductId = {
  equals,
  generate,
  valueOf
} as const;

export {ProductId};
import type { Result } from 'neverthrow';
import * as R from 'remeda';
import { z } from 'zod';

import { createFromZod } from '../../util/result.ts';
import { Aggregate } from '../aggregate.ts';
import { DomainEvent } from '../domain-event.ts';
import { Price } from './price.ts';
import { ProductRegistered } from './product-event.ts';
import { ProductId } from './product-id.ts';
import { ProductInvariantViolationError } from './product-invariant-violation-error.ts';
import { ProductName } from './product-name.ts';

const aggregateName = 'Product';

const schema = Aggregate.makeBrandedSchema(
  ProductId.schema,
  z.object({
    name: ProductName.schema,
    price: Price.schema,
  }),
  aggregateName,
  { id: aggregateName, description: '商品' },
);

type ProductInput = z.input<typeof schema>;
type Product = z.output<typeof schema>;
type ProductZodError = z.ZodError<Product>;

const parse = (value: ProductInput): Product => schema.parse(value);

const safeParse = (
  value: ProductInput,
): Result<Product, ProductInvariantViolationError> =>
  R.pipe(schema.safeParse(value), createFromZod(ProductInvariantViolationError.create));

const generate = (
  name: ProductName,
  price: Price,
  generateProductId: () => ProductId,
): Result<Product, ProductInvariantViolationError> =>
  safeParse({
    aggregateId: generateProductId(),
    sequenceNumber: Aggregate.InitialSequenceNumber,
    name,
    price,
  });

// 永続化はせず、「商品を登録した」という事実を表すイベントを作る。
// 戻り値の集約と payload の商品は、どちらもイベントと同じ sequenceNumber にそろえる
// （書籍掲載時のコードはここが不一致。参照元の Issue #1188 で修正済み）
const register = (aggregate: Product): [Product, ProductRegistered] => {
  const product = parse({
    ...aggregate,
    sequenceNumber: Aggregate.incrementSequenceNumber(aggregate.sequenceNumber),
  });

  const productRegistered = R.pipe(
    product,
    DomainEvent.generate(aggregateName, ProductRegistered.eventName, { product }),
  );

  return [product, productRegistered];
};

const Product = {
  aggregateName,
  schema,
  parse,
  safeParse,
  generate,
  register,
} as const;

export { Product };
export type { ProductZodError };

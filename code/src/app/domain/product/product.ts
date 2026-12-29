import { z } from 'zod';

import { Aggregate } from '../aggregate.ts';
import { Price } from './price.ts';
import { ProductId } from './product-id.ts';

const aggregateName = 'Product';

const schema = Aggregate.makeBrandedSchema(
  ProductId.schema,
  z.object({
    name: z.string(),
    price: Price.schema,
  }),
  aggregateName,
  { id: aggregateName, description: '商品' },
);

type ProductInput = z.input<typeof schema>;
type Product = z.output<typeof schema>;

const parse = (value: ProductInput): Product => schema.parse(value);

const Product = {
  aggregateName,
  schema,
  parse,
} as const;

export { Product };

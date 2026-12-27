import { z } from 'zod';

const name = 'Quantity';

const schema = z.int().min(1).max(10).brand(name).meta({
  example: 2,
  description: '数量',
});

type QuantityInput = z.input<typeof schema>;
type Quantity = z.output<typeof schema>;
type QuantityZodError = z.ZodError<Quantity>;

const parse = (value: QuantityInput): Quantity => schema.parse(value);
const safeParse = (value: QuantityInput): z.ZodSafeParseResult<Quantity> => schema.safeParse(value);

const Quantity = {
  name,
  schema,
  parse,
  safeParse,
} as const;

export { Quantity };
export type { QuantityZodError };

import type { Result } from 'neverthrow';
import * as R from 'remeda';
import { z } from 'zod';

import { QuantityInvariantViolationError } from './quantity-invariant-violation-error.ts';
import { createFromZod } from '../../util/result.ts';

const name = 'Quantity';

const schema = z.int().min(1).max(10).brand(name).meta({
  example: 2,
  description: '数量',
});

type QuantityInput = z.input<typeof schema>;
type Quantity = z.output<typeof schema>;
type QuantityZodError = z.ZodError<Quantity>;

const parse = (value: QuantityInput): Quantity => schema.parse(value);
const safeParse = (value: QuantityInput): Result<Quantity, QuantityInvariantViolationError> => R.pipe(schema.safeParse(value), createFromZod(QuantityInvariantViolationError.create));

const Quantity = {
  name,
  schema,
  parse,
  safeParse,
} as const;

export { Quantity };
export type { QuantityZodError };

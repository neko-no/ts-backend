import { ulid } from 'ulidx';
import { z } from 'zod';

const name = 'OrderId';

const schema = z.ulid().brand(name).meta({
  example: '01KAN6MY2AJFPVGQATAS6CK9XX',
  description: '注文ID (ULID)',
});

type OrderIdInput = z.input<typeof schema>;
type OrderId = z.output<typeof schema>;

const equals = (a: OrderId, b: OrderId): boolean => a === b;

const parse = (value: OrderIdInput): OrderId => schema.parse(value);

const generate = (): OrderId => parse(ulid());

const OrderId = {
  name,
  schema,
  parse,
  equals,
  generate,
} as const;

export { OrderId };

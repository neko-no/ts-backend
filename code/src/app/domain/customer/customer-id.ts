import { ulid } from 'ulidx';
import { z } from 'zod';

const name = 'CustomerId';

const schema = z.ulid().brand(name).meta({
  example: '01KAN6MY2AJFPVGQATAS6CK9XX',
  description: '顧客ID (ULID)',
});

type CustomerIdInput = z.input<typeof schema>;
type CustomerId = z.output<typeof schema>;

const equals = (a: CustomerId, b: CustomerId): boolean => a === b;

const parse = (value: CustomerIdInput): CustomerId => schema.parse(value);

const generate = (): CustomerId => parse(ulid());

const CustomerId = {
  name,
  schema,
  parse,
  equals,
  generate,
} as const;

export { CustomerId };

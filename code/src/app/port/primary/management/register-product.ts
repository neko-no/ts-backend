import type { ResultAsync } from 'neverthrow';

import type { Price } from '../../../domain/product/price.ts';
import type { ProductRegistered } from '../../../domain/product/product-event.ts';
import type { ProductInvariantViolationError } from '../../../domain/product/product-invariant-violation-error.ts';
import type { ProductName } from '../../../domain/product/product-name.ts';
import type { ProductNameDuplicatedError } from '../../../domain/product/product-name-duplicated-error.ts';

type RegisterProduct = (
  name: ProductName,
  price: Price,
) => ResultAsync<
  ProductRegistered,
  ProductNameDuplicatedError | ProductInvariantViolationError
>;

const RegisterProduct = {
  token: 'RegisterProduct',
}as const;

export { RegisterProduct };
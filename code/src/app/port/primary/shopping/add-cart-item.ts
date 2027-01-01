import type { ResultAsync } from 'neverthrow';

import type { CartItemAdded, CartItemUpdated } from '../../../domain/cart/cart-event.ts';
import type { CartInvariantViolationError } from '../../../domain/cart/cart-invariant-violation-error.ts';
import type { Quantity } from '../../../domain/cart/quantity.ts';
import type { QuantityInvariantViolationError } from '../../../domain/cart/quantity-invariant-violation-error.ts';
import type { CustomerId } from '../../../domain/customer/customer-id.ts';
import type { ProductId } from '../../../domain/product/product-id.ts';
import type { ProductNotFoundError } from '../../../domain/product/product-not-found-error.ts';

type AddCartItem = (
  customerId: CustomerId,
  productId: ProductId,
  quantity: Quantity,
) => ResultAsync<
  CartItemAdded | CartItemUpdated, 
  | ProductNotFoundError
  | QuantityInvariantViolationError
  | CartInvariantViolationError
>;

const AddCartItem = {
  token: 'AddCartItem',
} as const;

export { AddCartItem };

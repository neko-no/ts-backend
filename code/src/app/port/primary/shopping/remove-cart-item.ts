import type { ResultAsync } from 'neverthrow';

import type { CartItemRemoved } from '../../../domain/cart/cart-event.ts';
import type { CartItemNotFoundError } from '../../../domain/cart/cart-item-not-found-error.ts';
import type { CartNotFoundError } from '../../../domain/cart/cart-not-found-error.ts';
import type { CustomerId } from '../../../domain/customer/customer-id.ts';
import type { ProductId } from '../../../domain/product/product-id.ts';


type RemoveCartItem = (
  customerId: CustomerId,
  productId: ProductId,
) => ResultAsync<CartItemRemoved, CartNotFoundError | CartItemNotFoundError>;

const RemoveCartItem = {
  token: 'RemoveCartItem',
} as const;

export { RemoveCartItem };

import type { ResultAsync } from 'neverthrow';

import type { CartCleared } from '../../../domain/cart/cart-event.ts';
import type { CartNotFoundError } from '../../../domain/cart/cart-not-found-error.ts';
import type { CustomerId } from '../../../domain/customer/customer-id.ts';

type ClearCart = (
  customerId: CustomerId,
) => ResultAsync<CartCleared, CartNotFoundError>;

const ClearCart = {
  token: 'ClearCart',
} as const;

export { ClearCart };

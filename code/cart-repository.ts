import type { ResultAsync } from 'neverthrow';

import type { Cart } from './cart.ts';
import type { CartNotFoundError } from './cart-not-found-error.ts';
import type { CustomerId } from './customer-id.ts';

interface CartRepository {
  findById: (aggregateId: CustomerId) => ResultAsync<Cart, CartNotFoundError>;
  store: (cart: Cart) => ResultAsync<void, never>;
  deleteById: (aggregateId: CustomerId) => ResultAsync<void, never>;
};

interface FindCartById { (aggregateId: CustomerId): ResultAsync<Cart, CartNotFoundError>; }

interface StoreCart { (cart: Cart): ResultAsync<void, never>; }

interface DeleteCartById { (aggregateId: CustomerId): ResultAsync<void, never>; }

 export type { CartRepository, FindCartById, StoreCart, DeleteCartById };
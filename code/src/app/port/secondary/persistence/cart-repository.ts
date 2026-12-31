import type { Cart } from '../../../domain/cart/cart.ts';
import type { CartNotFoundError } from '../../../domain/cart/cart-not-found-error.ts';
import type { DeleteById, FindById, Store } from './repository.ts';

// (aggregateId: CustomerId): ResultAsync<Cart, CartNotFoundError>;
type FindCartById = FindById<Cart, CartNotFoundError>;

const FindCartById = {
  token: 'FindCartById'
} as const;

type StoreCart = Store<Cart>;

type DeleteCartById = DeleteById<Cart>

export { FindCartById }
export type {  StoreCart, DeleteCartById };
import type { Cart } from '../../../domain/cart/cart.ts';
import type { CartNotFoundError } from '../../../domain/cart/cart-not-found-error.ts';
import type { DeleteById, FindById, Store } from './repository.ts';

type FindCartById = FindById<Cart, CartNotFoundError>;

type StoreCart = Store<Cart>;

type DeleteCartById = DeleteById<Cart>

 export type { FindCartById, StoreCart, DeleteCartById };
import type { Cart } from '../../../domain/cart/cart.ts';
import type { CartEvent } from '../../../domain/cart/cart-event.ts';
import type { StoreEvent } from './store-event.ts';

// (event: DE, aggregate: Cart): ResultAsync<void, never>;
type StoreCartEvent<DE extends CartEvent = CartEvent> = StoreEvent<Cart, DE>;

const StoreCartEvent = {
  token: 'StoreCartEvent'
}as const;

export { StoreCartEvent };

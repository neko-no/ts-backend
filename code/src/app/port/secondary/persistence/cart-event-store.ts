import type { Cart } from '../../../domain/cart/cart.ts';
import type { CartEvent } from '../../../domain/cart/cart-event.ts';
import type { StoreEvent } from './store-event.ts';

// 8.5 イベントストアの設計: StoreCartEvent
type StoreCartEvent<DE extends CartEvent = CartEvent> = StoreEvent<Cart, DE>;

const StoreCartEvent = {
  token: 'StoreCartEvent'
}as const;

export { StoreCartEvent };

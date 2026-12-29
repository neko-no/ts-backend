import type { Cart } from './cart.ts';
import type { CartClearReason } from './cart-clear-reason.ts';
import type { CartItem } from './cart-item.ts';
import type { CustomerId } from '../customer/customer-id.ts';
import type { DomainEvent } from '../domain-event.ts';
import type { ProductId } from '../product/product-id.ts';


const CartItemAdded = {
  eventName: 'CartItemAdded' as const,
} as const;


type CartItemAdded = DomainEvent<
  CustomerId,
  typeof Cart.aggregateName,
  typeof CartItemAdded.eventName,
  { cartItem: CartItem}
>

const CartItemUpdated = {
  eventName: 'CartItemUpdated' as const,
} as const;

type CartItemUpdated = DomainEvent<
  CustomerId,
  typeof Cart.aggregateName,
  typeof CartItemUpdated.eventName,
  { cartItem: CartItem}
>

const CartItemRemoved = {
  eventName: 'CartItemRemoved' as const,
} as const;

type CartItemRemoved = DomainEvent<
  CustomerId,
  typeof Cart.aggregateName,
  typeof CartItemRemoved.eventName,
  { productId: ProductId}
>

const CartCleared = {
  eventName: 'CartCleared' as const,
} as const;


type CartCleared = DomainEvent<
 CustomerId,
 typeof Cart.aggregateName,
 typeof CartCleared.eventName,
 { reason: CartClearReason}
>

type CartEvent = CartItemAdded | CartItemUpdated | CartItemRemoved | CartCleared;

export { CartItemAdded, CartItemUpdated, CartItemRemoved, CartCleared };
export type { CartEvent };
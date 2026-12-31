import { Cart } from '../domain/cart/cart.ts';
import type { CartItemRemoved } from '../domain/cart/cart-event.ts';
import type { RemoveCartItem } from '../port/primary/shopping/remove-cart-item.ts';
import { StoreCartEvent } from '../port/secondary/persistence/cart-event-store.ts';
import { FindCartById } from '../port/secondary/persistence/cart-repository.ts';

const create = 
  (
    findCartById: FindCartById,
    storeCartEvent: StoreCartEvent<CartItemRemoved>,
  ): RemoveCartItem =>
    (customerId, productId) => 
      findCartById(customerId)
        .andThen(Cart.removeCartItem(productId))
         .andThrough(([cart, cartEvent]) => storeCartEvent(cartEvent, cart))
          .map(([, cartEvent]) => cartEvent);


create.inject = [FindCartById.token, StoreCartEvent.token] as const;

const RemoveCartItemUseCase = {
  create,
} as const;

export { RemoveCartItemUseCase };

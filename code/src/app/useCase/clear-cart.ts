import { Cart } from '../domain/cart/cart.ts';
import type { CartCleared } from '../domain/cart/cart-event.ts';
import type { ClearCart } from '../port/primary/shopping/clear-cart.ts';
import { StoreCartEvent } from '../port/secondary/persistence/cart-event-store.ts';
import { FindCartById } from '../port/secondary/persistence/cart-repository.ts';

const create = (
  findCartById: FindCartById,
  storeCartEvent: StoreCartEvent<CartCleared>,
): ClearCart => 
  (customerId) =>
    findCartById(customerId)
      .map(Cart.clear('OnManual'))
        .andThrough(([cart, cartEvent]) => storeCartEvent(cartEvent, cart))
          .map(([,cartEvent]) => cartEvent);

create.inject = [FindCartById.token, StoreCartEvent.token] as const;

const ClearCartUseCase = {
  create,
} as const;


export { ClearCartUseCase };
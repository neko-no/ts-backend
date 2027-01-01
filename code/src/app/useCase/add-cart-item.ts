import type { ResultAsync } from 'neverthrow';
import { okAsync } from 'neverthrow';

import { Cart } from '../domain/cart/cart.ts';
import type { CartItemAdded, CartItemUpdated } from '../domain/cart/cart-event.ts';
import { CartItem } from '../domain/cart/cart-item.ts';
import type { Quantity } from '../domain/cart/quantity.ts';
import type { CustomerId } from '../domain/customer/customer-id.ts';
import type { Product } from '../domain/product/product.ts';
import type { AddCartItem } from '../port/primary/shopping/add-cart-item.ts';
import { StoreCartEvent } from '../port/secondary/persistence/cart-event-store.ts';
import { FindCartById } from '../port/secondary/persistence/cart-repository.ts';
import { FindProductById } from '../port/secondary/persistence/product-repository.ts';

const toCartItem =
  (quantity: Quantity) =>
  (product: Product): CartItem =>
    CartItem.parse({
      productId: product.aggregateId,
      quantity,
      price: product.price,
    });


const getCart = (
  customerId: CustomerId,
  findCartById: FindCartById,
): ResultAsync<Cart, never> => 
  findCartById(customerId)
  .orElse(() => okAsync(Cart.init(customerId)));

const create = (
  findProductById: FindProductById,
  findCartById: FindCartById,
  storeCartEvent: StoreCartEvent<CartItemAdded | CartItemUpdated>,
): AddCartItem =>
  (customerId, productId, quantity) =>
    findProductById(productId)
      .map(toCartItem(quantity))
        .andThen((cartItem) => 
          getCart(customerId, findCartById).andThen(Cart.addCartItem(cartItem))
        )
        .andThrough(([cart, cartEvent]) => storeCartEvent(cartEvent, cart))
        .map(([,cartEvent]) => cartEvent);

create.inject = [
  FindProductById.token,
  FindCartById.token,
  StoreCartEvent.token,
] as const;


const AddCartItemUseCase = {
  create,
} as const;

export { AddCartItemUseCase };

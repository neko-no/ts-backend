import assert from 'node:assert';

import { err, ok, type Result } from 'neverthrow';
import * as R from 'remeda';

import { Aggregate } from './aggregate.ts';
import type { Brand } from './brand.ts';
import type { CartClearReason } from './cart-clear-reason.ts';
import { CartCleared, CartItemAdded, CartItemRemoved, CartItemUpdated } from './cart-event.ts';
import { CartItem } from './cart-item.ts';
import { CartItemNotFoundError } from './cart-item-not-found-error.ts';
import type { CustomerId } from './customer-id.ts';
import { DomainEvent } from './domain-event.ts';
import { ProductId } from './product-id.ts';


const aggregateName = 'Cart';

interface CartNotBranded extends Aggregate<CustomerId> {
  readonly cartItems: ReadonlyArray<CartItem>;
};

type Cart = CartNotBranded & Brand<typeof aggregateName>;


// エンティティの生成
const ItemsLimit = 10;
const TotalQuantityLimit = 30;
const TotalPriceLimit = 100_000;


const countItems = (cart: Cart): number => {
  const { cartItems } = cart;
  return cartItems.length;
};

const withinItemsLimit = (cart: Cart): boolean => countItems(cart) <= ItemsLimit;

const calculateTotalQuantity = (cart: Cart): number => {
  const { cartItems } = cart;
  return cartItems.reduce((acc, item) => acc + item.quantity, 0);
};

const withinTotalQuantityLimit = (cart: Cart): boolean => calculateTotalQuantity(cart) <= TotalQuantityLimit;

const calculateTotalPrice = (cart: Cart): number => {
  const { cartItems } = cart;
  return cartItems.reduce((acc, item) => acc + CartItem.calculateTotal(item), 0); 
};

const withinTotalPriceLimit = (cart: Cart): boolean => calculateTotalPrice(cart) <= TotalPriceLimit;

const assertCart = (cart: Cart): void => {
  assert(withinItemsLimit(cart), `カート項目数が${ItemsLimit.toString()}を上回っています`);
  assert(withinTotalQuantityLimit(cart), `総数が${TotalQuantityLimit.toString()}を上回っています`);
  assert(withinTotalPriceLimit(cart), `総額が${TotalPriceLimit.toString()}を上回っています`);
};

const create = (
  aggregateId: CustomerId,
  sequenceNumber: number,
  cartItems: ReadonlyArray<CartItem>,
): Cart => {
  const notBranded: CartNotBranded = {
    aggregateId,
    sequenceNumber,
    cartItems,
  };
  const cart = notBranded as Cart;
  assertCart(cart);
  return cart;
}

const init = (aggregateId: CustomerId): Cart => create(aggregateId, Aggregate.InitialSequenceNumber, []);


// 振る舞いの実装
const addCartItem = 
  (targetCartItem: CartItem) => 
  (cart: Cart): [Cart, CartItemAdded | CartItemUpdated] => {
    const { aggregateId, sequenceNumber, cartItems} = cart;

    const updateTargetIndex = R.findIndex(cartItems, (cartItem) => ProductId.equals(cartItem.productId, targetCartItem.productId));

    if(updateTargetIndex === -1) {
      const aggregate = create(
        aggregateId, 
        Aggregate.incrementSequenceNumber(sequenceNumber),
        [...cartItems, targetCartItem]);
      
      const event = R.pipe(
        aggregate,
        DomainEvent.generate(aggregateName, CartItemAdded.eventName, {cartItem: targetCartItem})
      );

      return [aggregate, event];
    }

    const updated = cartItems.map((cartItem, index) => 
      updateTargetIndex === index ?
        R.pipe(
            cartItem,
            CartItem.add(targetCartItem.quantity, targetCartItem.price),
        ) 
        : cartItem
    );

    const aggregate = create(
      aggregateId,
      Aggregate.incrementSequenceNumber(sequenceNumber),
      updated,
    );

    const event = R.pipe(
      aggregate,
      DomainEvent.generate(aggregateName, CartItemUpdated.eventName, { cartItem: aggregate.cartItems[updateTargetIndex]!,})
    )

    return [aggregate, event];
  }

const removeCartItem = 
  (productId: ProductId) => 
  (cart: Cart): Result<[Cart, CartItemRemoved], CartItemNotFoundError> => {
    const { aggregateId, sequenceNumber, cartItems} = cart;

    const removedCartItems = cartItems.filter(
      (cartItem) => !ProductId.equals(cartItem.productId, productId),
    )

    if (cartItems.length === removedCartItems.length) {
      return  err(CartItemNotFoundError.create(aggregateId, productId));
    }

    const aggregate = create(
      aggregateId,
      Aggregate.incrementSequenceNumber(sequenceNumber),
      removedCartItems,
    );

    const event = R.pipe(
      aggregate,
      DomainEvent.generate(aggregateName, CartItemRemoved.eventName, { productId })
    );

    return ok([aggregate, event]);
  }


const clear = 
  (reason: CartClearReason) =>
  (cart: Cart): [Cart, CartCleared] => {
    const { aggregateId, sequenceNumber } = cart;
    const aggregate = create(
      aggregateId,
      Aggregate.incrementSequenceNumber(sequenceNumber),
      [],
    );

    const event = R.pipe(
      aggregate,
      DomainEvent.generate(aggregateName, CartCleared.eventName, { reason })
    )

    return [aggregate, event];
  }

const Cart = {
  aggregateName,
  addCartItem,
  clear,
  create,
  init,
  removeCartItem,
} as const;

export { Cart };

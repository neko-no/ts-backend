import assert from 'node:assert';

import { err, ok, type Result } from 'neverthrow';
import * as R from 'remeda';

import type { Aggregate } from './aggregate.ts';
import type { Brand } from './brand.ts';
import { CartItem } from './cart-item.ts';
import { CartItemNotFoundError } from './cart-item-not-found-error.ts';
import type { CustomerId } from './customer-id.ts';
import { ProductId } from './product-id.ts';

interface CartNotBranded extends Aggregate<CustomerId> {
  readonly cartItems: ReadonlyArray<CartItem>;
};

type Cart = CartNotBranded & Brand<'Cart'>;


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
  cartItems: ReadonlyArray<CartItem>,
): Cart => {
  const notBranded: CartNotBranded = {
    aggregateId,
    cartItems,
  };
  const cart = notBranded as Cart;
  assertCart(cart);
  return cart;
}

const init = (aggregateId: CustomerId): Cart => create(aggregateId, []);


// 振る舞いの実装
const addCartItem = 
  (targetCartItem: CartItem) => 
  (cart: Cart): Cart => {
    const { aggregateId, cartItems} = cart;

    const updateTargetIndex = R.findIndex(cartItems, (cartItem) => ProductId.equals(cartItem.productId, targetCartItem.productId));

    if(updateTargetIndex === -1) {
      return create(aggregateId, [...cartItems, targetCartItem]);
    }

    const updated = cartItems.map((cartItem, index) => 
      updateTargetIndex === index ?
        R.pipe(
            cartItem,
            CartItem.add(targetCartItem.quantity, targetCartItem.price),
        ) 
        : cartItem
    );

    return create(aggregateId, updated)
  }

const removeCartItem = 
  (productId: ProductId) => 
  (cart: Cart): Result<Cart, CartItemNotFoundError> => {
    const { aggregateId, cartItems} = cart;

    const removedCartItems = cartItems.filter(
      (cartItem) => !ProductId.equals(cartItem.productId, productId),
    )

    return cartItems.length === removedCartItems.length 
      ? err(CartItemNotFoundError.create(aggregateId, productId))
      : ok(create(aggregateId, removedCartItems));
  }


const clear = (cart: Cart): Cart => {
  const { aggregateId } = cart;
  return create(aggregateId, []);
}

const Cart = {
  addCartItem,
  clear,
  create,
  init,
  removeCartItem,
} as const;

export { Cart };

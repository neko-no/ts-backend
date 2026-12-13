import assert from 'node:assert';

import { err, ok, type Result } from 'neverthrow';
import * as R from 'remeda';

import type { Aggregate } from './aggregate.ts';
import type { Brand } from './brand.ts';
import { CartItem } from './cart-item.ts';
import type { CustomerId } from './customer-id.ts';
import { ProductId } from './product-id.ts';

interface CartNotBranded extends Aggregate<CustomerId> {
  readonly cartItems: ReadonlyArray<CartItem>;
};

type Cart = CartNotBranded & Brand<'Cart'>;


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
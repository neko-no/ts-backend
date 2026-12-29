import assert from 'node:assert';

import * as R from 'remeda';

import { Cart } from '../cart/cart.ts';
import type { CartCleared } from '../cart/cart-event.ts';
import { CartItem } from '../cart/cart-item.ts';
import { Order } from './order.ts';
import type { OrderRequested } from './order-event.ts';
import { OrderId } from './order-id.ts';
import type { Product } from '../product/product.ts';
import { ProductId } from '../product/product-id.ts';


const assertExistsProduct = (
  cart: Cart,
  products: ReadonlyArray<Product>,
): void => {
  cart.cartItems.forEach((item) => {
    const maybeProduct = products.find((product) => ProductId.equals(product.aggregateId, item.productId));
    assert(maybeProduct !== undefined, '価格を適用する商品が見つかりません');
  });
};


const applyPrice = (
  cart: Cart,
  products: ReadonlyArray<Product>,
): ReadonlyArray<CartItem> => {
  const { cartItems} = cart;

  return cartItems.reduce<Array<CartItem>>((acc, item) => {
    const maybeProduct = products.find((product) => ProductId.equals(product.aggregateId, item.productId));
    
    if(maybeProduct) {
      acc.push(CartItem.parse({
        productId: item.productId,
        quantity: item.quantity,
        price: maybeProduct.price,
      }));
    }

    return acc;
  }, [])
}


const requestOrder = (
  cart: Cart,
  products: ReadonlyArray<Product>,
  generateOrderId = OrderId.generate,
): [Order, OrderRequested, Cart, CartCleared] => {
  assertExistsProduct(cart, products);

  const items = applyPrice(cart, products);

  const [order, orderRequested] = R.pipe(
    Order.generate(cart.aggregateId, items, generateOrderId),
    Order.request,
  );

  const [newCart, cartClearedOnOrder] = R.pipe(cart, Cart.clear('OnOrder'));

  return [order, orderRequested, newCart, cartClearedOnOrder];
}

export { requestOrder };

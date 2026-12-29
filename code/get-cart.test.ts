import { errAsync, okAsync } from 'neverthrow';
import { describe, expect, it } from 'vitest';

import { Cart } from './cart.ts';
import { CartItem } from './cart-item.ts';
import { CartNotFoundError } from './cart-not-found-error.ts';
import { CustomerId } from './customer-id.ts';
import { GetCart } from './get-cart.ts';
import { Price } from './price.ts';
import { ProductId } from './product-id.ts';
import { Quantity } from './quantity.ts';

describe('GetCart', () => {
  it('カートが存在する場合は、そのカートを取得できる', async () => {
    const customerId = CustomerId.generate();
    const cartItems = [
      CartItem.parse({
        productId: ProductId.generate(),
        quantity: Quantity.parse(1),
        price: Price.parse(1_000),
      }),
    ];

    const cart = Cart.parse({ aggregateId: customerId, sequenceNumber: 1, cartItems });
    // 指定されたIDのときだけ返すことで、IDが渡っていることも確かめる
    const findCartById = (id: CustomerId) =>
      id === customerId ? okAsync(cart) : errAsync(CartNotFoundError.create(id));
    const getCart = GetCart.create(findCartById);

    const result = await getCart(customerId);
    expect(result).toStrictEqual(cart);
  });

  it('カートが存在しない場合は、空のカートを返す', async () => {
    const customerId = CustomerId.generate();
    const findCartById = () => errAsync(CartNotFoundError.create(customerId));
    const getCart = GetCart.create(findCartById);
    const result = await getCart(customerId);
    expect(result).toStrictEqual({
      aggregateId: customerId,
      sequenceNumber: 0,
      cartItems: [],
    });
  })
})
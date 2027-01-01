import { errAsync, okAsync } from 'neverthrow';
import { describe, expect, it } from 'vitest';

import { Cart } from '../domain/cart/cart.ts';
import { CartItem } from '../domain/cart/cart-item.ts';
import { CartNotFoundError } from '../domain/cart/cart-not-found-error.ts';
import { CustomerId } from '../domain/customer/customer-id.ts';
import { GetCartUseCase } from './get-cart.ts';
import { Price } from '../domain/product/price.ts';
import { ProductId } from '../domain/product/product-id.ts';
import { Quantity } from '../domain/cart/quantity.ts';

describe('GetCartUseCase', () => {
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
    const getCart = GetCartUseCase.create(findCartById);

    const result = await getCart(customerId);
    expect(result).toStrictEqual(cart);
  });

  it('カートが存在しない場合は、空のカートを返す', async () => {
    const customerId = CustomerId.generate();
    const findCartById = () => errAsync(CartNotFoundError.create(customerId));
    const getCart = GetCartUseCase.create(findCartById);
    const result = await getCart(customerId);
    expect(result).toStrictEqual({
      aggregateId: customerId,
      sequenceNumber: 0,
      cartItems: [],
    });
  })
})
import { errAsync, okAsync } from 'neverthrow';
import { describe, expect, it, vi } from 'vitest';

import { Cart } from '../domain/cart/cart.ts';
import type { CartCleared } from '../domain/cart/cart-event.ts';
import { CartItem } from '../domain/cart/cart-item.ts';
import { CartNotFoundError } from '../domain/cart/cart-not-found-error.ts';
import { Quantity } from '../domain/cart/quantity.ts';
import { CustomerId } from '../domain/customer/customer-id.ts';
import { Price } from '../domain/product/price.ts';
import { ProductId } from '../domain/product/product-id.ts';
import type { StoreCartEvent } from '../port/secondary/persistence/cart-event-store.ts';
import { ClearCartUseCase } from './clear-cart.ts';

describe('ClearCartUseCase', () => {
  it('カートが存在する場合は、空にしたカートとイベントを保存し、CartCleared を返す', async () => {
    const customerId = CustomerId.generate();
    const cart = Cart.parse({
      aggregateId: customerId,
      sequenceNumber: 1,
      cartItems: [
        CartItem.parse({
          productId: ProductId.generate(),
          quantity: Quantity.parse(1),
          price: Price.parse(1_000),
        }),
      ],
    });
    // 指定されたIDのときだけ返すことで、IDが渡っていることも確かめる
    const findCartById = (id: CustomerId) =>
      id === customerId ? okAsync(cart) : errAsync(CartNotFoundError.create(id));
    const storeCartEvent = vi.fn<StoreCartEvent<CartCleared>>(() => okAsync());
    const clearCart = ClearCartUseCase.create(findCartById, storeCartEvent);

    const result = await clearCart(customerId);

    const event = result._unsafeUnwrap();
    expect(event).toMatchObject({
      eventName: 'CartCleared',
      aggregateId: customerId,
      sequenceNumber: 2,
      payload: { reason: 'OnManual' },
    });
    // 返したイベントと同じものを、空にしたカートと一緒に保存している
    expect(storeCartEvent).toHaveBeenCalledTimes(1);
    expect(storeCartEvent).toHaveBeenCalledWith(event, {
      aggregateId: customerId,
      sequenceNumber: 2,
      cartItems: [],
    });
  });

  it('カートが存在しない場合は、保存せずに CartNotFoundError を返す', async () => {
    const customerId = CustomerId.generate();
    const findCartById = (id: CustomerId) => errAsync(CartNotFoundError.create(id));
    const storeCartEvent = vi.fn<StoreCartEvent<CartCleared>>(() => okAsync());
    const clearCart = ClearCartUseCase.create(findCartById, storeCartEvent);

    const result = await clearCart(customerId);

    expect(result._unsafeUnwrapErr()).toStrictEqual(CartNotFoundError.create(customerId));
    expect(storeCartEvent).not.toHaveBeenCalled();
  });
});

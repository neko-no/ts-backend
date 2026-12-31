import { errAsync, okAsync } from 'neverthrow';
import { describe, expect, it, vi } from 'vitest';

import { Cart } from '../domain/cart/cart.ts';
import type { CartItemRemoved } from '../domain/cart/cart-event.ts';
import { CartItem } from '../domain/cart/cart-item.ts';
import { CartItemNotFoundError } from '../domain/cart/cart-item-not-found-error.ts';
import { CartNotFoundError } from '../domain/cart/cart-not-found-error.ts';
import { Quantity } from '../domain/cart/quantity.ts';
import { CustomerId } from '../domain/customer/customer-id.ts';
import { Price } from '../domain/product/price.ts';
import { ProductId } from '../domain/product/product-id.ts';
import type { StoreCartEvent } from '../port/secondary/persistence/cart-event-store.ts';
import { RemoveCartItemUseCase } from './remove-cart-item.ts';

const createItem = () =>
  CartItem.parse({
    productId: ProductId.generate(),
    quantity: Quantity.parse(1),
    price: Price.parse(1_000),
  });

describe('RemoveCartItemUseCase', () => {
  it('カート項目が存在する場合は、取り除いたカートとイベントを保存し、CartItemRemoved を返す', async () => {
    const customerId = CustomerId.generate();
    // 2つ入れておき、指定した項目だけが取り除かれることを確かめる
    const target = createItem();
    const other = createItem();
    const cart = Cart.parse({
      aggregateId: customerId,
      sequenceNumber: 2,
      cartItems: [target, other],
    });
    // 指定されたIDのときだけ返すことで、IDが渡っていることも確かめる
    const findCartById = (id: CustomerId) =>
      id === customerId ? okAsync(cart) : errAsync(CartNotFoundError.create(id));
    const storeCartEvent = vi.fn<StoreCartEvent<CartItemRemoved>>(() => okAsync());
    const removeCartItem = RemoveCartItemUseCase.create(findCartById, storeCartEvent);

    const result = await removeCartItem(customerId, target.productId);

    const event = result._unsafeUnwrap();
    expect(event).toMatchObject({
      eventName: 'CartItemRemoved',
      aggregateId: customerId,
      sequenceNumber: 3,
      payload: { productId: target.productId },
    });
    // 返したイベントと同じものを、項目を取り除いたカートと一緒に保存している
    expect(storeCartEvent).toHaveBeenCalledTimes(1);
    expect(storeCartEvent).toHaveBeenCalledWith(event, {
      aggregateId: customerId,
      sequenceNumber: 3,
      cartItems: [other],
    });
  });

  it('カートが存在しない場合は、保存せずに CartNotFoundError を返す', async () => {
    const customerId = CustomerId.generate();
    const findCartById = (id: CustomerId) => errAsync(CartNotFoundError.create(id));
    const storeCartEvent = vi.fn<StoreCartEvent<CartItemRemoved>>(() => okAsync());
    const removeCartItem = RemoveCartItemUseCase.create(findCartById, storeCartEvent);

    const result = await removeCartItem(customerId, ProductId.generate());

    expect(result._unsafeUnwrapErr()).toStrictEqual(CartNotFoundError.create(customerId));
    expect(storeCartEvent).not.toHaveBeenCalled();
  });

  it('カート項目が存在しない場合は、保存せずに CartItemNotFoundError を返す', async () => {
    const customerId = CustomerId.generate();
    const missingProductId = ProductId.generate();
    const cart = Cart.parse({
      aggregateId: customerId,
      sequenceNumber: 1,
      cartItems: [createItem()],
    });
    const storeCartEvent = vi.fn<StoreCartEvent<CartItemRemoved>>(() => okAsync());
    const removeCartItem = RemoveCartItemUseCase.create(() => okAsync(cart), storeCartEvent);

    const result = await removeCartItem(customerId, missingProductId);

    expect(result._unsafeUnwrapErr()).toStrictEqual(
      CartItemNotFoundError.create(customerId, missingProductId),
    );
    expect(storeCartEvent).not.toHaveBeenCalled();
  });
});

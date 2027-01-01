import { errAsync, okAsync } from 'neverthrow';
import { describe, expect, it, vi } from 'vitest';

import { Cart } from '../domain/cart/cart.ts';
import type { CartItemAdded, CartItemUpdated } from '../domain/cart/cart-event.ts';
import { CartInvariantViolationError } from '../domain/cart/cart-invariant-violation-error.ts';
import { CartItem } from '../domain/cart/cart-item.ts';
import { CartNotFoundError } from '../domain/cart/cart-not-found-error.ts';
import { Quantity } from '../domain/cart/quantity.ts';
import { QuantityInvariantViolationError } from '../domain/cart/quantity-invariant-violation-error.ts';
import { CustomerId } from '../domain/customer/customer-id.ts';
import { Price } from '../domain/product/price.ts';
import { Product } from '../domain/product/product.ts';
import { ProductId } from '../domain/product/product-id.ts';
import { ProductName } from '../domain/product/product-name.ts';
import { ProductNotFoundError } from '../domain/product/product-not-found-error.ts';
import type { StoreCartEvent } from '../port/secondary/persistence/cart-event-store.ts';
import { AddCartItemUseCase } from './add-cart-item.ts';

const customerId = CustomerId.generate();

const product = Product.parse({
  aggregateId: ProductId.generate(),
  sequenceNumber: 1,
  name: ProductName.parse('Banana'),
  price: Price.parse(1_000),
});

const createItem = (productId: ProductId, quantity: number) =>
  CartItem.parse({ productId, quantity: Quantity.parse(quantity), price: product.price });

const createCart = (cartItems: CartItem[]) =>
  Cart.parse({ aggregateId: customerId, sequenceNumber: 1, cartItems });

// cart を渡さなければ「カートが存在しない」状態になる。
// 指定されたIDのときだけ返すことで、IDが渡っていることも確かめる
const setup = (cart?: Cart) => {
  const storeCartEvent = vi.fn<StoreCartEvent<CartItemAdded | CartItemUpdated>>(() => okAsync());
  const addCartItem = AddCartItemUseCase.create(
    (id) => (id === product.aggregateId ? okAsync(product) : errAsync(ProductNotFoundError.create(id))),
    (id) => (cart && id === customerId ? okAsync(cart) : errAsync(CartNotFoundError.create(id))),
    storeCartEvent,
  );
  return { addCartItem, storeCartEvent };
};

describe('AddCartItemUseCase', () => {
  it('カートにない商品の場合は、項目を追加したカートとイベントを保存し、CartItemAdded を返す', async () => {
    const other = createItem(ProductId.generate(), 1);
    const { addCartItem, storeCartEvent } = setup(createCart([other]));

    const result = await addCartItem(customerId, product.aggregateId, Quantity.parse(2));

    // 価格は、探した商品のものになる
    const added = { productId: product.aggregateId, quantity: 2, price: 1_000 };
    const event = result._unsafeUnwrap();
    expect(event).toMatchObject({
      eventName: 'CartItemAdded',
      aggregateId: customerId,
      sequenceNumber: 2,
      payload: { cartItem: added },
    });
    // 返したイベントと同じものを、項目を追加したカートと一緒に保存している
    expect(storeCartEvent).toHaveBeenCalledTimes(1);
    expect(storeCartEvent).toHaveBeenCalledWith(event, {
      aggregateId: customerId,
      sequenceNumber: 2,
      cartItems: [other, added],
    });
  });

  it('カートにある商品の場合は、数量を加算したカートとイベントを保存し、CartItemUpdated を返す', async () => {
    const { addCartItem, storeCartEvent } = setup(createCart([createItem(product.aggregateId, 1)]));

    const result = await addCartItem(customerId, product.aggregateId, Quantity.parse(2));

    const updated = { productId: product.aggregateId, quantity: 3, price: 1_000 };
    const event = result._unsafeUnwrap();
    expect(event).toMatchObject({
      eventName: 'CartItemUpdated',
      aggregateId: customerId,
      sequenceNumber: 2,
      payload: { cartItem: updated },
    });
    expect(storeCartEvent).toHaveBeenCalledTimes(1);
    expect(storeCartEvent).toHaveBeenCalledWith(event, {
      aggregateId: customerId,
      sequenceNumber: 2,
      cartItems: [updated],
    });
  });

  it('カートが存在しない場合は、空のカートに項目を追加し、CartItemAdded を返す', async () => {
    const { addCartItem, storeCartEvent } = setup();

    const result = await addCartItem(customerId, product.aggregateId, Quantity.parse(2));

    const event = result._unsafeUnwrap();
    expect(event).toMatchObject({ eventName: 'CartItemAdded', aggregateId: customerId, sequenceNumber: 1 });
    expect(storeCartEvent).toHaveBeenCalledTimes(1);
    expect(storeCartEvent).toHaveBeenCalledWith(event, {
      aggregateId: customerId,
      sequenceNumber: 1,
      cartItems: [{ productId: product.aggregateId, quantity: 2, price: 1_000 }],
    });
  });

  it('商品が存在しない場合は、保存せずに ProductNotFoundError を返す', async () => {
    const missingProductId = ProductId.generate();
    const { addCartItem, storeCartEvent } = setup(createCart([]));

    const result = await addCartItem(customerId, missingProductId, Quantity.parse(1));

    expect(result._unsafeUnwrapErr()).toStrictEqual(ProductNotFoundError.create(missingProductId));
    expect(storeCartEvent).not.toHaveBeenCalled();
  });

  it('数量が不変条件を満たさない場合は、保存せずに QuantityInvariantViolationError を返す', async () => {
    // 同じ商品の数量は 10 まで
    const { addCartItem, storeCartEvent } = setup(createCart([createItem(product.aggregateId, 10)]));

    const result = await addCartItem(customerId, product.aggregateId, Quantity.parse(1));

    expect(result._unsafeUnwrapErr().kind).toBe(QuantityInvariantViolationError.kind);
    expect(storeCartEvent).not.toHaveBeenCalled();
  });

  it('カートが不変条件を満たさない場合は、保存せずに CartInvariantViolationError を返す', async () => {
    // カート項目は 10 件まで
    const items = Array.from({ length: 10 }, () => createItem(ProductId.generate(), 1));
    const { addCartItem, storeCartEvent } = setup(createCart(items));

    const result = await addCartItem(customerId, product.aggregateId, Quantity.parse(1));

    expect(result._unsafeUnwrapErr().kind).toBe(CartInvariantViolationError.kind);
    expect(storeCartEvent).not.toHaveBeenCalled();
  });
});

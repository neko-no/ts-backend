import { assert, describe, expect, it } from 'vitest';

import { Cart } from './cart.ts';
import { CartItem } from './cart-item.ts';
import { CustomerId } from './customer-id.ts';
import { Price } from './price.ts';
import { ProductId } from './product-id.ts';
import { Quantity } from './quantity.ts';

const createItem = (
  quantity = 1,
  price = 1_000,
  productId = ProductId.generate(),
): CartItem => CartItem.parse({
  productId,
  quantity: Quantity.parse(quantity),
  price: Price.parse(price),
});

const createItems = (count: number, quantity = 1, price = 100): CartItem[] =>
  Array.from({ length: count }, () => createItem(quantity, price));

// 期待値を具体的に書けるように、sequenceNumber が 5 のカートから始める
const createCart = (items: CartItem[]): Cart =>
  Cart.create(CustomerId.generate(), 5, items);

describe('Cart.init', () => {
  it('項目がなく、sequenceNumber が 0 のカートを作る', () => {
    const customerId = CustomerId.generate();

    expect(Cart.init(customerId)).toStrictEqual({
      aggregateId: customerId,
      sequenceNumber: 0,
      cartItems: [],
    });
  });
});

describe('Cart.addCartItem', () => {
  it('新しい商品は末尾に追加され、CartItemAdded になる', () => {
    const itemA = createItem(1, 1_000);
    const itemB = createItem(2, 500);
    const before = createCart([itemA]);

    const [cart, event] = Cart.addCartItem(itemB)(before);

    expect(cart.cartItems).toStrictEqual([itemA, itemB]);
    expect(cart.sequenceNumber).toBe(6);
    expect(event).toMatchObject({
      eventName: 'CartItemAdded',
      aggregateName: 'Cart',
      aggregateId: before.aggregateId,
      sequenceNumber: 6,
    });
    expect(event.payload).toStrictEqual({ cartItem: itemB });
    expect(before.cartItems).toStrictEqual([itemA]);
  });

  it('同じ商品は数量を加算して価格を更新し、CartItemUpdated になる', () => {
    const itemA = createItem(1, 1_000);
    const itemB = createItem(1, 500);
    const before = createCart([itemA, itemB]);

    const [cart, event] = Cart.addCartItem(createItem(2, 700, itemB.productId))(before);

    const updatedB = createItem(3, 700, itemB.productId);
    expect(cart.cartItems).toStrictEqual([itemA, updatedB]);
    expect(cart.sequenceNumber).toBe(6);
    expect(event).toMatchObject({
      eventName: 'CartItemUpdated',
      aggregateName: 'Cart',
      aggregateId: before.aggregateId,
      sequenceNumber: 6,
    });
    expect(event.payload).toStrictEqual({ cartItem: updatedB });
    expect(before.cartItems).toStrictEqual([itemA, itemB]);
  });
});

describe('Cart.removeCartItem', () => {
  it('指定した商品だけを取り除き、CartItemRemoved になる', () => {
    const itemA = createItem();
    const itemB = createItem();
    const itemC = createItem();
    const before = createCart([itemA, itemB, itemC]);

    const result = Cart.removeCartItem(itemB.productId)(before);

    assert(result.isOk());
    const [cart, event] = result.value;
    expect(cart.cartItems).toStrictEqual([itemA, itemC]);
    expect(cart.sequenceNumber).toBe(6);
    expect(event).toMatchObject({
      eventName: 'CartItemRemoved',
      aggregateName: 'Cart',
      aggregateId: before.aggregateId,
      sequenceNumber: 6,
    });
    expect(event.payload).toStrictEqual({ productId: itemB.productId });
    expect(before.cartItems).toStrictEqual([itemA, itemB, itemC]);
  });

  it('存在しない商品を取り除くと err になる', () => {
    const before = createCart([createItem()]);
    const unknownProductId = ProductId.generate();

    const result = Cart.removeCartItem(unknownProductId)(before);

    assert(result.isErr());
    expect(result.error).toMatchObject({
      kind: 'CartItemNotFoundError',
      customerId: before.aggregateId,
      productId: unknownProductId,
    });
  });
});

describe('Cart.clear', () => {
  it('すべての項目を取り除き、渡した理由を持つ CartCleared になる', () => {
    const before = createCart([createItem(), createItem()]);

    const [cart, event] = Cart.clear('OnManual')(before);

    expect(cart.cartItems).toStrictEqual([]);
    expect(cart.sequenceNumber).toBe(6);
    expect(event).toMatchObject({
      eventName: 'CartCleared',
      aggregateName: 'Cart',
      aggregateId: before.aggregateId,
      sequenceNumber: 6,
    });
    expect(event.payload).toStrictEqual({ reason: 'OnManual' });
  });
});

describe('Cart の上限', () => {
  it('項目数は 10 まで', () => {
    expect(() => createCart(createItems(10))).not.toThrow();
    expect(() => createCart(createItems(11))).toThrow('カート項目数');
  });

  it('総数は 30 まで', () => {
    expect(() => createCart(createItems(3, 10))).not.toThrow();
    expect(() => createCart([...createItems(3, 10), createItem(1, 100)])).toThrow('総数');
  });

  it('総額は 100,000 まで', () => {
    expect(() => createCart([createItem(10, 10_000)])).not.toThrow();
    expect(() => createCart([createItem(10, 10_000), createItem(1, 100)])).toThrow('総額');
  });

  it('振る舞いで上限を超える場合も例外になる', () => {
    const before = createCart(createItems(10));

    expect(() => Cart.addCartItem(createItem())(before)).toThrow('カート項目数');
  });
});

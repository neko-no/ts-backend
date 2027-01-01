import { assert, describe, expect, it } from 'vitest';

import { Cart } from './cart.ts';
import { CartItem } from './cart-item.ts';
import { CustomerId } from '../customer/customer-id.ts';
import { Price } from '../product/price.ts';
import { ProductId } from '../product/product-id.ts';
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
  Cart.parse({ aggregateId: CustomerId.generate(), sequenceNumber: 5, cartItems: items });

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

    const result = Cart.addCartItem(itemB)(before);

    assert(result.isOk());
    const [cart, event] = result.value;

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

    const result = Cart.addCartItem(createItem(2, 700, itemB.productId))(before);

    assert(result.isOk());
    const [cart, event] = result.value;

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
    // 1円だけ超える組み合わせ（99,900 + 101）
    expect(() => createCart([createItem(10, 9_990), createItem(1, 101)])).toThrow('総額');
  });

  it('新しい商品の追加で項目数の上限を超えると、CartInvariantViolationError の err になる', () => {
    const before = createCart(createItems(10));

    const result = Cart.addCartItem(createItem())(before);

    assert(result.isErr());
    expect(result.error.kind).toBe('CartInvariantViolationError');
    expect(result.error.message).toContain('カート項目数');
  });

  it('数量の加算で総数の上限を超えると、CartInvariantViolationError の err になる', () => {
    const target = createItem(9, 100);
    const before = createCart([target, ...createItems(2, 10), createItem(1, 100)]);

    const result = Cart.addCartItem(createItem(1, 100, target.productId))(before);

    assert(result.isErr());
    expect(result.error.kind).toBe('CartInvariantViolationError');
    expect(result.error.message).toContain('総数');
  });

  it('同じ商品の数量は 10 まで加算でき、超えると QuantityInvariantViolationError の err になる', () => {
    const item = createItem(9, 100);
    const before = createCart([item]);

    expect(Cart.addCartItem(createItem(1, 100, item.productId))(before).isOk()).toBe(true);

    const result = Cart.addCartItem(createItem(2, 100, item.productId))(before);
    assert(result.isErr());
    expect(result.error.kind).toBe('QuantityInvariantViolationError');
  });
});

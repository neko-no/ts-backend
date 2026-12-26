import { assert, describe, expect, it } from 'vitest';

import { Cart } from './cart.ts';
import { CartItem } from './cart-item.ts';
import { CustomerId } from './customer-id.ts';
import { Price } from './price.ts';
import { ProductId } from './product-id.ts';
import { Quantity } from './quantity.ts';

const createItem = (productId = ProductId.generate()): CartItem =>
  CartItem.createSingleQuantity(productId, Price.valueOf(1_000));

describe('Cart のドメインイベント', () => {
  it('新しい商品を追加すると CartItemAdded になる', () => {
    const item = createItem();

    const [cart, event] = Cart.addCartItem(item)(Cart.init(CustomerId.generate()));

    expect(event.eventName).toBe('CartItemAdded');
    expect(event.aggregateName).toBe('Cart');
    expect(event.aggregateId).toBe(cart.aggregateId);
    expect(event.payload).toStrictEqual({ cartItem: item });
  });

  it('同じ商品をもう一度追加すると、加算後の項目を持つ CartItemUpdated になる', () => {
    const item = createItem();
    const [added] = Cart.addCartItem(item)(Cart.init(CustomerId.generate()));

    const [, event] = Cart.addCartItem(item)(added);

    expect(event.eventName).toBe('CartItemUpdated');
    expect(event.payload).toStrictEqual({ cartItem: { ...item, quantity: Quantity.valueOf(2) } });
  });

  it('操作のたびに sequenceNumber が1つ増え、イベントは更新後のカートと同じ値になる', () => {
    const initial = Cart.init(CustomerId.generate());

    const [first, firstEvent] = Cart.addCartItem(createItem())(initial);
    const [second, secondEvent] = Cart.clear('OnManual')(first);

    expect(first.sequenceNumber).toBe(initial.sequenceNumber + 1);
    expect(firstEvent.sequenceNumber).toBe(first.sequenceNumber);
    expect(second.sequenceNumber).toBe(first.sequenceNumber + 1);
    expect(secondEvent.sequenceNumber).toBe(second.sequenceNumber);
  });

  it('存在しない商品を取り除くと err になる', () => {
    const [cart] = Cart.addCartItem(createItem())(Cart.init(CustomerId.generate()));
    const unknownProductId = ProductId.generate();

    const result = Cart.removeCartItem(unknownProductId)(cart);

    assert(result.isErr());
    expect(result.error.productId).toBe(unknownProductId);
  });
});

import { assert, describe, expect, it } from 'vitest';

import { Cart } from '../../../../app/domain/cart/cart.ts';
import { CartItem } from '../../../../app/domain/cart/cart-item.ts';
import { CustomerId } from '../../../../app/domain/customer/customer-id.ts';
import { CartRepository } from './in-memory-cart-repository.ts';
import { Price } from '../../../../app/domain/product/price.ts';
import { ProductId } from '../../../../app/domain/product/product-id.ts';

const createCart = (customerId: CustomerId): Cart => 
  Cart.parse({
    aggregateId: customerId,
    sequenceNumber: 2,
    cartItems: [
      CartItem.createSingleQuantity(ProductId.generate(), Price.parse(1_000)),
      CartItem.createSingleQuantity(ProductId.generate(), Price.parse(1_000)),
    ],
  });

const addItem = (customerId: CustomerId) => {
  const result = Cart.addCartItem(
    CartItem.createSingleQuantity(ProductId.generate(), Price.parse(1_000)),
  )(createCart(customerId));
  assert(result.isOk());
  return result.value;
};

describe('InMemoryCartRepository', () => {
  it('保存したカートを、IDごとに取得できる', async () => {
    const repository = CartRepository.create();
    const customerId = CustomerId.generate();
    const [cart, event] = addItem(customerId);
    const otherCustomerId = CustomerId.generate();
    const [otherCart, otherEvent] = addItem(otherCustomerId);

    await repository.store(event, cart);
    await repository.store(otherEvent, otherCart);

    const foundCart = await repository.findById(customerId);
    const foundOtherCart = await repository.findById(otherCustomerId);
    assert(foundCart.isOk());
    assert(foundOtherCart.isOk());
    expect(foundCart.value).toStrictEqual(cart);
    expect(foundOtherCart.value).toStrictEqual(otherCart);
  });

  it('指定したカートだけを削除できる', async () => {
    const customerId = CustomerId.generate();
    const otherCustomerId = CustomerId.generate();
    const otherCart = createCart(otherCustomerId);
    const repository = CartRepository.create(
      new Map([
        [customerId, createCart(customerId)],
        [otherCustomerId, otherCart],
      ]),
    );
    assert((await repository.findById(customerId)).isOk());

    await repository.deleteById(customerId);

    const foundCart = await repository.findById(customerId);
    const foundOtherCart = await repository.findById(otherCustomerId);
    assert(foundCart.isErr());
    expect(foundCart.error.customerId).toBe(customerId);
    assert(foundOtherCart.isOk());
    expect(foundOtherCart.value).toStrictEqual(otherCart);
  });
});

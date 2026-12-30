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


describe('InMemoryCartRepository', () => {
  it('保存したカートを、IDごとに取得できる', async () => {
    const repository = CartRepository.create();
    const customerId = CustomerId.generate();
    const cart = createCart(customerId);
    const otherCustomerId = CustomerId.generate();
    const otherCart = createCart(otherCustomerId);

    await repository.store(cart);
    await repository.store(otherCart);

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

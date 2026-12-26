import { assert, describe, expect, it } from 'vitest';

import { Cart } from './cart.ts';
import { CartItem } from './cart-item.ts';
import { CustomerId } from './customer-id.ts';
import { CartRepository } from './in-memory-cart-repository.ts';
import { Price } from './price.ts';
import { ProductId } from './product-id.ts';

const createCart = (customerId: CustomerId): Cart => 
  Cart.create(customerId, 2, [
    CartItem.createSingleQuantity(ProductId.generate(), Price.valueOf(1_000)),
    CartItem.createSingleQuantity(ProductId.generate(), Price.valueOf(1_000)),
  ]);


describe('InMemoryCartRepository', () => {
  it('保存できる', async () => {
    const repository = CartRepository.create();

    const customerId = CustomerId.generate();
    const cart = createCart(customerId);

    await repository.store(cart);

    const foundCart = await repository.findById(customerId);
    assert(foundCart.isOk());
    expect(foundCart.value).toEqual(cart);
  });

  it('削除できる', async () => {

    const customerId = CustomerId.generate();
    const cart = createCart(customerId);
    const repository = CartRepository.create(new Map([[customerId, cart]]));

    await repository.deleteById(customerId);
    const foundCart = await repository.findById(customerId);
    assert(foundCart.isErr());
    expect(foundCart.error.customerId).toBe(customerId);
  })
})
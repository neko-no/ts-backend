import { createInjector } from 'typed-inject';
import { assert, describe, expect, it } from 'vitest';

import { Cart } from '../../../../app/domain/cart/cart.ts';
import { CartItem } from '../../../../app/domain/cart/cart-item.ts';
import { CustomerId } from '../../../../app/domain/customer/customer-id.ts';
import { Price } from '../../../../app/domain/product/price.ts';
import { ProductId } from '../../../../app/domain/product/product-id.ts';
import { StoreCartEvent } from '../../../../app/port/secondary/persistence/cart-event-store.ts';
import { FindCartById } from '../../../../app/port/secondary/persistence/cart-repository.ts';
import { MemoryAdapterInjector } from './injector.ts';

describe('MemoryAdapterInjector', () => {
  // 保存と取得に別々のリポジトリを登録しても、型は通ってしまう
  it('カートの保存と取得が、同じリポジトリにつながっている', async () => {
    const injector = MemoryAdapterInjector.create(createInjector());
    const customerId = CustomerId.generate();
    const added = Cart.addCartItem(
      CartItem.createSingleQuantity(ProductId.generate(), Price.parse(1_000)),
    )(Cart.init(customerId));
    assert(added.isOk());
    const [cart, event] = added.value;

    await injector.resolve(StoreCartEvent.token)(event, cart);

    const found = await injector.resolve(FindCartById.token)(customerId);
    assert(found.isOk());
    expect(found.value).toStrictEqual(cart);
  });
});

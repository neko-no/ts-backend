import { createInjector } from 'typed-inject';
import { afterEach, assert, describe, expect, it, vi } from 'vitest';

import { Quantity } from '../../../app/domain/cart/quantity.ts';
import { CustomerId } from '../../../app/domain/customer/customer-id.ts';
import { Price } from '../../../app/domain/product/price.ts';
import { Product } from '../../../app/domain/product/product.ts';
import { ProductId } from '../../../app/domain/product/product-id.ts';
import { ProductName } from '../../../app/domain/product/product-name.ts';
import { AddCartItem } from '../../../app/port/primary/shopping/add-cart-item.ts';
import { ClearCart } from '../../../app/port/primary/shopping/clear-cart.ts';
import { GetCart } from '../../../app/port/primary/shopping/get-cart.ts';
import { RemoveCartItem } from '../../../app/port/primary/shopping/remove-cart-item.ts';
import { StoreProductEvent } from '../../../app/port/secondary/persistence/product-event-store.ts';
import { MemoryAdapterInjector } from '../../secondary/persistence/memory/injector.ts';
import { RdbAdapterInjector } from '../../secondary/persistence/rdb/injector.ts';
import { ValidatedEnv } from '../validated-env.ts';
import { ShoppingPortInjector } from './injector.ts';

describe('ShoppingPortInjector', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('4つのユースケースが同じ保存先を使い、追加、取り除き、空にした結果を取得できる', async () => {
    const [, injector] = ShoppingPortInjector.create(ValidatedEnv.parse({}));
    const customerId = CustomerId.generate();
    const storeProduct = async (name: string) => {
      const [product, event] = Product.register(
        Product.generate(ProductName.parse(name), Price.parse(100), () => ProductId.generate())._unsafeUnwrap(),
      );
      assert((await injector.resolve(StoreProductEvent.token)(event, product)).isOk());
      return product.aggregateId;
    };
    const banana = await storeProduct('Banana');
    const apple = await storeProduct('Apple');
    const addCartItem = injector.resolve(AddCartItem.token);
    const productIdsInCart = async () => {
      const cart = await injector.resolve(GetCart.token)(customerId);
      return cart.cartItems.map(({ productId }) => productId);
    };

    assert((await addCartItem(customerId, banana, Quantity.parse(1))).isOk());
    assert((await addCartItem(customerId, apple, Quantity.parse(1))).isOk());
    expect(await productIdsInCart()).toStrictEqual([banana, apple]);

    assert((await injector.resolve(RemoveCartItem.token)(customerId, banana)).isOk());
    expect(await productIdsInCart()).toStrictEqual([apple]);

    assert((await injector.resolve(ClearCart.token)(customerId)).isOk());
    expect(await productIdsInCart()).toStrictEqual([]);
  });

  // 選び間違えても動いてしまい、DB に保存されないことに気づけない
  it('DATABASE_URL があれば、メモリ版ではなく DB 版に URL を渡して組み立てる', () => {
    const persistence = MemoryAdapterInjector.create(createInjector());
    const memory = vi.spyOn(MemoryAdapterInjector, 'create');
    const rdb = vi.spyOn(RdbAdapterInjector, 'create').mockReturnValue(persistence);
    const env = ValidatedEnv.parse({ DATABASE_URL: 'postgresql://localhost:5432/mydb' });

    const [rootInjector] = ShoppingPortInjector.create(env);

    expect(rdb).toHaveBeenCalledExactlyOnceWith(rootInjector, env.DATABASE_URL);
    expect(memory).not.toHaveBeenCalled();
  });

  it('返した親を破棄すると、子のインジェクタも使えなくなる', async () => {
    const [rootInjector, injector] = ShoppingPortInjector.create(ValidatedEnv.parse({}));

    await rootInjector.dispose();

    expect(() => injector.resolve(AddCartItem.token)).toThrow('already disposed');
  });
});

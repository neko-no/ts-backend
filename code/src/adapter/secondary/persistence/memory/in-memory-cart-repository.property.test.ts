import * as fc from 'fast-check';
import { assert, describe, expect, it } from 'vitest';

import { Cart } from '../../../../app/domain/cart/cart.ts';
import { CartItem } from '../../../../app/domain/cart/cart-item.ts';
import { CustomerId } from '../../../../app/domain/customer/customer-id.ts';
import { Price } from '../../../../app/domain/product/price.ts';
import { ProductId } from '../../../../app/domain/product/product-id.ts';
import { CartRepository } from './in-memory-cart-repository.ts';

describe('CartRepository の操作の並び', () => {
  it('保存と削除をどんな順番で行っても、各顧客の最新のカートだけが取得できる', async () => {
    // 商品の追加は最大10回なので、カートの上限（10項目）を超えない
    const operations = fc.array(
      fc.record({ kind: fc.constantFrom('store', 'delete'), customer: fc.nat({ max: 2 }) }),
      { maxLength: 10 },
    );

    await fc.assert(
      fc.asyncProperty(operations, async (ops) => {
        const customerIds = [CustomerId.generate(), CustomerId.generate(), CustomerId.generate()];
        const repository = CartRepository.create();
        const expected = new Map<CustomerId, Cart>();

        for (const { kind, customer } of ops) {
          const customerId = customerIds[customer]!;
          if (kind === 'delete') {
            await repository.deleteById(customerId);
            expected.delete(customerId);
          } else {
            const added = Cart.addCartItem(
              CartItem.createSingleQuantity(ProductId.generate(), Price.parse(1_000)),
            )(expected.get(customerId) ?? Cart.init(customerId));
            assert(added.isOk());
            const [cart, event] = added.value;
            await repository.store(event, cart);
            expected.set(customerId, cart);
          }

          for (const id of customerIds) {
            const found = await repository.findById(id);
            expect(found.unwrapOr(undefined)).toStrictEqual(expected.get(id));
          }
        }
      }),
    );
  });
});

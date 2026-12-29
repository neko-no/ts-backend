// 9.2.3 入力値の検証基準と不変条件の統合
import * as R from 'remeda';
import { assert, describe, expect, it } from 'vitest';

import type { CartItem } from '../src/app/domain/cart/cart-item.ts';
import { CustomerId } from '../src/app/domain/customer/customer-id.ts';
import { Price } from '../src/app/domain/product/price.ts';
import { ProductId } from '../src/app/domain/product/product-id.ts';
import { Quantity } from '../src/app/domain/cart/quantity.ts';
import { ModifyCartQuantityRequest } from './modify-cart-quantity-request.ts';

const createData = (quantity: unknown = 1) => ({
  customerId: CustomerId.generate(),
  productId: ProductId.generate(),
  quantity,
});

describe('ModifyCartQuantityRequest.schema', () => {
  it('数量は 1 と 2 だけを受け付ける', () => {
    expect(ModifyCartQuantityRequest.schema.safeParse(createData(1)).success).toBe(true);
    expect(ModifyCartQuantityRequest.schema.safeParse(createData(2)).success).toBe(true);
    expect(ModifyCartQuantityRequest.schema.safeParse(createData(0)).success).toBe(false);
    expect(ModifyCartQuantityRequest.schema.safeParse(createData(1.5)).success).toBe(false);
  });

  it('Quantity の不変条件を満たす 3 でも、リクエストの検証基準では弾く', () => {
    expect(Quantity.safeParse(3).isOk()).toBe(true);
    expect(ModifyCartQuantityRequest.schema.safeParse(createData(3)).success).toBe(false);
  });

  it('ID が ULID でなければ弾く', () => {
    const data = { ...createData(), productId: 'invalid' };

    expect(ModifyCartQuantityRequest.schema.safeParse(data).success).toBe(false);
  });
});

describe('ModifyCartQuantityRequest.toCartItem', () => {
  it('検証済みのリクエストと価格から、カート項目を組み立てる', () => {
    const data = createData(2);
    const result = ModifyCartQuantityRequest.schema.safeParse(data);
    assert(result.success);

    const cartItem: CartItem = R.pipe(
      result.data,
      ModifyCartQuantityRequest.toCartItem(Price.parse(100)),
    );

    // customerId は CartItem に含まれない
    expect(cartItem).toStrictEqual({ productId: data.productId, quantity: 2, price: 100 });
  });

  it('リクエストに価格が混ざっていても無視し、引数の価格を使う', () => {
    const result = ModifyCartQuantityRequest.schema.safeParse({ ...createData(), price: 100 });
    assert(result.success);

    const cartItem = ModifyCartQuantityRequest.toCartItem(Price.parse(5_000))(result.data);

    expect(cartItem.price).toBe(5_000);
  });
});

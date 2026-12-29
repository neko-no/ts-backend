import { describe, expect, it } from 'vitest';

import { ProductId } from './product-id.ts';
import { ProductName } from './product-name.ts';
import { ProductNameDuplicatedError } from './product-name-duplicated-error.ts';
import { ProductNotFoundError } from './product-not-found-error.ts';

describe('商品の業務エラー', () => {
  it('ProductNameDuplicatedError は、重複した商品名と商品IDを持つ', () => {
    const productId = ProductId.generate();
    const productName = ProductName.parse('Banana');

    expect(ProductNameDuplicatedError.create(productId, productName)).toStrictEqual({
      kind: 'ProductNameDuplicatedError',
      message: `同じ名前の商品が既に存在します: Banana (ID: ${productId})`,
      productId,
      productName,
    });
  });

  it('ProductNotFoundError は、見つからなかった商品IDを持つ', () => {
    const productId = ProductId.generate();

    expect(ProductNotFoundError.create(productId)).toStrictEqual({
      kind: 'ProductNotFoundError',
      message: `商品が見つかりませんでした: ${productId}`,
      productId,
    });
  });
});

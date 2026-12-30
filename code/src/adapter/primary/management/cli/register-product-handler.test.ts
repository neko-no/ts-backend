import { errAsync, okAsync } from 'neverthrow';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ProductId } from '../../../../app/domain/product/product-id.ts';
import { ProductName } from '../../../../app/domain/product/product-name.ts';
import { ProductNameDuplicatedError } from '../../../../app/domain/product/product-name-duplicated-error.ts';
import type { StoreProductEvent } from '../../../../app/port/secondary/persistence/product-event-store.ts';
import { RegisterProductUseCase } from '../../../../app/useCase/register-product.ts';
import { RegisterProductHandler } from './register-product-handler.ts';
import { RegisterProductValidateError } from './register-product-validate-error.ts';

describe('商品登録ハンドラー', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('入力した商品を保存し、保存先に渡した登録イベントを出力する', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const store = vi.fn<StoreProductEvent>(() => okAsync());
    const handler = RegisterProductHandler.create(RegisterProductUseCase.create(store));

    await handler({ name: 'Banana', price: 123 });

    expect(store).toHaveBeenCalledTimes(1);
    const [event, product] = store.mock.calls[0];
    expect(product).toMatchObject({ name: 'Banana', price: 123, sequenceNumber: 1 });
    expect(event.payload.product).toStrictEqual(product);
    expect(log).toHaveBeenCalledWith(event);
  });

  it('不正な引数なら登録せず、検証エラーに両方の項目を残して通知する', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const create = vi.spyOn(RegisterProductValidateError, 'create');
    const register = vi.fn();

    await RegisterProductHandler.create(register)({ name: '', price: 99 });

    expect(register).not.toHaveBeenCalled();
    const validation = create.mock.results[0].value as RegisterProductValidateError;
    expect(validation.kind).toBe('RegisterProductValidateError');
    expect(validation.error.issues.map((issue) => issue.path)).toEqual(
      expect.arrayContaining([['name'], ['price']]),
    );
    expect(error).toHaveBeenCalledWith(validation.error.message);
  });

  it('登録で商品名が重複したら業務エラーのメッセージを通知する', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const duplicate = ProductNameDuplicatedError.create(
      ProductId.parse('01ARZ3NDEKTSV4RRFFQ69G5FAV'),
      ProductName.parse('Banana'),
    );

    await RegisterProductHandler.create(() => errAsync(duplicate))({ name: 'Banana', price: 123 });

    expect(error).toHaveBeenCalledWith(duplicate.message);
  });
});

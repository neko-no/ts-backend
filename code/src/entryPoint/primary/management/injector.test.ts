import { createInjector } from 'typed-inject';
import { afterEach, assert, describe, expect, it, vi } from 'vitest';

import { Price } from '../../../app/domain/product/price.ts';
import { ProductName } from '../../../app/domain/product/product-name.ts';
import { FindProductById } from '../../../app/port/secondary/persistence/product-repository.ts';
import { RegisterProduct } from '../../../app/port/primary/management/register-product.ts';
import { MemoryAdapterInjector } from '../../secondary/persistence/memory/injector.ts';
import { RdbAdapterInjector } from '../../secondary/persistence/rdb/injector.ts';
import { ValidatedEnv } from '../validated-env.ts';
import { ManagementPortInjector } from './injector.ts';

describe('ManagementPortInjector', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('登録した商品を、同じインジェクタの取得の部品で取り出せる', async () => {
    const [, injector] = ManagementPortInjector.create(ValidatedEnv.parse({}));

    const registered = await injector.resolve(RegisterProduct.token)(
      ProductName.parse('Banana'),
      Price.parse(100),
    );
    assert(registered.isOk());

    const found = await injector.resolve(FindProductById.token)(registered.value.aggregateId);
    assert(found.isOk());
    expect(found.value.name).toBe('Banana');
  });

  // 選び間違えても動いてしまい、DB に保存されないことに気づけない
  it('DATABASE_URL があれば、メモリ版ではなく DB 版に URL を渡して組み立てる', () => {
    const persistence = MemoryAdapterInjector.create(createInjector());
    const memory = vi.spyOn(MemoryAdapterInjector, 'create');
    const rdb = vi.spyOn(RdbAdapterInjector, 'create').mockReturnValue(persistence);
    const env = ValidatedEnv.parse({ DATABASE_URL: 'postgresql://localhost:5432/mydb' });

    const [rootInjector] = ManagementPortInjector.create(env);

    expect(rdb).toHaveBeenCalledExactlyOnceWith(rootInjector, env.DATABASE_URL);
    expect(memory).not.toHaveBeenCalled();
  });

  it('返した親を破棄すると、子のインジェクタも使えなくなる', async () => {
    const [rootInjector, injector] = ManagementPortInjector.create(ValidatedEnv.parse({}));

    await rootInjector.dispose();

    expect(() => injector.resolve(RegisterProduct.token)).toThrow('already disposed');
  });
});

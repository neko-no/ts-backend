import { createInjector, type Injector } from 'typed-inject';

import { RegisterProduct } from '../../../app/port/primary/management/register-product.ts';
import { RegisterProductUseCase } from '../../../app/useCase/register-product.ts';
import type { PersistencePortInjector } from '../../secondary/persistence/injector.ts';
import { MemoryAdapterInjector } from '../../secondary/persistence/memory/injector.ts';
import { RdbAdapterInjector } from '../../secondary/persistence/rdb/injector.ts';
import type { ValidatedEnv } from '../validated-env.ts';

// 保存の部品がそろった棚に、ユースケースを足す（メモリ版か DB 版かは知らない）
const createSelf = (injector: PersistencePortInjector) =>
  injector.provideFactory(RegisterProduct.token, RegisterProductUseCase.create);

type ManagementPortInjector = ReturnType<typeof createSelf>;

// 環境変数を見て保存先を選ぶ。最後に破棄できるよう、親のインジェクタも返す
const create = (env: ValidatedEnv): [Injector, ManagementPortInjector] => {
  const rootInjector = createInjector();
  const persistencePortInjector =
    env.DATABASE_URL === undefined
      ? MemoryAdapterInjector.create(rootInjector)
      : RdbAdapterInjector.create(rootInjector, env.DATABASE_URL);

  return [rootInjector, createSelf(persistencePortInjector)];
};

const ManagementPortInjector = {
  create,
} as const;

export { ManagementPortInjector };

import { createInjector, type Injector } from 'typed-inject';

import { AddCartItem } from '../../../app/port/primary/shopping/add-cart-item.ts';
import { ClearCart } from '../../../app/port/primary/shopping/clear-cart.ts';
import { GetCart } from '../../../app/port/primary/shopping/get-cart.ts';
import { RemoveCartItem } from '../../../app/port/primary/shopping/remove-cart-item.ts';
import { AddCartItemUseCase } from '../../../app/useCase/add-cart-item.ts';
import { ClearCartUseCase } from '../../../app/useCase/clear-cart.ts';
import { GetCartUseCase } from '../../../app/useCase/get-cart.ts';
import { RemoveCartItemUseCase } from '../../../app/useCase/remove-cart-item.ts';
import type { PersistencePortInjector } from '../../secondary/persistence/injector.ts';
import { MemoryAdapterInjector } from '../../secondary/persistence/memory/injector.ts';
import { RdbAdapterInjector } from '../../secondary/persistence/rdb/injector.ts';
import type { ValidatedEnv } from '../validated-env.ts';

// 保存の部品がそろった棚に、カートの4つのユースケースを足す
const createSelf = (injector: PersistencePortInjector) =>
  injector
    .provideFactory(GetCart.token, GetCartUseCase.create)
    .provideFactory(AddCartItem.token, AddCartItemUseCase.create)
    .provideFactory(RemoveCartItem.token, RemoveCartItemUseCase.create)
    .provideFactory(ClearCart.token, ClearCartUseCase.create);

type ShoppingPortInjector = ReturnType<typeof createSelf>;

// 環境変数を見て保存先を選ぶ。最後に破棄できるよう、親のインジェクタも返す
const create = (env: ValidatedEnv): [Injector, ShoppingPortInjector] => {
  const rootInjector = createInjector();
  const persistencePortInjector =
    env.DATABASE_URL === undefined
      ? MemoryAdapterInjector.create(rootInjector)
      : RdbAdapterInjector.create(rootInjector, env.DATABASE_URL);

  return [rootInjector, createSelf(persistencePortInjector)];
};

const ShoppingPortInjector = {
  create,
} as const;

export { ShoppingPortInjector };

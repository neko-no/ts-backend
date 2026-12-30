// 11.3.2 境目の約束: 永続化の部品が4つそろったインジェクタの型
import type { Injector } from 'typed-inject';

import { StoreCartEvent } from '../../../app/port/secondary/persistence/cart-event-store.ts';
import { FindCartById } from '../../../app/port/secondary/persistence/cart-repository.ts';
import { StoreProductEvent } from '../../../app/port/secondary/persistence/product-event-store.ts';
import { FindProductById } from '../../../app/port/secondary/persistence/product-repository.ts';

type PersistencePortInjector = Injector<{
  [FindProductById.token]: FindProductById;
  [StoreProductEvent.token]: StoreProductEvent;
  [FindCartById.token]: FindCartById;
  [StoreCartEvent.token]: StoreCartEvent;
}>;

export type { PersistencePortInjector };

// 11.3.2 メモリ版: 4つの部品をメモリの実装で用意して、棚に登録する
import type { Injector } from 'typed-inject';

import { CartRepository } from '../../../../adapter/secondary/persistence/memory/in-memory-cart-repository.ts';
import { ProductRepositoryOnMemory } from '../../../../adapter/secondary/persistence/memory/in-memory-product-repository.ts';
import { StoreCartEvent } from '../../../../app/port/secondary/persistence/cart-event-store.ts';
import { FindCartById } from '../../../../app/port/secondary/persistence/cart-repository.ts';
import { StoreProductEvent } from '../../../../app/port/secondary/persistence/product-event-store.ts';
import { FindProductById } from '../../../../app/port/secondary/persistence/product-repository.ts';
import type { PersistencePortInjector } from '../injector.ts';

const create = (rootInjector: Injector): PersistencePortInjector => {
  const productRepository = ProductRepositoryOnMemory.create();
  const cartRepository = CartRepository.create();

  return rootInjector
    .provideValue(FindProductById.token, productRepository.findById)
    .provideValue(StoreProductEvent.token, productRepository.store)
    .provideValue(FindCartById.token, cartRepository.findById)
    .provideValue(StoreCartEvent.token, cartRepository.store);
};

const MemoryAdapterInjector = {
  create,
} as const;

export { MemoryAdapterInjector };

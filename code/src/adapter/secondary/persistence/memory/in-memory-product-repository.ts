import { errAsync, okAsync } from 'neverthrow';

import type { Product } from '../../../../app/domain/product/product.ts';
import type { ProductEvent } from '../../../../app/domain/product/product-event.ts';
import type { ProductId } from '../../../../app/domain/product/product-id.ts';
import { ProductName } from '../../../../app/domain/product/product-name.ts';
import { ProductNameDuplicatedError } from '../../../../app/domain/product/product-name-duplicated-error.ts';
import { ProductNotFoundError } from '../../../../app/domain/product/product-not-found-error.ts';
import type { StoreProductEvent } from '../../../../app/port/secondary/persistence/product-event-store.ts';
import type { FindProductById } from '../../../../app/port/secondary/persistence/product-repository.ts';

const createFindByIdFn =
  (aggregates: Map<ProductId, Product>): FindProductById =>
  (aggregateId) => {
    const aggregate = aggregates.get(aggregateId);
    return aggregate
      ? okAsync(aggregate)
      : errAsync(ProductNotFoundError.create(aggregateId));
  };

const createStoreFn = 
  (
    events: Array<ProductEvent>,
    aggregates: Map<ProductId, Product>,
  ): StoreProductEvent =>
  (event, aggregate) => {
    const hasSameProductName = aggregates.values().some(({name}) => ProductName.equals(aggregate.name, name));

    if(hasSameProductName) {
      return errAsync(
        ProductNameDuplicatedError.create(
          aggregate.aggregateId,
          aggregate.name,
        ),
      );
    }

    events.push(event);
    aggregates.set(aggregate.aggregateId, aggregate);
    return okAsync();
  };


const createRepository = (
  initialEvents: Array<ProductEvent> = [],
  initialAggregates: Map<ProductId, Product> = new Map(),
) => {
  const events = [...initialEvents];
  const aggregates = new Map(initialAggregates);

  return {
    findById: createFindByIdFn(aggregates),
    store: createStoreFn(events, aggregates),
  };
};

const ProductRepositoryOnMemory = {
  create: createRepository,
} as const;

export { createStoreFn, ProductRepositoryOnMemory };




import { errAsync, okAsync } from 'neverthrow';

import type { Cart } from '../../../../app/domain/cart/cart.ts';
import type { CartEvent } from '../../../../app/domain/cart/cart-event.ts';
import { CartNotFoundError } from '../../../../app/domain/cart/cart-not-found-error.ts';
import type { StoreCartEvent } from '../../../../app/port/secondary/persistence/cart-event-store.ts';
import type { DeleteCartById, FindCartById } from '../../../../app/port/secondary/persistence/cart-repository.ts';
import type { CustomerId } from '../../../../app/domain/customer/customer-id.ts';

const createFindByIdFn = 
  (aggregates: Map<CustomerId, Cart>): FindCartById =>
  (aggregateId: CustomerId) => {
    const aggregate = aggregates.get(aggregateId);
    return aggregate ? okAsync(aggregate) : errAsync(CartNotFoundError.create(aggregateId));
  };

const createStoreFn = 
  (events: Array<CartEvent>, aggregates: Map<CustomerId, Cart>): StoreCartEvent =>
  (event, aggregate) => {
    events.push(event);
    aggregates.set(aggregate.aggregateId, aggregate);
    return okAsync();
  };


const createDeleteByIdFn =
  (aggregates: Map<CustomerId, Cart>): DeleteCartById => 
  (aggregateId: CustomerId) => {
    aggregates.delete(aggregateId);
    return okAsync();
  };

const createRepository = (
  initialAggregates: Map<CustomerId, Cart> = new Map<CustomerId, Cart>(),
) => {
  const events: Array<CartEvent> = [];
  const aggregates = new Map(initialAggregates);
  return {
    findById: createFindByIdFn(aggregates),
    store: createStoreFn(events, aggregates),
    deleteById: createDeleteByIdFn(aggregates),
  };
};


const CartRepository = {
  create: createRepository
} as const;

export { CartRepository };

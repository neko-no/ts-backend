import { errAsync, okAsync, type ResultAsync } from 'neverthrow';

import type { Cart } from './cart.ts';
import { CartNotFoundError } from './cart-not-found-error.ts';
import type { CartRepository } from './cart-repository.ts';
import type { CustomerId } from './customer-id.ts';

class InMemoryCartRepository implements CartRepository {

  private readonly aggregates: Map<CustomerId, Cart> = new Map<CustomerId, Cart>();

  findById(aggregateId: CustomerId): ResultAsync<Cart, CartNotFoundError> {
    const aggregate = this.aggregates.get(aggregateId);
    return aggregate ? okAsync(aggregate) : errAsync(CartNotFoundError.create(aggregateId));
  }

  store(aggregate: Cart): ResultAsync<void, never> {
    this.aggregates.set(aggregate.aggregateId,aggregate);
    return okAsync();
  }

  deleteById(aggregateId: CustomerId): ResultAsync<void, never> {
    this.aggregates.delete(aggregateId);
    return okAsync();
  }
}
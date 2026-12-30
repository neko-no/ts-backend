import type { ResultAsync } from 'neverthrow';

import type { Aggregate } from '../../../domain/aggregate.ts';
import type { ApplicationError } from '../../../util/application-error.ts';
import type { DomainEvent } from '../../../domain/domain-event.ts';

// 8.5 イベントストアの設計: StoreEvent
interface StoreEvent<
  in A extends Aggregate<unknown>,
  in DE extends DomainEvent<A['aggregateId'], string, string, Record<string, unknown>>,
  out E extends ApplicationError<string> = never,
> {
  (event: DE, aggregate: A): ResultAsync<void, E>;
}

export type { StoreEvent };

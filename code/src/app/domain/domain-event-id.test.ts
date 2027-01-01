import { describe, expect, it } from 'vitest';

import { DomainEventId } from './domain-event-id.ts';

describe('DomainEventId.valueOf', () => {
  it('ULID でない文字列は拒否する', () => {
    expect(() => DomainEventId.valueOf('invalid')).toThrow('ULID');
  });
});

describe('DomainEventId.getTimestamp', () => {
  it('ULID に記録された時刻をミリ秒で返す', () => {
    const id = DomainEventId.valueOf('01ARZ3NDEKTSV4RRFFQ69G5FAV');

    expect(DomainEventId.getTimestamp(id)).toBe(1_469_922_850_259);
  });
});

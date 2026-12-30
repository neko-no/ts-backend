import assert from 'node:assert';

import { isValid, ulid } from 'ulidx';

import type { Brand } from '../src/app/util/brand.ts';

type EmployeeId = string & Brand<'EmployeeId'>;

const equals = (a: EmployeeId, b: EmployeeId): boolean => a === b;

const assertEmployeeId = (value: EmployeeId): void => {
  // ULID の形式であるかを検証する
  assert(isValid(value), 'ULIDで指定してください');
};

const valueOf = (value: string): EmployeeId => {
  const v = value as EmployeeId;
  assertEmployeeId(v);
  return v;
};

// ULID を生成し、EmployeeId 型に変換する
const generate = (): EmployeeId => valueOf(ulid());

const EmployeeId = {
  valueOf,
  equals,
  generate,
} as const;

export { EmployeeId };

import assert from 'node:assert';
import type { Brand } from '../src/app/util/brand.ts';

type Age = number & Brand<'Age'>;

type Generation = 'JUNIOR' | 'MIDDLE' | 'SENIOR';

const equals = (a: Age, b: Age): boolean => a === b;

const judgeGeneration = (age: Age): Generation => {
  if (age <= 29) {
    return 'JUNIOR';
  }

  if (age >= 55) {
    return 'SENIOR';
  }

  return 'MIDDLE';
};

const satisfiesMin = (age: Age): boolean => age >= 20;
const satisfiesMax = (age: Age): boolean => age <= 65;


const assertAge = (age: Age): void => {
  assert(satisfiesMin(age), '年齢を20歳以上にしてください');
  assert(satisfiesMax(age), '年齢を65歳以下にしてください');
  assert(Number.isInteger(age), '年齢は整数で指定してください');
};

const valueOf = (value: number): Age => {
  const v = value as Age;
  assertAge(v);
  return v;
}



const Age = {
  equals,
  judgeGeneration,
  valueOf,
} as const;

export { Age };

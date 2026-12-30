import assert from 'node:assert';

import { addDays, addHours, isAfter, isBefore, isEqual } from 'date-fns/fp';
import * as R from 'remeda';

import type { Brand } from '../src/app/util/brand.ts';


interface Period extends Brand<'Period'> {
  readonly start: Date;
  readonly end: Date;
}


const equals = (a: Period, b: Period): boolean =>
  isEqual(a.start, b.start) && isEqual(a.end, b.end);

const isSameOrAfter =
  (dateToCompare: Date) =>
  (date: Date): boolean =>
    R.pipe(date, isAfter(dateToCompare)) ||
    R.pipe(date, isEqual(dateToCompare));

const isSameOrBefore =
  (dateToCompare: Date) =>
  (date: Date): boolean =>
    R.pipe(date, isBefore(dateToCompare)) ||
    R.pipe(date, isEqual(dateToCompare));


const satisfiesMin = (period: Period): boolean => {
  const {start, end} = period;
  const addedStart = R.pipe(start, addDays(3));
  return R.pipe(end, isSameOrAfter(addedStart));
}

const satisfiesMax = (period: Period): boolean => {
  const {start, end} = period;
  const addedStart = R.pipe(start, addDays(10));
  return R.pipe(end, isSameOrBefore(addedStart));
}


const assertPeriod = (period: Period): void => {
  assert(satisfiesMin(period), '期間を3日以上設けてください');
  assert(satisfiesMax(period), '期間を10日以下にしてください');
};

const valueOf = (start: Date, end: Date): Period => {
  const period = {start, end} as Period;
  assertPeriod(period);
  return period;
};


const buildAt = (start:Date, periodDays: number): Period => {
  assert(Number.isInteger(periodDays), '日数は整数で指定してください');
  return valueOf(start, R.pipe(start, addDays(periodDays)));
}



const contains = 
  (dateToCompare: Date) => 
  (period: Period): boolean => {
    const {start, end} = period;
    return (
      R.pipe(start, isSameOrBefore(dateToCompare)) &&
      R.pipe(end, isSameOrAfter(dateToCompare))
    )
  }

const postpone =
  (delayDays: number, delayHours: number) => 
  (period: Period): Period => {
    const {start, end} = period;
    return valueOf(
      R.pipe(start, addDays(delayDays), addHours(delayHours)),
      R.pipe(end, addDays(delayDays), addHours(delayHours))
    );
  };


const extend = 
  (extensionDays: number, extensionHours: number) => 
  (period: Period): Period => {
    const {start, end} = period;
    return valueOf(
      start,
      R.pipe(end, addDays(extensionDays), addHours(extensionHours))
    )
  }


const Period = {
  valueOf,
  buildAt,
  equals,
  contains,
  extend,
  postpone
} as const;


export { Period };


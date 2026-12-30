import type { ApplicationError } from '../src/app/util/application-error.ts';

const kind = 'StockReservation';

type OutOfStocks = 
  ReadonlyArray<
    Readonly<{
      productId: string;
      shortage: number;
    }>
  >

interface StockReservationError extends ApplicationError<typeof kind> {
  readonly orderId: string;
  readonly outOfStocks: OutOfStocks;
}

const create = (
  orderId: string,
  outOfStocks: OutOfStocks
): StockReservationError => ({
  kind,
  message: '在庫引当できませんでした',
  orderId,
  outOfStocks
});

const StockReservationError = {
  kind,
  create,
} as const;

export { StockReservationError };

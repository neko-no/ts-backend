import { err, ok, type Result } from 'neverthrow';

import type { Order } from './order.ts';
import type { Stock } from './stock.ts';
import { StockReservationError } from './stock-reservation-error.ts';


const reserveStock = (
  order: Order,
  stocks: ReadonlyArray<Stock>
): Result<ReadonlyArray<Stock>, StockReservationError> => {
  // 注文した全ての商品IDから、注文後の在庫数を返却
  const plans = order.items.map(({ productId, quantity }) => {
    const maybeProductStock = stocks.find((s) => s.productId === productId);
    const currentStock = maybeProductStock?.stock ?? 0;
    return {
      productId,
      remainingStock: currentStock - quantity,
    }
  });

  // 不足している商品のリストを作成
  const outOfStocks = plans
    .filter((reservationPlan) => reservationPlan.remainingStock < 0)
    .map(({productId, remainingStock}) => ({
      productId,
      shortage: Math.abs(remainingStock)
    }));


  // 不足商品があれば、どの商品が不足しているかをエラーで返却する
  if (outOfStocks.length !== 0) {
    return err(StockReservationError.create(order.orderId, outOfStocks));
  }


  const remainingStockByProductId = new Map(
    plans.map(({productId, remainingStock }) => [productId, remainingStock]),
  );

  return ok(
    stocks.map(({productId, stock}) => ({
      productId,
      stock: remainingStockByProductId.get(productId) ?? stock,
    }))
  )
}
export { reserveStock};
import type { CartItem } from './cart-item.ts';
import type { CustomerId } from './customer-id.ts';
import type { DomainEvent } from './domain-event.ts';
import type { Order } from './order.ts';
import type { OrderId } from './order-id.ts';

// 8.4.3 ドメインサービス経由での生成: OrderEvent
const OrderRequested = {
  eventName: 'OrderRequested' as const,
} as const;

type OrderRequested = DomainEvent<
  OrderId,
  typeof Order.aggregateName,
  typeof OrderRequested.eventName,
  { customerId: CustomerId; items: ReadonlyArray<CartItem> }
>;

type OrderEvent = OrderRequested;

export { OrderRequested };
export type { OrderEvent };

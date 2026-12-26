import * as R from 'remeda';

import { Aggregate } from './aggregate.ts';
import type { Brand } from './brand.ts';
import type { CartItem } from './cart-item.ts';
import type { CustomerId } from './customer-id.ts';
import { DomainEvent } from './domain-event.ts';
import { OrderRequested } from './order-event.ts';
import type { OrderId } from './order-id.ts';

const aggregateName = 'Order';

interface OrderNotBranded extends Aggregate<OrderId> {
  readonly customerId: CustomerId;
  readonly items: ReadonlyArray<CartItem>;
};


type Order = OrderNotBranded & Brand<typeof aggregateName>;

const create = (
  aggregateId: OrderId,
  sequenceNumber: number,
  customerId: CustomerId,
  items: ReadonlyArray<CartItem>,
): Order => {
  const notBranded: OrderNotBranded = {
    aggregateId,
    sequenceNumber,
    customerId,
    items
  };
  return notBranded as Order;
};


const generate = (
  customerId: CustomerId,
  items: ReadonlyArray<CartItem>,
  generateOrderId: () => OrderId,
): Order => create(generateOrderId(), Aggregate.InitialSequenceNumber, customerId, items);


const request = (aggregate: Order): [Order, OrderRequested] => {
  const order = {
    ...aggregate,
    sequenceNumber: Aggregate.incrementSequenceNumber(aggregate.sequenceNumber),
  };

  const orderRequested = R.pipe(
    order,
    DomainEvent.generate(Order.aggregateName, OrderRequested.eventName, {
      customerId: order.customerId,
      items: order.items
    }),
  );

  return [order, orderRequested];
};

const Order = {
  aggregateName,
  create,
  generate,
  request,
} as const;

export { Order };

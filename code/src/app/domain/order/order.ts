import * as R from 'remeda';
import { z } from 'zod';

import { Aggregate } from '../aggregate.ts';
import { CartItem } from '../cart/cart-item.ts';
import { CustomerId } from '../customer/customer-id.ts';
import { DomainEvent } from '../domain-event.ts';
import { OrderRequested } from './order-event.ts';
import { OrderId } from './order-id.ts';

const aggregateName = 'Order';

const schema = Aggregate.makeBrandedSchema(
  OrderId.schema,
  z.object({
    customerId: CustomerId.schema,
    items: z.array(CartItem.schema).readonly(),
  }),
  aggregateName,
  { id: aggregateName, description: '注文' },
);

type OrderInput = z.input<typeof schema>;
type Order = z.output<typeof schema>;

const parse = (value: OrderInput): Order => schema.parse(value);

const generate = (
  customerId: CustomerId,
  items: ReadonlyArray<CartItem>,
  generateOrderId: () => OrderId,
): Order =>
  parse({
    aggregateId: generateOrderId(),
    sequenceNumber: Aggregate.InitialSequenceNumber,
    customerId,
    items,
  });


const request = (aggregate: Order): [Order, OrderRequested] => {
  const order = parse({
    ...aggregate,
    sequenceNumber: Aggregate.incrementSequenceNumber(aggregate.sequenceNumber),
  });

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
  schema,
  parse,
  generate,
  request,
} as const;

export { Order };

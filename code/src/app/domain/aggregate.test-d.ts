import { expectTypeOf, it } from 'vitest';
import { z } from 'zod';

import { Aggregate } from './aggregate.ts';
import { CartItem } from './cart/cart-item.ts';
import { CustomerId } from './customer/customer-id.ts';
import { Price } from './product/price.ts';
import { ProductId } from './product/product-id.ts';
import { Quantity } from './cart/quantity.ts';

interface CartNotBranded extends Aggregate<CustomerId> {
  readonly cartItems: ReadonlyArray<CartItem>;
}

it('makeSchema から推論した型が、手書きの集約の型と一致する', () => {
  const schema = Aggregate.makeSchema(
    CustomerId.schema,
    z.object({ cartItems: z.array(CartItem.schema).readonly() }),
    { id: 'Cart' },
  );

  const cart = schema.parse({
    aggregateId: CustomerId.generate(),
    sequenceNumber: 1,
    cartItems: [
      {
        productId: ProductId.generate(),
        quantity: Quantity.parse(1),
        price: Price.parse(1_000),
      },
    ],
  });

  expectTypeOf<typeof cart>().toEqualTypeOf<CartNotBranded>();
});

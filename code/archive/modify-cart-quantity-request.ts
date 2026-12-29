import { z } from 'zod';

import { CartItem } from '../cart-item.ts';
import { CustomerId } from '../customer-id.ts';
import type { Price } from '../price.ts';
import { ProductId } from '../product-id.ts';

const schema = z.object({
  customerId: CustomerId.schema,
  productId: ProductId.schema,
  quantity: z.int().min(1).max(2).meta({
    example: 2,
    description: '数量',
  }),
}).readonly().meta({
  description: 'カートの数量変更リクエスト'
});


type ModifyCartQuantityRequest = z.output<typeof schema>;

const toCartItem = 
  (price: Price) => 
  (req: ModifyCartQuantityRequest): CartItem => {
    const { productId, quantity} = req;
    return CartItem.parse({
      productId,
      price,
      quantity,
    });
  };

const ModifyCartQuantityRequest = {
  schema,
  toCartItem,
} as const;

export { ModifyCartQuantityRequest };

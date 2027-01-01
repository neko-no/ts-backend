import type { Cart } from '../../../domain/cart/cart.ts';
import type { CustomerId } from '../../../domain/customer/customer-id.ts';

type GetCart =  (customerId: CustomerId) => Promise<Cart>;

export type { GetCart };

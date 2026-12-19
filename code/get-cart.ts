import { Cart } from './cart.ts';
import type { FindCartById } from './cart-repository.ts';
import type { CustomerId } from './customer-id.ts';

type GetCart = (customerId: CustomerId) => Promise<Cart>;

const create = 
  (findCartById: FindCartById): GetCart => 
  (customerId) => findCartById(customerId).unwrapOr(Cart.init(customerId));


const GetCart = {
  create
} as const;

export { GetCart };
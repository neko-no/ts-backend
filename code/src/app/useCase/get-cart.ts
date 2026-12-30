import { Cart } from '../domain/cart/cart.ts';
import type { FindCartById } from '../port/secondary/persistence/cart-repository.ts';
import type { CustomerId } from '../domain/customer/customer-id.ts';

type GetCart = (customerId: CustomerId) => Promise<Cart>;

const create = 
  (findCartById: FindCartById): GetCart => 
  (customerId) => findCartById(customerId).unwrapOr(Cart.init(customerId));


const GetCart = {
  create
} as const;

export { GetCart };
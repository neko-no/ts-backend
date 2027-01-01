import { Cart } from '../domain/cart/cart.ts';
import type { GetCart } from '../port/primary/shopping/get-cart.ts';
import { FindCartById } from '../port/secondary/persistence/cart-repository.ts';

const create = 
  (findCartById: FindCartById): GetCart => 
  (customerId) => findCartById(customerId).unwrapOr(Cart.init(customerId));

create.inject = [FindCartById.token] as const;

const GetCartUseCase = {
  create
} as const;

export { GetCartUseCase };
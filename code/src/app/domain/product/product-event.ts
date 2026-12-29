import type { DomainEvent } from '../domain-event.ts';
import type { Product } from './product.ts';
import type { ProductId } from './product-id.ts';

const ProductRegistered = {
  eventName: 'ProductRegistered' as const,
} as const;

type ProductRegistered = DomainEvent<
  ProductId,
  typeof Product.aggregateName,
  typeof ProductRegistered.eventName,
  { product: Product }
>;

type ProductEvent = ProductRegistered;

export { ProductRegistered };
export type { ProductEvent };

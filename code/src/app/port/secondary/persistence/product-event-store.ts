import type { Product } from '../../../domain/product/product.ts';
import type { ProductEvent } from '../../../domain/product/product-event.ts';
import type { ProductNameDuplicatedError } from '../../../domain/product/product-name-duplicated-error.ts';
import type { StoreEvent } from './store-event.ts';

type StoreProductEvent<DE extends ProductEvent = ProductEvent> = StoreEvent<Product, DE, ProductNameDuplicatedError>;

const StoreProductEvent = {
  token: 'StoreProductEvent',
} as const;

export { StoreProductEvent };
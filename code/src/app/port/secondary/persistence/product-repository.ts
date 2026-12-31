import type { Product } from '../../../domain/product/product.ts';
import type { ProductNotFoundError } from '../../../domain/product/product-not-found-error.ts';
import type { FindById } from './repository.ts';

// (aggregateId: ProductId): ResultAsync<Product, ProductNotFoundError>
type FindProductById = FindById<Product, ProductNotFoundError>;

const FindProductById = {
  token: 'FindProductById',
} as const ;


export { FindProductById };

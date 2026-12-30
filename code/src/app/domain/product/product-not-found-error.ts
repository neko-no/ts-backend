import type { ApplicationError } from '../../util/application-error.ts';
import type { ProductId } from './product-id.ts';

const kind = 'ProductNotFoundError';

interface ProductNotFoundError extends ApplicationError<typeof kind> {
  readonly productId: ProductId;
}

const create = (productId: ProductId): ProductNotFoundError => ({
  kind,
  message: `商品が見つかりませんでした: ${productId}`,
  productId,
});

const ProductNotFoundError = {
  kind,
  create,
} as const;

export { ProductNotFoundError };

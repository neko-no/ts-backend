import type { ApplicationError } from '../../util/application-error.ts';
import type { ProductId } from './product-id.ts';
import type { ProductName } from './product-name.ts';

const kind = 'ProductNameDuplicatedError';

interface ProductNameDuplicatedError extends ApplicationError<typeof kind> {
  readonly productId: ProductId;
  readonly productName: ProductName;
}

const create = (
  productId: ProductId,
  productName: ProductName,
): ProductNameDuplicatedError => ({
  kind,
  message: `同じ名前の商品が既に存在します: ${productName} (ID: ${productId})`,
  productId,
  productName,
});

const ProductNameDuplicatedError = {
  kind,
  create,
} as const;

export { ProductNameDuplicatedError };

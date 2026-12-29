import type { ApplicationError } from '../../util/application-error.ts';
import type { CustomerId } from '../customer/customer-id.ts';
import type { ProductId } from '../product/product-id.ts';


const kind = 'CartItemNotFoundError';

interface CartItemNotFoundError extends ApplicationError<typeof kind> {
  readonly customerId: CustomerId;
  readonly productId: ProductId;
};

const create = (
  customerId: CustomerId,
  productId: ProductId
): CartItemNotFoundError => ({
  kind,
  message: `カート項目が見つかりませんでした: ${customerId}`,
  customerId,
  productId
});

const CartItemNotFoundError = {
  kind,
  create,
} as const;

export { CartItemNotFoundError};
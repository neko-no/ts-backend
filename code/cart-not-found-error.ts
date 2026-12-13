import type { ApplicationError } from './application-error.ts';
import type { CustomerId } from './customer-id.ts';

const kind = 'CartNotFoundError';

interface CartNotFoundError extends ApplicationError<typeof kind>{
  readonly customerId: CustomerId;
};


const create = (customerId: CustomerId): CartNotFoundError => ({
  kind,
  message: `カートが見つかりませんでした: ${customerId}`,
  customerId,
});

const CartNotFoundError = {
  kind,
  create
} as const;

export { CartNotFoundError };

import type { ApplicationError } from '../../util/application-error.ts';
import type { CartZodError } from './cart.ts';

const kind = 'CartInvariantViolationError';

interface CartInvariantViolationError extends ApplicationError<typeof kind> {
  readonly error: CartZodError;
}

const create = (error: CartZodError): CartInvariantViolationError => ({
  kind,
  message: error.message,
  error,
});

const CartInvariantViolationError = {
  kind,
  create,
} as const;

export { CartInvariantViolationError };

import type { ApplicationError } from '../../util/application-error.ts';
import type { ProductZodError } from './product.ts';

const kind = 'ProductInvariantViolationError';

interface ProductInvariantViolationError extends ApplicationError<typeof kind> {
  readonly error: ProductZodError;
}

const create = (error: ProductZodError): ProductInvariantViolationError => ({
  kind,
  message: error.message,
  error,
});

const ProductInvariantViolationError = {
  kind,
  create,
} as const;

export { ProductInvariantViolationError };

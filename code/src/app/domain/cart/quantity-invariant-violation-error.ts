import type { ApplicationError } from '../../util/application-error.ts';
import type { QuantityZodError } from './quantity.ts';

const kind = 'QuantityInvariantViolationError';

interface QuantityInvariantViolationError extends ApplicationError<typeof kind>{
  error: QuantityZodError;
};

const create = (error: QuantityZodError): QuantityInvariantViolationError => ({
  kind,
  message: error.message,
  error,
});

const QuantityInvariantViolationError = {
  kind,
  create,
} as const 


export { QuantityInvariantViolationError } ;
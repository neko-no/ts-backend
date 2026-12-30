import type { ApplicationError } from '../../../../app/util/application-error.ts';
import type { RegisterProductArgsZodError } from './register-product-handler.ts';

const kind = 'RegisterProductValidateError';

interface RegisterProductValidateError extends ApplicationError<typeof kind>{
  error: RegisterProductArgsZodError;
};


const create = (
  error: RegisterProductArgsZodError,
): RegisterProductValidateError => ({
  kind,
  message: error.message,
  error,
});

const RegisterProductValidateError = {
  kind,
  create
} as const;

export { RegisterProductValidateError };
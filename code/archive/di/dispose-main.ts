import { createChildInjector, createRootInjector } from './dispose-injector.ts';
import { PrintResponse } from './print-response.ts';

const rootInjector = createRootInjector();
const childInjector = createChildInjector(rootInjector);

const printResponse = childInjector.injectFunction(PrintResponse.create);

try {
  await printResponse('--- Response Start ---', '--- Response End ---');
} finally {
  await rootInjector.dispose();
}

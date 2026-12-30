import { createAppInjector } from './injector.ts';
import { PrintResponse } from './print-response.ts';


const injector = createAppInjector();

const printResponse = injector.injectFunction(PrintResponse.create);

await printResponse('--- Response Start ---','--- Response End ---');

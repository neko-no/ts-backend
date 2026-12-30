import * as R from 'remeda';
import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';

import { RegisterProductHandler } from '../../../../adapter/primary/management/cli/register-product-handler.ts';
import { ValidatedEnv } from '../../validated-env.ts';
import { ManagementPortInjector } from '../injector.ts';
import { execute } from './execute.ts';

const argv = yargs(hideBin(process.argv)).strict().demandOption('name').demandOption('price').string('name').number('price').parseSync();

const env = ValidatedEnv.parse(process.env);
const [rootInjector, managementPortInjector] = ManagementPortInjector.create(env);
const handler = managementPortInjector.injectFunction(RegisterProductHandler.create);

await R.pipe(argv, execute(handler, rootInjector));

import * as R from 'remeda';
import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';

import { RegisterProductHandler } from '../../../../adapter/primary/management/cli/register-product-handler.ts';
import { ProductRepositoryOnMemory } from '../../../../adapter/secondary/persistence/memory/in-memory-product-repository.ts';
import { RegisterProductUseCase } from '../../../../app/useCase/register-product.ts';
import { execute } from './execute.ts';


const productRepository = ProductRepositoryOnMemory.create();
const registerProduct = RegisterProductUseCase.create(productRepository.store);
const registerProductHandler = RegisterProductHandler.create(registerProduct);

const argv = yargs(hideBin(process.argv)).strict().demandOption('name').demandOption('price').string('name').number('price').parseSync();


await R.pipe(argv, execute(registerProductHandler));
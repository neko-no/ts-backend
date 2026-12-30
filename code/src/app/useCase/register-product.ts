import { Product } from '../domain/product/product.ts';
import { ProductId } from '../domain/product/product-id.ts';
import type { RegisterProduct } from '../port/primary/management/register-product.ts';
import { StoreProductEvent } from '../port/secondary/persistence/product-event-store.ts';

const create = (storeProductEvent: StoreProductEvent): RegisterProduct => 
  (name, price) =>
    Product.generate(name, price, ()=>ProductId.generate())
    .map(Product.register)
    .asyncAndThrough(([aggregate, event])=>storeProductEvent(event, aggregate))
    .map(([, event])=> event);


create.inject = [StoreProductEvent.token] as const;

const RegisterProductUseCase = {
  create,
} as const;

export { RegisterProductUseCase };
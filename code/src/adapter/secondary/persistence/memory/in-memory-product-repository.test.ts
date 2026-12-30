import * as fc from 'fast-check';
import { assert, describe, expect, it } from 'vitest';

import { Price } from '../../../../app/domain/product/price.ts';
import { Product } from '../../../../app/domain/product/product.ts';
import type { ProductEvent } from '../../../../app/domain/product/product-event.ts';
import { ProductId } from '../../../../app/domain/product/product-id.ts';
import { ProductName } from '../../../../app/domain/product/product-name.ts';
import { RegisterProductUseCase } from '../../../../app/useCase/register-product.ts';
import { createStoreFn, ProductRepositoryOnMemory } from './in-memory-product-repository.ts';

const registerProduct = (name: string) =>
  Product.register(
    Product.parse({ aggregateId: ProductId.generate(), sequenceNumber: 0, name, price: 1_000 }),
  );

describe('ProductRepositoryOnMemory.findById', () => {
  it('保存した商品を、商品IDで取得できる', async () => {
    const repository = ProductRepositoryOnMemory.create();
    const [product, event] = registerProduct('Banana');
    assert((await repository.store(event, product)).isOk());

    const result = await repository.findById(product.aggregateId);

    assert(result.isOk());
    expect(result.value).toStrictEqual(product);
  });

  it('商品がなければ ProductNotFoundError になる', async () => {
    const productId = ProductId.generate();

    const result = await ProductRepositoryOnMemory.create().findById(productId);

    assert(result.isErr());
    expect(result.error).toMatchObject({ kind: 'ProductNotFoundError', productId });
  });
});

describe('ProductRepositoryOnMemory.store', () => {
  it('完了を待たずに続けて登録しても、各名前の最初の商品だけが残る', async () => {
    const names = fc.array(fc.constantFrom('Banana', 'Apple'), { minLength: 3, maxLength: 8 });

    await fc.assert(
      fc.asyncProperty(names, async (inputs) => {
        const repository = ProductRepositoryOnMemory.create();
        const entries = inputs.map((name, index) =>
          Product.register(
            Product.parse({
              aggregateId: ProductId.parse(`01KAN6MY2AJFPVGQATAS6CK9X${index}`),
              sequenceNumber: 0,
              name,
              price: 1_000 + index,
            }),
          ),
        );

        const results = await Promise.all(
          entries.map(([product, event]) => repository.store(event, product)),
        );

        for (const [index, [product]] of entries.entries()) {
          const first = inputs.indexOf(inputs[index]) === index;
          expect(results[index].isOk()).toBe(first);
          const found = await repository.findById(product.aggregateId);
          if (first) {
            assert(found.isOk());
            expect(found.value).toStrictEqual(product);
          } else {
            expect(found.isErr()).toBe(true);
          }
        }
      }),
      { seed: 947, numRuns: 20, examples: [[['Banana', 'Apple', 'Banana']]] },
    );
  });

  it('名前が違えば、どちらの商品も保存する', async () => {
    const repository = ProductRepositoryOnMemory.create();
    const [banana, bananaRegistered] = registerProduct('Banana');
    const [apple, appleRegistered] = registerProduct('Apple');

    assert((await repository.store(bananaRegistered, banana)).isOk());
    assert((await repository.store(appleRegistered, apple)).isOk());

    expect((await repository.findById(banana.aggregateId)).isOk()).toBe(true);
    expect((await repository.findById(apple.aggregateId)).isOk()).toBe(true);
  });

  it('同じ名前の商品があれば ProductNameDuplicatedError になり、保存しない', async () => {
    const repository = ProductRepositoryOnMemory.create();
    const [first, firstRegistered] = registerProduct('Banana');
    const [second, secondRegistered] = registerProduct('Banana');
    assert((await repository.store(firstRegistered, first)).isOk());

    const result = await repository.store(secondRegistered, second);

    assert(result.isErr());
    expect(result.error).toMatchObject({
      kind: 'ProductNameDuplicatedError',
      productId: second.aggregateId,
      productName: 'Banana',
    });
    expect((await repository.findById(second.aggregateId)).isErr()).toBe(true);
    expect((await repository.findById(first.aggregateId)).isOk()).toBe(true);
  });
});

describe('ProductRepositoryOnMemory.create', () => {
  it('渡した初期データを使い、保存しても元の配列と Map は変えない', async () => {
    const [banana] = registerProduct('Banana');
    const [apple, appleRegistered] = registerProduct('Apple');
    const initialEvents: ProductEvent[] = [];
    const initialAggregates = new Map([[banana.aggregateId, banana]]);
    const repository = ProductRepositoryOnMemory.create(initialEvents, initialAggregates);

    expect((await repository.findById(banana.aggregateId)).isOk()).toBe(true);
    assert((await repository.store(appleRegistered, apple)).isOk());

    expect(initialEvents).toStrictEqual([]);
    expect([...initialAggregates.keys()]).toStrictEqual([banana.aggregateId]);
  });
});

describe('RegisterProductUseCase と組み合わせたとき', () => {
  it('同じ名前で2回登録すると、2回目が ProductNameDuplicatedError になる', async () => {
    const register = RegisterProductUseCase.create(ProductRepositoryOnMemory.create().store);
    const name = ProductName.parse('Banana');
    const price = Price.parse(1_000);

    const first = await register(name, price);
    const second = await register(name, price);

    assert(first.isOk());
    expect(first.value.eventName).toBe('ProductRegistered');
    assert(second.isErr());
    expect(second.error.kind).toBe('ProductNameDuplicatedError');
  });
});

describe('createStoreFn', () => {
  it('登録できたときだけ、イベントを保存する', async () => {
    const events: ProductEvent[] = [];
    const store = createStoreFn(events, new Map());
    const [banana, bananaEvent] = registerProduct('Banana');
    const [duplicated, duplicatedEvent] = registerProduct('Banana');
    const [apple, appleEvent] = registerProduct('Apple');

    assert((await store(bananaEvent, banana)).isOk());
    assert((await store(duplicatedEvent, duplicated)).isErr());
    assert((await store(appleEvent, apple)).isOk());

    expect(events).toStrictEqual([bananaEvent, appleEvent]);
  });
});

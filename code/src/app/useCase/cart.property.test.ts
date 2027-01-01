import * as fc from 'fast-check';
import { expect, it } from 'vitest';

import { CartRepository } from '../../adapter/secondary/persistence/memory/in-memory-cart-repository.ts';
import { ProductRepositoryOnMemory } from '../../adapter/secondary/persistence/memory/in-memory-product-repository.ts';
import { Quantity } from '../domain/cart/quantity.ts';
import { CustomerId } from '../domain/customer/customer-id.ts';
import { Product } from '../domain/product/product.ts';
import { ProductId } from '../domain/product/product-id.ts';
import { AddCartItemUseCase } from './add-cart-item.ts';
import { ClearCartUseCase } from './clear-cart.ts';
import { GetCartUseCase } from './get-cart.ts';
import { RemoveCartItemUseCase } from './remove-cart-item.ts';

const customers = ['A', 'B', 'C'].map(c => CustomerId.parse('01ARZ3NDEKTSV4RRFFQ69G5FA' + c));
const ids = [...'0123456789ABCD'].map(c => ProductId.parse('01ARZ3NDEKTSV4RRFFQ69G5FB' + c));
// 最後のIDだけは未登録にする。
const prices = [100, 101, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 9990, 10000];
const catalog = new Map(prices.map((price, i) => [ids[i], Product.parse({
  aggregateId: ids[i], sequenceNumber: 1, name: '商品' + i, price,
})]));

type Step = {
  op: 'add' | 'remove' | 'clear' | 'get';
  customer: CustomerId;
  index: number;
  quantity: number;
};

const customer = fc.constantFrom(...customers);
const single = fc.record({
  customer,
  op: fc.constantFrom('add', 'add', 'add', 'remove', 'clear', 'get'),
  index: fc.integer({ min: 0, max: ids.length - 1 }),
  quantity: fc.integer({ min: 1, max: 10 }),
}).map((step): Step[] => [step]);

// 単発の操作に、同じ顧客が上限付近まで買う操作列を混ぜる。
const burst = fc.tuple(customer, fc.shuffledSubarray(
  Array.from({ length: 11 }, (_, i) => i), { minLength: 11 },
), fc.integer({ min: 0, max: 3 })).map(([customer, indices, mode]) => {
  const add = (index: number, quantity: number): Step => ({ op: 'add', customer, index, quantity });
  switch (mode) {
    case 0: return indices.map(i => add(i, 1));
    case 1: return [add(indices[0], 10), add(indices[0], 1)];
    case 2: return [...indices.slice(0, 3).map(i => add(i, 10)), add(indices[3], 1)];
    default: return [add(11, 10), add(1, 1)];
  }
});
const steps = fc.array(fc.oneof({ weight: 5, arbitrary: single }, burst), {
  minLength: 12, maxLength: 32,
}).map(groups => groups.flat());

type State = { sequenceNumber: number; items: Map<number, number> };

const predict = ({ op, index, quantity }: Step, state: State) => {
  const { items } = state;
  const productId = ids[index];
  if (op === 'add') {
    if (!catalog.has(productId)) return { kind: 'ProductNotFoundError' };
    const next = (items.get(index) ?? 0) + quantity;
    if (next > 10) return { kind: 'QuantityInvariantViolationError' };

    const candidate = new Map(items).set(index, next);
    let count = 0;
    let amount = 0;
    for (const [i, n] of candidate) {
      count += n;
      amount += prices[i] * n;
    }
    const limits = [
      ...(candidate.size > 10 ? ['項目数'] : []),
      ...(count > 30 ? ['総数'] : []),
      ...(amount > 100_000 ? ['総額'] : []),
    ];
    if (limits.length) return { kind: 'CartInvariantViolationError', limits };

    const eventName = items.has(index) ? 'CartItemUpdated' : 'CartItemAdded';
    items.set(index, next);
    return { eventName, payload: { cartItem: { productId, quantity: next, price: prices[index] } } };
  }
  if (!state.sequenceNumber) return { kind: 'CartNotFoundError' };
  if (op === 'remove') {
    if (!items.delete(index)) return { kind: 'CartItemNotFoundError' };
    return { eventName: 'CartItemRemoved', payload: { productId } };
  }
  items.clear();
  return { eventName: 'CartCleared', payload: { reason: 'OnManual' } };
};

it('操作のたびに全顧客のカートがモデルと一致し、失敗しても保存状態が変わらない', async () => {
  const counts = new Map<string, number>();
  const record = (key: string) => counts.set(key, (counts.get(key) ?? 0) + 1);

  await fc.assert(fc.asyncProperty(steps, async sequence => {
    const carts = CartRepository.create();
    const products = ProductRepositoryOnMemory.create([], catalog);
    const add = AddCartItemUseCase.create(products.findById, carts.findById, carts.store);
    const remove = RemoveCartItemUseCase.create(carts.findById, carts.store);
    const clear = ClearCartUseCase.create(carts.findById, carts.store);
    const get = GetCartUseCase.create(carts.findById);
    const model = new Map<CustomerId, State>(customers.map(id => [id, {
      sequenceNumber: 0, items: new Map(),
    }]));

    for (const step of sequence) {
      const { customer, op, index, quantity } = step;
      if (op !== 'get') {
        const state = model.get(customer)!;
        const expected = predict(step, state);
        const result = op === 'add' ? await add(customer, ids[index], Quantity.parse(quantity))
          : op === 'remove' ? await remove(customer, ids[index]) : await clear(customer);
        if (expected.kind) {
          const error = result._unsafeUnwrapErr();
          expect(error.kind).toBe(expected.kind);
          record(expected.limits?.join('+') ?? error.kind);
        } else {
          const event = result._unsafeUnwrap();
          expect(event).toMatchObject({
            ...expected, aggregateId: customer, sequenceNumber: ++state.sequenceNumber,
          });
          record(event.eventName);
        }
      } else {
        record('取得');
      }

      // 取得だけでは未保存と空のカートを区別できないため、保存先も調べる。
      for (const [aggregateId, { items, sequenceNumber }] of model) {
        const expected = {
          aggregateId, sequenceNumber,
          cartItems: [...items].map(([i, quantity]) => ({ productId: ids[i], price: prices[i], quantity })),
        };
        expect(await get(aggregateId)).toStrictEqual(expected);
        const stored = await carts.findById(aggregateId);
        if (sequenceNumber === 0) expect(stored.isErr()).toBe(true);
        else expect(stored._unsafeUnwrap()).toStrictEqual(expected);
      }
    }
  }), { seed: 7424, numRuns: 60 });

  // 生成した操作で、成功と各エラーがどれも実際に起きていることを確かめる
  for (const key of ['取得', 'CartItemAdded', 'CartItemUpdated', 'CartItemRemoved', 'CartCleared',
    'CartNotFoundError', 'ProductNotFoundError', 'CartItemNotFoundError',
    'QuantityInvariantViolationError', '項目数', '総数', '総額']) {
    expect(counts.get(key), key).toBeTruthy();
  }
});

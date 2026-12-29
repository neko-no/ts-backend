import { err, ok, Result } from 'neverthrow';
import * as R from 'remeda';
import { z } from 'zod';

import { Aggregate } from '../aggregate.ts';
import type { CartClearReason } from './cart-clear-reason.ts';
import { CartCleared, CartItemAdded, CartItemRemoved, CartItemUpdated } from './cart-event.ts';
import { CartInvariantViolationError } from './cart-invariant-violation-error.ts';
import { CartItem } from './cart-item.ts';
import { CartItemNotFoundError } from './cart-item-not-found-error.ts';
import { CustomerId } from '../customer/customer-id.ts';
import { DomainEvent } from '../domain-event.ts';
import { ProductId } from '../product/product-id.ts';
import type { QuantityInvariantViolationError } from './quantity-invariant-violation-error.ts';
import { createFromZod } from '../../util/result.ts';


const aggregateName = 'Cart';

const schema = Aggregate.makeBrandedSchema(
  CustomerId.schema,
  z.object({ cartItems: z.array(CartItem.schema).readonly() }),
  aggregateName,
  { id: aggregateName, description: 'カート' },
);

type CartInput = z.input<typeof schema>;
type Cart = z.output<typeof schema>;
type CartZodError = z.ZodError<Cart>;


// エンティティの生成
const ItemsLimit = 10;
const TotalQuantityLimit = 30;
const TotalPriceLimit = 100_000;


const countItems = (cart: Cart): number => {
  const { cartItems } = cart;
  return cartItems.length;
};

const withinItemsLimit = (cart: Cart): boolean => countItems(cart) <= ItemsLimit;

const calculateTotalQuantity = (cart: Cart): number => {
  const { cartItems } = cart;
  return cartItems.reduce((acc, item) => acc + item.quantity, 0);
};

const withinTotalQuantityLimit = (cart: Cart): boolean => calculateTotalQuantity(cart) <= TotalQuantityLimit;

const calculateTotalPrice = (cart: Cart): number => {
  const { cartItems } = cart;
  return cartItems.reduce((acc, item) => acc + CartItem.calculateTotal(item), 0); 
};

const withinTotalPriceLimit = (cart: Cart): boolean => calculateTotalPrice(cart) <= TotalPriceLimit;

// 検証関数が Cart 型を使うので、スキーマを定義した後で不変条件を足す
const schemaWithRefinements = schema
  .refine(withinItemsLimit, `カート項目数が${ItemsLimit.toString()}を上回っています`)
  .refine(withinTotalQuantityLimit, `総数が${TotalQuantityLimit.toString()}を上回っています`)
  .refine(withinTotalPriceLimit, `総額が${TotalPriceLimit.toString()}を上回っています`);

const parse = (value: CartInput): Cart => schemaWithRefinements.parse(value);

const safeParse = (value: CartInput): Result<Cart, CartInvariantViolationError> =>
  R.pipe(
    schemaWithRefinements.safeParse(value),
    createFromZod(CartInvariantViolationError.create),
  );

const init = (aggregateId: CustomerId): Cart =>
  parse({
    aggregateId,
    sequenceNumber: Aggregate.InitialSequenceNumber,
    cartItems: [],
  });


// 振る舞いの実装
const addCartItem =
  (targetCartItem: CartItem) =>
  (cart: Cart): Result<
    [Cart, CartItemAdded | CartItemUpdated],
    QuantityInvariantViolationError | CartInvariantViolationError
  > => {
    const { aggregateId, sequenceNumber, cartItems } = cart;

    const updateTargetIndex = R.findIndex(cartItems, (cartItem) => ProductId.equals(cartItem.productId, targetCartItem.productId));

    // カートにない商品: 末尾に追加する
    if (updateTargetIndex === -1) {
      return safeParse({
        aggregateId,
        sequenceNumber: Aggregate.incrementSequenceNumber(sequenceNumber),
        cartItems: [...cartItems, targetCartItem],
      }).map((aggregate) => {
        const event = R.pipe(
          aggregate,
          DomainEvent.generate(aggregateName, CartItemAdded.eventName, { cartItem: targetCartItem }),
        );

        return [aggregate, event];
      });
    }

    // カートにある商品: 数量を加算する（数量の上限を超えると err になる）
    const updatedCartItems = Result.combine(
      cartItems.map((cartItem, index) =>
        updateTargetIndex === index
          ? R.pipe(cartItem, CartItem.add(targetCartItem.quantity, targetCartItem.price))
          : ok(cartItem),
      ),
    );

    return updatedCartItems
      .andThen((updated) =>
        safeParse({
          aggregateId,
          sequenceNumber: Aggregate.incrementSequenceNumber(sequenceNumber),
          cartItems: updated,
        }),
      )
      .map((aggregate) => {
        const event = R.pipe(
          aggregate,
          DomainEvent.generate(aggregateName, CartItemUpdated.eventName, { cartItem: aggregate.cartItems[updateTargetIndex]! }),
        );

        return [aggregate, event];
      });
  };

const removeCartItem = 
  (productId: ProductId) => 
  (cart: Cart): Result<[Cart, CartItemRemoved], CartItemNotFoundError> => {
    const { aggregateId, sequenceNumber, cartItems} = cart;

    const removedCartItems = cartItems.filter(
      (cartItem) => !ProductId.equals(cartItem.productId, productId),
    )

    if (cartItems.length === removedCartItems.length) {
      return  err(CartItemNotFoundError.create(aggregateId, productId));
    }

    const aggregate = parse({
      aggregateId,
      sequenceNumber: Aggregate.incrementSequenceNumber(sequenceNumber),
      cartItems: removedCartItems,
    });

    const event = R.pipe(
      aggregate,
      DomainEvent.generate(aggregateName, CartItemRemoved.eventName, { productId })
    );

    return ok([aggregate, event]);
  }


const clear = 
  (reason: CartClearReason) =>
  (cart: Cart): [Cart, CartCleared] => {
    const { aggregateId, sequenceNumber } = cart;
    const aggregate = parse({
      aggregateId,
      sequenceNumber: Aggregate.incrementSequenceNumber(sequenceNumber),
      cartItems: [],
    });

    const event = R.pipe(
      aggregate,
      DomainEvent.generate(aggregateName, CartCleared.eventName, { reason })
    )

    return [aggregate, event];
  }

const Cart = {
  aggregateName,
  schema: schemaWithRefinements,
  parse,
  safeParse,
  init,
  addCartItem,
  removeCartItem,
  clear,
} as const;

export { Cart };
export type { CartZodError };

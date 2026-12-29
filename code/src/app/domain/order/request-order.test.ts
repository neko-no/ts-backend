import { describe, expect, it } from 'vitest';

import { Cart } from '../cart/cart.ts';
import { CartItem } from '../cart/cart-item.ts';
import { CustomerId } from '../customer/customer-id.ts';
import { OrderId } from './order-id.ts';
import { Price } from '../product/price.ts';
import { Product } from '../product/product.ts';
import { ProductId } from '../product/product-id.ts';
import { Quantity } from '../cart/quantity.ts';
import { requestOrder } from './request-order.ts';

const createItem = (productId: ProductId, quantity: number, price: number): CartItem => CartItem.parse({
  productId,
  quantity: Quantity.parse(quantity),
  price: Price.parse(price),
});

const createProduct = (productId: ProductId, price: number): Product =>
  Product.parse({ aggregateId: productId, sequenceNumber: 0, name: '商品', price: Price.parse(price) });

// カートに入れた後、A は 1,000円 → 1,200円、B は 500円 → 800円 に値上がりした状況。
// 商品一覧は順番を変え、カートにない商品も混ぜる。
const setup = () => {
  const productIdA = ProductId.generate();
  const productIdB = ProductId.generate();
  const cart = Cart.parse({
    aggregateId: CustomerId.generate(),
    sequenceNumber: 5,
    cartItems: [createItem(productIdA, 2, 1_000), createItem(productIdB, 3, 500)],
  });
  const productA = createProduct(productIdA, 1_200);
  const productB = createProduct(productIdB, 800);
  const products = [createProduct(ProductId.generate(), 300), productB, productA];
  const expectedItems = [createItem(productIdA, 2, 1_200), createItem(productIdB, 3, 800)];
  return { cart, productA, products, expectedItems };
};

describe('requestOrder', () => {
  it('各項目に最新の価格を適用して注文を作り、OrderRequested を返す', () => {
    const { cart, products, expectedItems } = setup();
    const orderId = OrderId.generate();

    const [order, orderRequested] = requestOrder(cart, products, () => orderId);

    expect(order).toStrictEqual({
      aggregateId: orderId,
      sequenceNumber: 1,
      customerId: cart.aggregateId,
      items: expectedItems,
    });
    expect(orderRequested).toMatchObject({
      eventName: 'OrderRequested',
      aggregateName: 'Order',
      aggregateId: orderId,
      sequenceNumber: 1,
    });
    expect(orderRequested.payload).toStrictEqual({
      customerId: cart.aggregateId,
      items: expectedItems,
    });
  });

  it('カートを空にし、理由が OnOrder の CartCleared を返す', () => {
    const { cart, products } = setup();

    const [, , newCart, cartCleared] = requestOrder(cart, products);

    expect(newCart).toStrictEqual({
      aggregateId: cart.aggregateId,
      sequenceNumber: 6,
      cartItems: [],
    });
    expect(cartCleared).toMatchObject({
      eventName: 'CartCleared',
      aggregateName: 'Cart',
      aggregateId: cart.aggregateId,
      sequenceNumber: 6,
    });
    expect(cartCleared.payload).toStrictEqual({ reason: 'OnOrder' });
  });

  it('一部の商品だけが商品一覧にない場合も、例外になる', () => {
    const { cart, productA } = setup();

    expect(() => requestOrder(cart, [productA])).toThrow('価格を適用する商品が見つかりません');
  });
});

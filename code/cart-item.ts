import { z } from 'zod';

import { ProductId } from './product-id.ts';
import { Quantity, type QuantityZodError } from './quantity.ts';
import { Price } from './price.ts';


const name = 'CartItem';

const schema = z.object({
  productId: ProductId.schema,
  price: Price.schema,
  quantity: Quantity.schema,
}).readonly().brand(name).meta({
  id: name,
  description: 'カート項目',
});


type CartItemInput = z.input<typeof schema>;
type CartItem = z.output<typeof schema>;

const parse = (input: CartItemInput): CartItem => schema.parse(input);

const createSingleQuantity = (productId: ProductId, price: Price): CartItem => parse({productId, quantity:1, price});


const add =
  (quantity: Quantity, price: Price) => 
  (item: CartItem): CartItem | QuantityZodError => {
    const result = Quantity.safeParse(item.quantity + quantity);

    return result.success ? parse({...item, quantity: result.data, price}) : result.error;
  };


const identify = (x: CartItem, y: CartItem): boolean => ProductId.equals(x.productId, y.productId);


const calculateTotal = (item: CartItem): number => {
  const { price, quantity} = item;
  return price * quantity;
};


const CartItem = {
  name,
  schema,
  parse,
  identify,
  createSingleQuantity,
  add,
  calculateTotal
} as const;

export { CartItem };

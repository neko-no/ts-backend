import { ProductId } from './product-id.ts';
import { Quantity } from './quantity.ts';
import { Price } from './price.ts';

interface CartItem {
  readonly productId: ProductId;
  readonly quantity: Quantity;
  readonly price: Price;
}

const identify = (x: CartItem, y: CartItem): boolean => ProductId.equals(x.productId, y.productId);

// カートに商品を1つ追加する
const createSingleQuantity = (
  productId: ProductId,
  price: Price
): CartItem => ({
  productId,
  quantity: Quantity.valueOf(1),
  price
});

// カートの商品の個数を追加　(商品の値段が変わっているかもしれないので、値段も受け取る)
const add = 
  (quantity: Quantity, price: Price) => 
  (item: CartItem): CartItem => ({
    ...item,
    quantity: Quantity.valueOf(item.quantity + quantity),
    price,
  });


const calculateTotal = (item: CartItem): number => {
  const { price, quantity} = item;
  return price * quantity;
};


const CartItem = {
  identify,
  createSingleQuantity,
  add,
  calculateTotal
} as const;

export { CartItem };
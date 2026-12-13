interface Order {
  readonly orderId: string;
  readonly items: ReadonlyArray<
    Readonly<{
      productId: string;
      quantity: number;
    }>
  >;
}

export type { Order };

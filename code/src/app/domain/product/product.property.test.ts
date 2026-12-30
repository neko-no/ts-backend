import * as fc from 'fast-check';
import { assert, describe, expect, it } from 'vitest';

import { DomainEventId } from '../domain-event-id.ts';
import { Price } from './price.ts';
import { Product } from './product.ts';
import { ProductId } from './product-id.ts';
import { ProductName } from './product-name.ts';

// 期待する条件は、スキーマを使わずに書く（スキーマの誤りも見つけられるようにするため）
// 文字数は .length ではなくコードポイント単位で数える（Zod の min / max と同じ。絵文字も1文字）
const isValidName = (value: string): boolean => {
  const { length } = [...value];
  return length >= 1 && length <= 100;
};
const isValidPrice = (value: number): boolean =>
  Number.isInteger(value) && value >= 100 && value <= 10_000;
const isValidSequenceNumber = (value: number): boolean =>
  Number.isSafeInteger(value) && value >= 0;

const nameArb = fc.string({ unit: 'binary', minLength: 1, maxLength: 100 });
const priceArb = fc.integer({ min: 100, max: 10_000 });
const productArb = fc
  .record({
    aggregateId: fc.ulid(),
    // 上限の MAX_SAFE_INTEGER は register で 1 進められないので、別のテストで扱う
    sequenceNumber: fc.maxSafeNat().filter((n) => n < Number.MAX_SAFE_INTEGER),
    name: nameArb,
    price: priceArb,
  })
  .map((input) => Product.parse(input));

// 有効な値と無効な値が、どちらも十分に出るように混ぜる
const anyNumberArb = fc.oneof(
  fc.integer({ min: 90, max: 110 }),
  fc.integer({ min: 9_990, max: 10_010 }),
  fc.integer(),
  fc.double(),
  fc.double({ min: 100, max: 10_000, noNaN: true }), // 範囲内の小数
);
const nameOfLength = (minLength: number, maxLength: number) =>
  fc.string({ unit: 'binary', minLength, maxLength, size: 'max' });
const anyNameArb = fc.oneof(
  nameOfLength(0, 2),
  nameOfLength(99, 102),
  nameOfLength(0, 120),
);

describe('値オブジェクトの性質', () => {
  it('ProductName は、長さが 1〜100 のときだけ受け付ける', async () => {
    await fc.assert(
      fc.property(anyNameArb, (value) => {
        expect(ProductName.schema.safeParse(value).success).toBe(isValidName(value));
      }),
    );
  });

  it('Price は、100〜10,000 の整数のときだけ受け付ける', async () => {
    await fc.assert(
      fc.property(anyNumberArb, (value) => {
        expect(Price.schema.safeParse(value).success).toBe(isValidPrice(value));
      }),
    );
  });

  it('ProductId は、どの ULID も値を変えずに受け付ける', async () => {
    await fc.assert(
      fc.property(fc.ulid(), (value) => {
        expect(ProductId.parse(value)).toBe(value);
      }),
    );
  });
});

describe('ProductId が拒否する値の性質', () => {
  it('ULID の1文字だけを使えない文字に変えると、長さが同じでも拒否する', async () => {
    await fc.assert(
      fc.property(
        fc.ulid(),
        fc.nat({ max: 25 }),
        fc.constantFrom('I', 'L', 'O', 'U', '-', ' '),
        (ulid, index, char) => {
          const broken = ulid.slice(0, index) + char + ulid.slice(index + 1);

          expect(ProductId.schema.safeParse(broken).success).toBe(false);
        },
      ),
    );
  });

  it('先頭が 8 以上なら、表せる時刻の範囲を超えるので拒否する', async () => {
    await fc.assert(
      fc.property(fc.ulid(), fc.constantFrom('8', '9', 'A', 'Z'), (ulid, char) => {
        expect(ProductId.schema.safeParse(char + ulid.slice(1)).success).toBe(false);
      }),
    );
  });
});

describe('Product.safeParse の性質', () => {
  it('すべての属性が正しいときだけ ok になり、parse と結果が一致する', async () => {
    await fc.assert(
      fc.property(
        fc.ulid(),
        fc.oneof(fc.integer({ min: -3, max: 3 }), fc.double()),
        fc.oneof(nameArb, anyNameArb),
        fc.oneof(priceArb, anyNumberArb),
        (aggregateId, sequenceNumber, name, price) => {
          const input = { aggregateId, sequenceNumber, name, price };
          const invalidKeys = [
            ...(isValidSequenceNumber(sequenceNumber) ? [] : ['sequenceNumber']),
            ...(isValidName(name) ? [] : ['name']),
            ...(isValidPrice(price) ? [] : ['price']),
          ];

          const result = Product.safeParse(input);

          expect(result.isOk()).toBe(invalidKeys.length === 0);
          if (result.isOk()) {
            expect(result.value).toStrictEqual(input);
            expect(Product.parse(input)).toStrictEqual(input);
          } else {
            // 違反が複数あれば、すべての属性が報告される
            const reportedKeys = new Set(result.error.error.issues.map((issue) => issue.path[0]));
            expect(reportedKeys).toStrictEqual(new Set(invalidKeys));
            expect(() => Product.parse(input)).toThrow();
          }
        },
      ),
    );
  });
});

describe('Product.generate の性質', () => {
  it('正しい商品名と価格からは必ず成功し、渡した値がそのまま入る', async () => {
    await fc.assert(
      fc.property(fc.ulid(), nameArb, priceArb, (id, name, price) => {
        const result = Product.generate(
          ProductName.parse(name),
          Price.parse(price),
          () => ProductId.parse(id),
        );

        assert(result.isOk());
        expect(result.value).toStrictEqual({ aggregateId: id, sequenceNumber: 0, name, price });
      }),
    );
  });
});

describe('Product.register の性質', () => {
  it('sequenceNumber だけを 1 進め、元の商品は変えない', async () => {
    await fc.assert(
      fc.property(productArb, (before) => {
        const snapshot = structuredClone(before);

        const [product] = Product.register(before);

        expect(product).toStrictEqual({ ...snapshot, sequenceNumber: snapshot.sequenceNumber + 1 });
        expect(before).toStrictEqual(snapshot);
      }),
    );
  });

  it('イベント、payload、返した商品の内容が常に一致する', async () => {
    await fc.assert(
      fc.property(productArb, (before) => {
        const [product, event] = Product.register(before);

        expect(event.aggregateId).toBe(product.aggregateId);
        expect(event.sequenceNumber).toBe(product.sequenceNumber);
        expect(event.payload).toStrictEqual({ product });
        expect(event.occurredAt.getTime()).toBe(DomainEventId.getTimestamp(event.eventId));
        expect(Product.safeParse(event.payload.product).isOk()).toBe(true);
      }),
    );
  });

  it('sequenceNumber が上限の1つ手前なら、上限まで進められる', async () => {
    await fc.assert(
      fc.property(productArb, (product) => {
        const before = Product.parse({ ...product, sequenceNumber: Number.MAX_SAFE_INTEGER - 1 });

        const [registered] = Product.register(before);

        expect(registered.sequenceNumber).toBe(Number.MAX_SAFE_INTEGER);
      }),
    );
  });

  it('sequenceNumber が安全な整数の上限なら、進められずに例外になる', async () => {
    await fc.assert(
      fc.property(productArb, (product) => {
        const atLimit = Product.parse({ ...product, sequenceNumber: Number.MAX_SAFE_INTEGER });

        expect(() => Product.register(atLimit)).toThrow();
      }),
    );
  });
});

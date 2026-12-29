Always-Valid Domain Model

## 読了範囲: 9.1 〜 9.2.3（第9章すべて）

対応コード:

- `code/quantity.ts`、`code/price.ts`、`code/product-id.ts`、`code/customer-id.ts`、`code/order-id.ts`（9.2.1 値オブジェクトのスキーマ化）
- `code/result.ts`、`code/quantity-invariant-violation-error.ts`、`code/cart-item.ts`（9.2.2 エンティティ。土台は第3章の `code/application-error.ts`）
- `code/aggregate.ts`、`code/aggregate.test-d.ts`、`code/cart.ts`、`code/cart-invariant-violation-error.ts`、`code/cart.test.ts`（9.2.2 集約のスキーマと不変条件）
- `code/order.ts`、`code/product.ts`、`code/request-order.ts`、`code/request-order.test.ts`、`code/get-cart.test.ts`、`code/in-memory-cart-repository.test.ts`（9.2.2 のスキーマを、既存の集約と呼び出し側に適用）
- `code/archive/modify-cart-quantity-request.ts`、`code/archive/modify-cart-quantity-request.test.ts`（9.2.3 入力値の検証基準と不変条件の統合）
- 確認コードが無い範囲: 9.1（概念の説明）



9.1 Always-Valid Domain Modelの概要

9.1.1 バリデーションと不変条件

ユーザーの操作として違反ができるものでも，現状は処理を中断するようになっている．

→ 以上のようななものは，不変条件の違反を戻り値として返してユーザーに判断してもらうようにする．



バリデーションとは？

- 入力値が検証基準を満たすかを確認するプロセス
- 検証基準とドメインオブジェクトの不変条件が一致するとは限らない



不変条件

- ドメインモデルとして常に成立していなければならない性質
- 常にバリデーションの対象となる



9.1.2 ドメインプリミティブとの関連



ドメインプリミティブの復習

-&gt; 値オブジェクトに不変条件を導入したもの．



コラム: 信頼境界

- 外部からのデータを信頼するのは難しいので，渡ってくる全てのデータが検査対象になる．
- 内側のDBをどう扱うのかも判断の分かれ目になったりはする



&nbsp;

9.2 Always-Valid Domain Modelの実装



これまで定義してきたBrand型については，zodで対応するものを利用する．



9.2.1 値オブジェクトのバリデーション



zodでの検証をどうするのか？

- zodで型定義をする
- 検証を実施
  - parse関数　不変条件違反では，プログラムを停止する
  - safeParse関数　不変条件違反では，バリデーションの結果を含むZodErrorを返す



QuantityInputという型は，ブランド化される前の型を表している．

&nbsp;

schemaを作るための関数を作ることで，同じ集約の型を簡単に生成することができる．



9.2.2 エンティティのバリデーション



作る手順

1. 集約の型定義のところで作成したファクトリー関数を使って型を定義する
2. 不変条件を検査する関数を作成
3. zodのrefine関数を使って，不変条件の検査を行う
4. parseやsafeParseの関数を定義するときに，実際に利用する(safeParseでエラーになった際には，どこでエラーが出たのかをわかりやすくするために，不変条件エラーを作成する．)



※ 書籍はrefineで，アロー関数で定義しているが，関数定義をそのまま渡せば良い．



&nbsp;

9.2.3 入力値の検証基準と不変条件の統合



今までは，ドメイン層？での，集約などの不変条件の検査をしていた．

この章では，アプリケーション層でのバリデーションの実装を行う．



基本的には，内部で取れる情報は取っておいて，ユーザーに変更して欲しいところだけを定義する．



スキーマとして定義するもの

- アプリケーション層　リクエスト固有の検証基準
- ドメイン層　ドメインオブジェクトが常に満たすべき不変条件



&nbsp;

&nbsp;

&nbsp;

&nbsp;
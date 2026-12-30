入出力の依存関係

## 読了範囲: 10.1 〜 10.3.3（第10章すべて）

対応コード（パスは `code/src/` から）:

- `app/domain/product/` の `product.ts`、`product-name.ts`、`product-event.ts`、`product-invariant-violation-error.ts`、`product-name-duplicated-error.ts`、`product-not-found-error.ts`（10.3.3 ドメインモデル）
- `app/port/primary/management/register-product.ts`（10.3.3 プライマリポート）
- `app/port/secondary/persistence/` の `product-repository.ts`、`product-event-store.ts`（10.3.3 セカンダリポート。汎用の型は第7〜8章の `repository.ts`、`store-event.ts`）
- `app/useCase/register-product.ts`（10.3.3 ユースケース）
- `adapter/primary/management/cli/` の `command-handler.ts`、`register-product-handler.ts`、`register-product-validate-error.ts`（10.3.3 プライマリアダプター）
- `adapter/secondary/persistence/memory/in-memory-product-repository.ts`（10.3.3 セカンダリアダプター）
- `entryPoint/primary/management/cli/` の `execute.ts`、`register-product.ts`（10.3.3 エントリーポイント）
- テスト: 上記と同じ場所の `*.test.ts` と、`app/domain/domain-event-id.test.ts`
- 確認コードが無い範囲: 10.1、10.2、10.3.1（概念の説明）



&nbsp;

アプリケーションのコアと技術的詳細をどうやって設計するのかを学ぶ

- 設計原則　依存関係の方向の整理
- 依存関係の組み立てる方法
- アーキテクチャ　ヘキサゴナルを選択する



10.1 依存関係逆転の原則



依存先を具象ではなく抽象に向ける原則

→ 変更の影響範囲を局所化する



- 上位モジュール　業務ロジックを担う部分
- 下位モジュール　DBアクセス・HTTP通信など



10.2 依存注入



依存先を抽象に向けても，実行時には具象実装をどう紐づけるのかを，調整しなければいけない．

→ DIになる．



DIP  何に依存すべきかを決める

DI 選択した具象実装をどう渡すのか



10.3 ヘキサゴナル・アーキテクチャ



10.3.1 概要



ポートやアダプターと呼ばれる概念がある

- ポート　操作を規定するインターフェース
- アダプター　実際にリクエストを送った時の具体的な挙動をさす



10.3.2 ディレクトリの構造



以下の3つを用意する

- app アプリケーションのコア
  - domain ドメインモデル
  - useCase ユースケース
  - util ユーティリティ関数
  - port インターフェースを定義
- adapter
  - primary システム側に対して作業を依頼する具体的な実装
  - secondary システム側から作業を依頼され，DBやメモリなどに保存する具体的な実装
- entryPoint
  - primary adapterのプライマリーで定義した内容をつなぐ口
  - secondary adapterのセカンダリーで定義した内容をつなぐ口

![app フォルダの責務：どこが何を担当するか](img/app-responsibilities.png)

![domain・port・useCase・adapter・entryPoint の関係](img/architecture-relations.png)



10.3.3 サンプル実装

![商品のドメインモデル：Product を中心にした全体像](img/product-domain-model.png)




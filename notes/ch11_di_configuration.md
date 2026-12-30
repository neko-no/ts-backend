依存注入の構成管理

## 読了範囲: 11.1 〜 11.3.3（第11章すべて）

対応コード（パスは `code/` から）:

- `archive/di/` の `url.ts`、`logger.ts`、`request.ts`、`print-response.ts`、`injector.ts`、`main.ts`（11.2.1 依存関係の登録と注入）
- `archive/di/` の `queue-logger.ts`、`dispose-injector.ts`、`dispose-main.ts`（11.2.2 破棄）
- `src/app/port/secondary/persistence/` の `cart-repository.ts`、`cart-event-store.ts`、`src/adapter/secondary/persistence/memory/in-memory-cart-repository.ts`（11.3.2 の前提。カートのトークンとイベントの保存）
- `src/entryPoint/secondary/persistence/` の `injector.ts`、`memory/injector.ts`、`rdb/injector.ts`、`src/adapter/secondary/persistence/rdb/database-url.ts`（11.3.2 セカンダリポート。RDB は切り替えの形だけで、実装は第13章）
- `src/entryPoint/primary/` の `validated-env.ts`、`management/injector.ts`、`management/cli/execute.ts`、`management/cli/register-product.ts`（11.3.3 プライマリポートとエントリーポイント）
- テスト: 上記の `src/` と同じ場所の `*.test.ts`
- 確認コードが無い範囲: 導入、11.1、11.3.1（概念の説明）、11.2.3（ライフタイム）



![機能的側面と構成的側面：商品登録のコードで見分ける](img/di-two-aspects.png)



機能的側面

- 業務ロジックなどの具体的な定義
- ドメインモデルや，「保存する」などの処理の流れを定義する



構成的側面

- useCaseやadapterなどの具体的な実装は抽象に依存している．
- 抽象に依存したものを具体的に動かすために組み立てる
- この書籍では配線すると呼んでいるもの



組み立ては「Composition Root」によって組み立てを行う．

→ オブジェクトグラフを構成するコード領域で，組み立てを主な責務とする．可能であれば，モジュールの組み合わせを制御する唯一の場所であることが望まれる．



今までは機能的側面の解説が主な内容であった．

ここでは，それらを組み立てる構成的側面に注目するとのこと．



&nbsp;

![保存先をメモリから DB に変えると、どのファイルが変わるか](img/di-change-impact.png)



11.1 依存注入の課題

![手作業の組み立ては、部品が増えると何がつらいか](img/di-manual-pain.png)



現状のコードは，少数のユースケースに対してのみ行われている．



現実では，複数のユースケースやアダプターが存在し，それらを制御する必要性がある．そのため，これらの管理方法について適切な選択をしないと複雑なものになってしまう．



&nbsp;

11.2 DIコンテナ（typed-inject）の紹介



そもそもDIコンテナとはなんなのか？

- 依存グラフを組み立てるための道具でしかない．
- Composition Rootは依存関係を組み立てる場所であり，DIコンテナは依存を組み立てる道具である



11.2.1 依存関係の登録と注入

![DI コンテナは「名札」で部品を渡す](img/di-token-lookup.png)



1. 各部品に，ほかの機能から見つけてもらうための名札を定義する(token)
2. 各機能において，自分が欲しい部品のtokenを，引数と同じ順番で並べる(create.inject)
3. 組み立てる際
   1. 注入するためのトークンなどを理解しておく．(各機能が前提としているものがあるときは，先に登録(provide)しないといけないから)
   2. 実際にトークンと実体の紐付けをする(provideValue，provideFactory)
   3. 組み立てを頼む．ここで初めて注入が起きる(injectFunction)



11.2.2 破棄



親のインジェクターを生成して，それを破棄することによって子側のdisposeメソッドが呼ばれる．それによって破棄を行う．

- 破棄は子が先で，登録と逆の順に行われる（あとから登録した部品が，先に登録した部品を使っている可能性があるため）
- 破棄されるのはインジェクターが作った部品だけで，`provideValue`で渡した値は対象外



11.2.3 インスタンスのライフタイム



ライフタイムの種類について



シングルトン

- オブジェクトのインスタンスが，ライフサイクル中1つだけ生成される
- 要求が複数ある場合は，同じインスタンスを取得する
- DB接続やアプリケーション全体で共通の状態を維持する場合に利用される



短命

- オブジェクトを要求するたびに，新しいインスタンスが生成される
- 毎回作り直しても困らない，軽量でステートレスな部品に利用される（例：11.2.1の`Request`）



スコープ指定

- 同じスコープ内では，1つのインスタンス生成になる
- HTTPリクエストをスコープとして，リクエストごとに異なるインスタンスを生成するなど



`typed-inject`での指定方法

- `provideFactory`や`provideClass`の第3引数に，`Scope.Singleton`か`Scope.Transient`を指定する
- 省略すると`Scope.Singleton`になる
- スコープ指定は直接はできないため，スコープごとに子インジェクターを作り，処理が終わったら破棄することで実現する



&nbsp;

11.3 サンプル構成



![商品登録の組み立て：変更前（第10章）と変更後（11.3）](img/di-before-after.png)



![変更後の中身：棚に部品を足しながら組み立てる](img/di-injector-layers.png)



&nbsp;

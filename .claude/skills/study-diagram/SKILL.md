---
name: study-diagram
description: 学習ノート用の図解を作るとき（章の構造、責務、依存関係、ドメインモデルなど）に使う。既存の図と同じ様式で、HTML（SVG）と PNG を notes/img/ に作る。
---

# study-diagram

1. 主題を1つに絞り、名前や依存の向きを書籍と `code/` で確かめる。
2. `notes/img/` の近い図の HTML を複製し、`<svg>` と見出しを差し替える（構造: `architecture-relations.html`、モデル: `product-domain-model.html`、流れ: `result-andthen.html`）。
3. `bash .claude/skills/study-diagram/render.sh notes/img/<名前>.html` で PNG にし、画像を開いて、はみ出し、重なり、矢印の向きを確かめる。
4. ノートには、頼まれたら画像の1行だけを貼る。本文は人間が書く。図で足りると人間が判断したら、追記を勧めない。

様式: 背景 `#f5f5f5`、文字 `#2d3142`、補助 `#4f5d75`、強調 `#bf4520`（主役の1〜2か所だけ）。幅 960。線は水平と垂直だけ。矢印の意味を凡例に書く。

他のエージェントに描かせるときは `orca-agent` で SVG を返答させ、確かめてから自分で保存する。

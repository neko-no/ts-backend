---
name: orca-agent
description: Codex CLI や agy に、レビュー以外の単発の作業（評価、検査、作図、テスト作成など）を任せるときに使う。Orca のターミナルで見える状態で起動し、返答を回収する。
---

# orca-agent

`codex exec` などを直接使わず、Orca のターミナルで起動する。バックグラウンドで実行し、終了の通知を待つ。

```bash
# 読み取りだけ（codex または agy）
bash .claude/skills/orca-agent/launch.sh codex <プロンプトのファイル> "<用途>"
# reviews/raw/ の下の複製だけ書き込みを許す（codex だけ）
bash .claude/skills/orca-agent/launch.sh codex <プロンプトのファイル> "<用途>" reviews/raw/<作業名>
```

返答は `reviews/raw/<作業ID>/out.md`（Git の管理外）。待つ時間は `TIMEOUT_MIN`（既定 15 分）。`notes/` か `code/` が変わっていれば終了コード 2。巻き戻さずに報告する。

- プロンプトには、対象、確かめたいこと、根拠を付けることを書く。独立した検査では、自分の結論を伝えない。
- 権限を全開にするフラグは使わない。確認画面には答えず、人間に任せる。
- 返答は自分で確かめてから報告する。書籍の本文をコミットするファイルに写さない。
- 終わったターミナルを閉じてよいかは人間に確認し、自分が起動したものだけを閉じる（`orca terminal close --terminal <handle> --tab`。handle は `terminal.json`）。

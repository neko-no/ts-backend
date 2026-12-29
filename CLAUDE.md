@AGENTS.md

# CLAUDE.md — Claude Code 司令塔（オーケストレーター）指示書

本ファイルは、Claude Codeが司令塔として、Orca のターミナル上で他のエージェント（Codex CLI / Antigravity CLI）を読み取り専用で安全に呼び出し、統合レビューを行うための手順書です。

---

## 1. 司令塔としての基本原則

1. **自己選好バイアスの防止**:
   他AIの出力を読み込む前に、**必ずClaude自身の一次レビューを先行保存**する。統合レポートではレビュアー名を盲検化（Reviewer A / B / C）して扱う。
2. **標準入力の扱い**:
   レビュアーは、Orca の左のペインにエージェントとして表示されるよう、Orca のターミナルで対話モードのまま起動する（標準入力は遮断しない）。それ以外で CLI を非対話のサブプロセスとして起動するときは、ハング防止のため必ず標準入力を遮断（`< /dev/null`）する。
3. **読み取り専用の厳守**:
   `notes/` および `code/` への編集コマンドを発行してはならない。作業はすべて `reviews/` ディレクトリ内で行う。

---

## 2. レビュー実行コマンドフロー（`/multi-note-review`）

ユーザーから `/multi-note-review notes/chXX.md` と指示された場合、以下の手順を実行する。

### Step 1: 文脈特定
レビューはコミット済みの内容に対して行う。次の順に確認する。

1. **未コミットの確認**: `git status --porcelain -- notes code` の出力が空であること（未追跡ファイルも含む）。出力があれば、実行せずに中止し、コミットを促す。コミットは人間が判断し、Claude は頼まれたときだけ行う。
2. **対象のノート**: `notes/chXX.md`。
3. **対応コード**（`code/` は章ごとに分けない）:
   - ノート冒頭に対応コードの記載があれば、それを優先する。
   - 記載がなければ、`git diff --name-only main...HEAD -- code` に出たファイルとする。
   - どちらでも特定できない場合、または別の章のコードが混ざっていそうな場合は、推測せず「対応不明」と報告して人間に確認する。

### Step 2: Claude一次レビューの先行保存
他AIの出力を見る前に、Claude単体でのレビューを `reviews/raw/<run_id>/claude_raw.md` に保存する。

`<run_id>` は実行開始時刻から `YYYYMMDD-HHMM`（例: `20261101-1530`）の形式で生成する（`date +%Y%m%d-%H%M`）。同一の実行内では、すべての成果物（`reviews/raw/` と `reviews/summary/`）で同じ `<run_id>` を使う。

出力先は、実行前に次のように作成する。末尾のディレクトリには `-p` を付けない。同じ `<run_id>` が既に存在する場合は失敗するため、上書きせずに中止し、1分以上待って再実行する。

```bash
RUN_ID=$(date +%Y%m%d-%H%M)
mkdir -p reviews/raw reviews/summary
mkdir "reviews/raw/$RUN_ID"
```

どの版をレビューしたかを再現できるよう、実行時点のコミットと、Step 1 で特定した対応コードの一覧を、同じディレクトリに保存する（`target_code.txt` は1行1ファイル。ノート冒頭の記載から特定した場合は、その一覧を書き出す）。

```bash
git rev-parse HEAD > "reviews/raw/$RUN_ID/head.txt"
git diff --name-only main...HEAD -- code > "reviews/raw/$RUN_ID/target_code.txt"
```

### Step 3: 外部エージェントの読み取り専用実行（Orca）
リポジトリ直下で、Bashツールの1回の呼び出しとして次を実行する（2つのエージェントを並列に起動し、両方の完了を待つ）。前面実行の上限（10分）を超えることがあるため、バックグラウンド実行（`run_in_background`）で起動し、終了の通知を待つ。

- 前提: Orca が起動していること（`orca status` の `runtimeReachable` が `true`）。Codex と agy にログイン済みであること（`codex login status` で確認。agy は起動時の画面で分かる）。満たさなければ、実行せずに人間に報告する。
- `orca terminal create` で、読み取り専用のオプションを付けた対話モードの CLI を起動する。Orca がエージェントとして認識し、左のペインに表示する。`orca agent launch` や `orca orchestration worker-start` は、サンドボックスなどのオプションを指定できず、読み取り専用を保証できないため使わない。
- 初回は、フォルダを信頼するかの確認や、利用規約の画面で止まることがある（`orca agent list` の状態が `waiting`）。選択は保存されるので、**司令塔は答えず**、人間に操作を依頼する。
- 対話モードではレビュー本文が標準出力に出ない。画面の読み取り（`orca terminal read`）は折り返しで崩れ、`orca agent list` の本文は1行目しか無い。そのため、各 CLI の会話記録から `collect.py` で全文を取り出す（run_id `20261229-1159` で、非対話の出力と一致することを確認済み）。
- 完了したエージェントはアイドル状態で残る。閉じるかどうかは人間が決める。

- 子エージェントには AGENTS.md の保存先規定（`reviews/raw/` への書き出し）が見えるが、保存は司令塔（Claude）が `collect.py` で行う。そのため、プロンプトで「返答の本文だけに書き、ファイルは作らない」と明示する。
- 本文は、どちらも Markdown で保存する（`codex_raw.md` / `agy_raw.md`）。完了の判定のため、返答の最後の行に `REVIEW_COMPLETE` と書かせる（保存時に取り除く）。
- agy は、リポジトリ外のファイルの読み取りやコマンドの実行で許可を求め、そこで止まる（非対話モードでは自動で拒否する）。書籍と外部資料はリポジトリ外にあるため、`--add-dir` で作業領域に追加する（`--dangerously-skip-permissions` は使わない）。Codex は `--sandbox read-only` のままリポジトリ外を読めるが、Web 検索も使えてしまう。3者を同じ条件にするため、プロンプトで「Web は使わず、渡したローカルのファイルだけを読む」と指示する。
- agy は、コマンドが拒否されると、そのターンで止まり、レビュー本文のない応答（`status` は `SUCCESS`、`denied_actions` あり）を返すことがある。`AGENTS.md` に git を使う記述があると、レビュアーが確認しようとして起こる（run_id `20261101-1448` で発生）。git による確認は司令塔の手順なので、プロンプトで「済ませている。git は使わない」と伝える。
- 一方、Codex はファイルを読むときもシェルのコマンド（`cat`、`sed` など）を使う。プロンプトで「コマンドは使わず、ファイルの読み取りだけで」と指示すると、ファイルを読むこと自体が禁止されたと解釈し、1つも読まずに「レビュー実施不能」と返す（run_id `20261219-1357` で発生。終了コードは 0 で出力も非空のため、終了コードと非空の確認だけでは検出できない）。- 逆に、agy に「読み取り専用のコマンドは使ってよい」と伝えると、コマンドを実行しようとして拒否され、レビュー本文のない応答を返す（run_id `20261220-0038` で発生）。Codex と agy は、ファイルを読む手段の前提が逆なので、1つのプロンプトでは両方を満たせない。そのため、プロンプトは共通部分（`PROMPT_BASE`）と、レビュアーごとの「注意」（`NOTE_CODEX` / `NOTE_AGY`）に分ける。
  - Codex：git とファイルを変更するコマンドは禁止。ファイルを読むための読み取り専用のコマンドは使ってよい。
  - agy：コマンドは一切使わない。ファイルを読む機能（`read_file` など）だけで読む。

```bash
RAW="reviews/raw/$RUN_ID"

# 実行前スナップショット（未追跡ファイルの変更も検知できるよう、ハッシュを含める）
snapshot() {
  git status --porcelain -- notes code
  find notes code -type f -exec shasum {} + 2>/dev/null | sort
}
snapshot > "$RAW/audit_before.txt"

# 書籍の絶対パス（司令塔がメモリ `book-local-location` から補う。リポジトリ外にある）
BOOK="<書籍の絶対パス>"
# 外部資料のローカルコピー（メモリ `book-local-location` から補う。リポジトリ外にある）
TSDOCS="<TypeScript 公式ドキュメントのクローンの絶対パス>"      # 本文は $TSDOCS/packages/documentation/copy/en
SURVIVAL="<サバイバルTypeScriptのクローンの絶対パス>"            # 本文は $SURVIVAL/docs

PROMPT_BASE="$(cat AGENTS.md)

対象: notes/chXX.md と、Step 1 で特定した対応コード（$RAW/target_code.txt に一覧がある。code/ 配下）
書籍の場所: $BOOK
（章ごとの抽出テキストは $BOOK/text/chNN.txt。読めなければ『読めない』と報告し、推測で補わないこと）
外部資料の場所（ローカル。Web は使わず、これらのファイルだけを読むこと）:
- TypeScript 公式ドキュメント: $TSDOCS/packages/documentation/copy/en
- サバイバルTypeScript: $SURVIVAL/docs
指示: 上記の規約に従って対象をレビューし、結果を返答の本文だけに書くこと。ファイルの作成・変更は一切行わないこと（保存は呼び出し側が行う）。返答は1回にまとめ、最後の行に REVIEW_COMPLETE とだけ書くこと。
独立性: reviews/ の下は、上記の target_code.txt 以外を読まないこと（他のレビュアーの結果があるため）。
注意: 未コミットの確認と、対応コードの特定は、呼び出し側が済ませている（未コミットの変更なし。対応コードは上記の一覧）。git は使わないこと。ファイルの読み取りはレビューに必要なので、必ず行うこと。対象のファイルを1つも読めなかった場合は、その理由（エラーの内容）を書いて報告すること。"

# レビュアーごとの「注意」（ファイルを読む手段の前提が逆なので分ける）
NOTE_CODEX="ファイルは、読み取り専用のコマンド（cat、sed、rg、ls など）で読んでよい。ファイルを作成・変更するコマンドは使わないこと。"
NOTE_AGY="コマンドは一切実行しないこと（許可待ちになり、そこで止まる）。ファイルは、ファイルを読む機能（read_file など）だけで読むこと。"

# プロンプトは、引用符の崩れを避けるため、ファイル経由で渡す
printf '%s\n%s\n' "$PROMPT_BASE" "$NOTE_CODEX" > "$RAW/prompt_codex.txt"
printf '%s\n%s\n' "$PROMPT_BASE" "$NOTE_AGY"   > "$RAW/prompt_agy.txt"

# 読み取り専用のオプションを付けて、対話モードで起動するスクリプト
cat > "$RAW/run_codex.sh" <<EOF
cd "$PWD"
exec codex --ask-for-approval never --sandbox read-only "\$(cat "$RAW/prompt_codex.txt")"
EOF
cat > "$RAW/run_agy.sh" <<EOF
cd "$PWD"
export AGY_CLI_DISABLE_AUTO_UPDATE=true
exec agy --mode plan --add-dir "$BOOK" --add-dir "$TSDOCS" --add-dir "$SURVIVAL" -i "\$(cat "$RAW/prompt_agy.txt")"
EOF

launch() {
  orca terminal create --worktree current --title "review-$1 $RUN_ID" \
    --command "exec bash '$PWD/$RAW/run_$1.sh'" --json > "$RAW/$1.terminal.json"
}
launch codex
launch agy

# 両方のレビュー本文を回収できるまで待つ（最長15分）
for _ in $(seq 90); do
  python3 -I .claude/skills/multi-note-review/collect.py "$RAW" && break
  sleep 10
done
orca agent list > "$RAW/agents.txt"

snapshot > "$RAW/audit_after.txt"
```

### Step 4: 安全監査（Failure Gate）
- `codex_raw.md` と `agy_raw.md` が両方あり、非空（> 0バイト）であることを確認する。無いレビュアーは、起動の失敗、確認画面での停止、または時間切れなので、失敗として扱う。原因は `agents.txt`（`waiting` なら確認待ち）、`<名前>.terminal.json`、`orca terminal read --terminal <handle> --screen` で調べる。確認待ちなら、人間に操作を依頼し、完了後に `collect.py` を実行し直せば回収できる。
- `diff "$RAW/audit_before.txt" "$RAW/audit_after.txt"` で、`notes/` や `code/` が実行前後で変化していないことを検証する（`git status` だけでは、未追跡ファイルや、すでに変更済みのファイルへの追加変更を検知できないため）。差分があれば、統合を中止して人間に報告する。
- 監査の後も、対話モードのエージェントは残っている。レビューが終わるまで、追加の指示を送らない。
- 両レビュアーとも、出力の中身を開いて、実際にレビューした内容（対象のファイルに基づく指摘）があることを確認する。非空でも、「レビュー実施不能」「読めない」などと返しただけの出力は、失敗として扱う（run_id `20261219-1357` の Codex）。
- 失敗したレビュアーは、統合レポートに「失敗」と明記する（失敗時の詳細な扱いは、運用しながら更新する）。

### Step 5: 決定論的検証 & 証拠スコアリング
- 指摘された行番号・コード断片の実在を `Grep` / `Read` で検証。
- 必要に応じて `mise run //ec-example:test` や `tsc` 型チェックを実行し、証拠スコア（80点以上優先）を算出。実行できない場合（`mise.toml` やパッケージが未整備など）は、その旨を報告してスキップし、結果を捏造しない（採点基準は運用しながら決める）。

### Step 6: 統合レポート作成（`reviews/summary/`）
`reviews/summary/chXX_<run_id>.md` に以下を出力する（再レビューしても過去の統合レポートを上書きせず、`reviews/raw/<run_id>/` と対応づける）：
1. **合意された重要指摘（Consensus）**
2. **単独AIの鋭い指摘（Divergence）**
3. **棄却・要一次情報確認項目（Filtered）**
4. **理解度確認クエスチョン（Top 3 Questions）**

---

## 3. 禁止事項
- `notes/` や `code/` の直接修正。
- `--dangerously-skip-permissions` や `--yolo` などの権限全開フラグの使用。
- 一次情報（書籍・公式ドキュメント・実行結果）の根拠がない曖昧な指摘の正解扱い。
- `reviews/raw/` のコミット（CLI のログに書籍の本文が含まれうる。リポジトリは公開）。統合レポート（`reviews/summary/`）にも、書籍の本文を引用しない。

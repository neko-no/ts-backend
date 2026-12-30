#!/bin/bash
# Orca のターミナルで Codex / agy を起動し、返答を回収する。使い方は SKILL.md。
set -euo pipefail
[ $# -ge 3 ] || { echo "使い方: launch.sh <codex|agy> <プロンプトのファイル> <用途> [書き込みを許すフォルダ]" >&2; exit 64; }
agent=$1; title=$3; HERE=$(cd "$(dirname "$0")" && pwd)
prompt=$(cat "$2")
cd "$(git rev-parse --show-toplevel)"
ROOT=$PWD
work=$ROOT; sandbox=read-only
if [ -n "${4:-}" ]; then
  [ "$agent" = codex ] || { echo "書き込みを許せるのは codex だけ" >&2; exit 64; }
  work=$(cd "$4" && pwd -P); sandbox=workspace-write
  case "$work" in "$(pwd -P)"/reviews/raw/?*) ;; *) echo "書き込み先は reviews/raw/ の下にする" >&2; exit 64;; esac
fi

ID="$agent-$(date +%Y%m%d-%H%M%S)-$$"
OUT="$ROOT/reviews/raw/$ID"; mkdir -p "$ROOT/reviews/raw"; mkdir "$OUT"
snapshot() {
  git status --porcelain -- notes code
  find notes code -name node_modules -prune -o -type f -exec shasum {} + | sort
}

case "$agent" in
  codex)
    if [ "$sandbox" = read-only ]; then rule="ファイルの作成・変更はしない。読み取り専用のコマンド（cat、sed、rg、ls など）は使ってよい。"
    else rule="書き込んでよいのは、カレントディレクトリの下だけ。"; fi
    cmd='exec codex --ask-for-approval never --sandbox '"$sandbox" ;;
  agy)
    rule="コマンドは一切実行しない（許可待ちで止まるため）。ファイルは、ファイルを読む機能だけで読む。ファイルの作成・変更はせず、計画書も作らない。結果は返答の本文だけに書く。"
    cmd='export AGY_CLI_DISABLE_AUTO_UPDATE=true; exec agy --mode plan -i' ;;
  *) echo "codex か agy を指定する" >&2; exit 64 ;;
esac
printf '作業ID: %s\n%s\n\n共通の決まり: %s返答は1回にまとめ、最後の行に TASK_COMPLETE とだけ書く。\n' "$ID" "$prompt" "$rule" > "$OUT/prompt.txt"
printf 'cd %q\n%s "$(cat %q)"\n' "$work" "$cmd" "$OUT/prompt.txt" > "$OUT/run.sh"

snapshot > "$OUT/before.txt"
orca terminal create --worktree current --title "$title ($agent)" --command "exec bash '$OUT/run.sh'" --json > "$OUT/terminal.json"
echo "起動: $OUT"

got=1
for _ in $(seq $(( ${TIMEOUT_MIN:-15} * 6 ))); do
  if python3 -I "$HERE/collect.py" "$agent" "$ID" "$OUT"; then got=0; break; fi
  sleep 10
done
snapshot > "$OUT/after.txt"
if ! diff "$OUT/before.txt" "$OUT/after.txt"; then echo "警告: notes/ か code/ が変わった" >&2; exit 2; fi
if [ $got -ne 0 ]; then
  echo "時間切れ。確認待ちで止まっていないかを orca agent list と orca terminal read で調べる" >&2; exit 1
fi
echo "回収: $OUT/out.md"

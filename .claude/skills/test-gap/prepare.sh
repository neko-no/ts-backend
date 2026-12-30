#!/bin/bash
# code/ を reviews/raw/ に複製し、Stryker で今のテストの検出力を測る。使い方は SKILL.md。
set -euo pipefail
[ $# -ge 1 ] || { echo "使い方: prepare.sh <変異させるファイル（code/ からのパス）>..." >&2; exit 64; }
cd "$(git rev-parse --show-toplevel)"
[ -z "$(git status --porcelain -- code)" ] || echo "注意: code/ に未コミットの変更がある。複製に入るのはコミット済みの内容だけ" >&2
work="$PWD/reviews/raw/testgap-$(date +%Y%m%d-%H%M%S)"
mkdir -p reviews/raw; mkdir "$work"
git archive HEAD code | tar -x -C "$work"
cd "$work/code"
# ビルドスクリプトを無視したという警告でも終了コードが 0 にならないので、導入できたかは次の行で確かめる
pnpm add -D @stryker-mutator/core@10 @stryker-mutator/vitest-runner@10 > ../install.log 2>&1 || true
pnpm exec stryker --version > /dev/null || { tail -20 ../install.log >&2; exit 1; }
python3 -I - "$@" <<'EOF'
import json, sys
config = {
    'testRunner': 'vitest',
    'plugins': ['@stryker-mutator/vitest-runner'],
    'mutate': [*sys.argv[1:], '!src/**/*.test.ts', '!src/**/*.test-d.ts'],
    'reporters': ['clear-text', 'json'],
    'coverageAnalysis': 'perTest',
}
with open('stryker.config.json', 'w', encoding='utf8') as f:
    json.dump(config, f, indent=2)
EOF
pnpm exec stryker run > ../baseline.log 2>&1 || { tail -20 ../baseline.log >&2; exit 1; }
grep -aE '^All files|\.ts +\|' ../baseline.log
echo "作業フォルダ: $work"

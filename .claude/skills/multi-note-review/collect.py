"""対話モードで起動した Codex / agy の会話記録から、レビュー本文を取り出して保存する。

使い方: python3 -I collect.py <RAW ディレクトリ>
プロンプトに含まれる「<RAW>/target_code.txt」で、この実行の会話を特定する。
本文の最後に REVIEW_COMPLETE の行があるものだけを、完了とみなす。
両方を保存できたら終了コード 0、まだなら 1。
"""
import glob
import json
import os
import sys

raw = sys.argv[1].rstrip('/')
key = f'{raw}/target_code.txt'
END = 'REVIEW_COMPLETE'
HOME = os.path.expanduser('~')
SOURCES = {
    'codex': f'{HOME}/.codex/sessions/*/*/*/*.jsonl',
    'agy': f'{HOME}/.gemini/antigravity-cli/brain/*/.system_generated/logs/transcript_full.jsonl',
}


def records(path):
    for line in open(path, encoding='utf8'):
        try:
            yield json.loads(line)
        except json.JSONDecodeError:  # 書き込み途中の行
            continue


def replies(name, path):
    for d in records(path):
        if name == 'codex':
            p = d.get('payload') or {}
            if p.get('type') == 'task_complete':
                yield p.get('last_agent_message') or ''
        elif d.get('type') == 'PLANNER_RESPONSE' and d.get('status') == 'DONE':
            yield d.get('content') or ''


def main():
    started = os.path.getmtime(f'{raw}/head.txt')
    done = True
    for name, pattern in SOURCES.items():
        out = f'{raw}/{name}_raw.md'
        if os.path.exists(out):
            continue
        found = None
        for path in glob.glob(pattern):
            if os.path.getmtime(path) < started or key not in open(path, encoding='utf8').read():
                continue
            for text in replies(name, path):
                lines = text.strip().splitlines()
                if lines and lines[-1].strip(' *`') == END:
                    found = '\n'.join(lines[:-1]).strip() + '\n'
        if found is None:
            done = False
        else:
            with open(out, 'w', encoding='utf8') as f:
                f.write(found)
    sys.exit(0 if done else 1)


main()
